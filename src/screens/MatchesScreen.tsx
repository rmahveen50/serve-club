import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  Alert,
  ScrollView,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { RootState, AppDispatch } from '../store';
import { updateTournament } from '../store/tournamentSlice';
import { saveTournament } from '../services/storage';
import { Match, Set } from '../types';
import uuid from 'react-native-uuid';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

type MatchesScreenProps = NativeStackScreenProps<any, 'Matches'>;

export default function MatchesScreen({
  route,
  navigation,
}: MatchesScreenProps) {
  const dispatch = useDispatch<AppDispatch>();
  const { tournamentId } = route.params;

  const tournament = useSelector((state: RootState) =>
    state.tournaments.items.find((t) => t.id === tournamentId)
  );

  const [modalVisible, setModalVisible] = useState(false);
  const [team1Id, setTeam1Id] = useState('');
  const [team2Id, setTeam2Id] = useState('');
  const [team1Picker, setTeam1Picker] = useState(false);
  const [team2Picker, setTeam2Picker] = useState(false);

  if (!tournament) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Tournament not found</Text>
      </View>
    );
  }

  const team1 = tournament.teams.find((t) => t.id === team1Id);
  const team2 = tournament.teams.find((t) => t.id === team2Id);

  const handleCreateMatch = async () => {
    if (!team1Id || !team2Id) {
      Alert.alert('Error', 'Please select both teams');
      return;
    }

    if (team1Id === team2Id) {
      Alert.alert('Error', 'A team cannot play against itself');
      return;
    }

    const sets: Set[] = Array.from({ length: tournament.setsPerMatch }).map(
      () => ({
        id: String(uuid.v4()),
        team1Points: 0,
        team2Points: 0,
        completed: false,
      })
    );

    const newMatch: Match = {
      id: String(uuid.v4()),
      tournamentId,
      team1Id,
      team2Id,
      team1Score: 0,
      team2Score: 0,
      status: 'scheduled',
      sets,
      createdAt: new Date().toISOString(),
    };

    const updatedTournament = {
      ...tournament,
      matches: [...tournament.matches, newMatch],
    };

    try {
      dispatch(updateTournament(updatedTournament));
      await saveTournament(updatedTournament);
      setTeam1Id('');
      setTeam2Id('');
      setModalVisible(false);
    } catch (error) {
      Alert.alert('Error', 'Failed to create match');
    }
  };

  const handleDeleteMatch = async (matchId: string) => {
    Alert.alert('Delete Match', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const updatedTournament = {
            ...tournament,
            matches: tournament.matches.filter((m) => m.id !== matchId),
          };

          try {
            dispatch(updateTournament(updatedTournament));
            await saveTournament(updatedTournament);
          } catch (error) {
            Alert.alert('Error', 'Failed to delete match');
          }
        },
      },
    ]);
  };

  const handleStartScoring = (matchId: string) => {
    navigation.navigate('LiveScoring', { matchId, tournamentId });
  };

  const getMatchStatus = (match: Match) => {
    const team1Name = tournament.teams.find((t) => t.id === match.team1Id)
      ?.name;
    const team2Name = tournament.teams.find((t) => t.id === match.team2Id)
      ?.name;

    return {
      team1Name: team1Name || 'Team 1',
      team2Name: team2Name || 'Team 2',
    };
  };

  const renderMatch = ({ item }: any) => {
    const { team1Name, team2Name } = getMatchStatus(item);

    return (
      <View style={styles.matchCard}>
        <View style={styles.matchContent}>
          <View style={styles.teamsContainer}>
            <View
              style={[
                styles.teamBox,
                {
                  backgroundColor: tournament.teams.find((t) => t.id === item.team1Id)
                    ?.color,
                },
              ]}
            >
              <Text style={styles.matchTeamName}>{team1Name}</Text>
            </View>

            <View style={styles.vsContainer}>
              <Text style={styles.vsText}>VS</Text>
            </View>

            <View
              style={[
                styles.teamBox,
                {
                  backgroundColor: tournament.teams.find((t) => t.id === item.team2Id)
                    ?.color,
                },
              ]}
            >
              <Text style={styles.matchTeamName}>{team2Name}</Text>
            </View>
          </View>

          <View style={styles.statusContainer}>
            <Text style={[styles.statusBadge, getStatusStyle(item.status)]}>
              {item.status === 'scheduled'
                ? 'Scheduled'
                : item.status === 'in-progress'
                  ? 'In Progress'
                  : 'Completed'}
            </Text>
          </View>
        </View>

        <View style={styles.actions}>
          {item.status === 'scheduled' && (
            <TouchableOpacity
              style={styles.startButton}
              onPress={() => handleStartScoring(item.id)}
            >
              <Text style={styles.startButtonText}>Start</Text>
            </TouchableOpacity>
          )}
          {item.status === 'in-progress' && (
            <TouchableOpacity
              style={styles.resumeButton}
              onPress={() => handleStartScoring(item.id)}
            >
              <Text style={styles.startButtonText}>Resume</Text>
            </TouchableOpacity>
          )}
          {item.status === 'completed' && (
            <TouchableOpacity
              style={styles.viewButton}
              onPress={() => handleStartScoring(item.id)}
            >
              <Text style={styles.viewButtonText}>View</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => handleDeleteMatch(item.id)}
          >
            <Text style={styles.deleteButtonText}>✕</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const getStatusStyle = (status: string) => {
    if (status === 'completed') return styles.completedStatus;
    if (status === 'in-progress') return styles.inProgressStatus;
    return styles.scheduledStatus;
  };

  return (
    <View style={styles.container}>
      {tournament.matches.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>No matches yet</Text>
          <Text style={styles.emptyStateSubtext}>
            Schedule matches between teams
          </Text>
        </View>
      ) : (
        <FlatList
          data={tournament.matches}
          renderItem={renderMatch}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
        />
      )}

      <TouchableOpacity
        style={styles.addButton}
        onPress={() => setModalVisible(true)}
      >
        <Text style={styles.addButtonText}>+ Schedule Match</Text>
      </TouchableOpacity>

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.modalTitle}>Schedule Match</Text>

              <Text style={styles.label}>Select Team 1</Text>
              <TouchableOpacity
                style={styles.picker}
                onPress={() => setTeam1Picker(true)}
              >
                <Text style={styles.pickerText}>
                  {team1?.name || 'Select Team 1'}
                </Text>
              </TouchableOpacity>

              {team1Picker && (
                <View style={styles.teamList}>
                  {tournament.teams.map((team) => (
                    <TouchableOpacity
                      key={team.id}
                      style={styles.teamOption}
                      onPress={() => {
                        setTeam1Id(team.id);
                        setTeam1Picker(false);
                      }}
                    >
                      <View
                        style={[
                          styles.optionColor,
                          { backgroundColor: team.color },
                        ]}
                      />
                      <Text style={styles.teamOptionText}>{team.name}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              <Text style={styles.label}>Select Team 2</Text>
              <TouchableOpacity
                style={styles.picker}
                onPress={() => setTeam2Picker(true)}
              >
                <Text style={styles.pickerText}>
                  {team2?.name || 'Select Team 2'}
                </Text>
              </TouchableOpacity>

              {team2Picker && (
                <View style={styles.teamList}>
                  {tournament.teams.map((team) => (
                    <TouchableOpacity
                      key={team.id}
                      style={styles.teamOption}
                      onPress={() => {
                        setTeam2Id(team.id);
                        setTeam2Picker(false);
                      }}
                    >
                      <View
                        style={[
                          styles.optionColor,
                          { backgroundColor: team.color },
                        ]}
                      />
                      <Text style={styles.teamOptionText}>{team.name}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </ScrollView>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  setModalVisible(false);
                  setTeam1Id('');
                  setTeam2Id('');
                  setTeam1Picker(false);
                  setTeam2Picker(false);
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.createButton}
                onPress={handleCreateMatch}
              >
                <Text style={styles.createButtonText}>Schedule</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  listContent: {
    padding: 15,
    paddingBottom: 100,
  },
  matchCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 15,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  matchContent: {
    marginBottom: 12,
  },
  teamsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  teamBox: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  matchTeamName: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 13,
  },
  vsContainer: {
    marginHorizontal: 8,
    paddingHorizontal: 10,
  },
  vsText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#999',
  },
  statusContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  statusBadge: {
    fontSize: 11,
    fontWeight: '600',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  scheduledStatus: {
    backgroundColor: '#e3f2fd',
    color: '#1976d2',
  },
  inProgressStatus: {
    backgroundColor: '#fff3cd',
    color: '#ff6b00',
  },
  completedStatus: {
    backgroundColor: '#e8f5e9',
    color: '#4caf50',
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  startButton: {
    flex: 1,
    backgroundColor: '#2d5016',
    paddingVertical: 10,
    borderRadius: 6,
    alignItems: 'center',
  },
  resumeButton: {
    flex: 1,
    backgroundColor: '#ff6b00',
    paddingVertical: 10,
    borderRadius: 6,
    alignItems: 'center',
  },
  viewButton: {
    flex: 1,
    backgroundColor: '#4caf50',
    paddingVertical: 10,
    borderRadius: 6,
    alignItems: 'center',
  },
  startButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 13,
  },
  viewButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 13,
  },
  deleteButton: {
    width: 40,
    backgroundColor: '#ff4444',
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
  },
  addButton: {
    position: 'absolute',
    bottom: 30,
    left: 15,
    right: 15,
    backgroundColor: '#2d5016',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 20,
    paddingTop: 24,
    maxHeight: '90%',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
    marginTop: 16,
  },
  picker: {
    backgroundColor: '#f5f5f5',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
  },
  pickerText: {
    fontSize: 14,
    color: '#333',
  },
  teamList: {
    backgroundColor: '#f9f9f9',
    borderRadius: 6,
    marginTop: 8,
    marginBottom: 12,
  },
  teamOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  optionColor: {
    width: 24,
    height: 24,
    borderRadius: 4,
    marginRight: 12,
  },
  teamOptionText: {
    fontSize: 14,
    color: '#333',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 24,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  createButton: {
    flex: 1,
    paddingVertical: 12,
    backgroundColor: '#2d5016',
    borderRadius: 8,
    alignItems: 'center',
  },
  createButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  errorText: {
    fontSize: 16,
    color: '#666',
    marginTop: 20,
    marginHorizontal: 20,
  },
});
