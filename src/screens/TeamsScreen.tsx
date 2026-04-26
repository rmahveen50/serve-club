import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { RootState, AppDispatch } from '../store';
import { updateTournament } from '../store/tournamentSlice';
import { saveTournament } from '../services/storage';
import { Team } from '../types';
import uuid from 'react-native-uuid';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

type TeamsScreenProps = NativeStackScreenProps<any, 'Teams'>;

const COLORS = [
  '#FF6B6B',
  '#4ECDC4',
  '#45B7D1',
  '#FFA07A',
  '#98D8C8',
  '#F7DC6F',
  '#BB8FCE',
  '#85C1E2',
];

export default function TeamsScreen({ route, navigation }: TeamsScreenProps) {
  const dispatch = useDispatch<AppDispatch>();
  const { tournamentId } = route.params;

  const tournament = useSelector((state: RootState) =>
    state.tournaments.items.find((t) => t.id === tournamentId)
  );

  const [modalVisible, setModalVisible] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [selectedColor, setSelectedColor] = useState(COLORS[0]);

  if (!tournament) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Tournament not found</Text>
      </View>
    );
  }

  const handleAddTeam = async () => {
    if (!teamName.trim()) {
      Alert.alert('Error', 'Please enter a team name');
      return;
    }

    const newTeam: Team = {
      id: String(uuid.v4()),
      name: teamName.trim(),
      color: selectedColor,
      tournamentId,
      wins: 0,
      losses: 0,
      points: 0,
      players: [],
    };

    const updatedTournament = {
      ...tournament,
      teams: [...tournament.teams, newTeam],
    };

    try {
      dispatch(updateTournament(updatedTournament));
      await saveTournament(updatedTournament);
      setTeamName('');
      setSelectedColor(COLORS[0]);
      setModalVisible(false);
    } catch (error) {
      Alert.alert('Error', 'Failed to add team');
    }
  };

  const handleDeleteTeam = async (teamId: string) => {
    Alert.alert(
      'Delete Team',
      'Are you sure? This team will be removed from all matches.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const updatedTournament = {
              ...tournament,
              teams: tournament.teams.filter((t) => t.id !== teamId),
              matches: tournament.matches.filter(
                (m) => m.team1Id !== teamId && m.team2Id !== teamId
              ),
            };

            try {
              dispatch(updateTournament(updatedTournament));
              await saveTournament(updatedTournament);
            } catch (error) {
              Alert.alert('Error', 'Failed to delete team');
            }
          },
        },
      ]
    );
  };

  const renderTeam = ({ item }: any) => (
    <TouchableOpacity
      onPress={() => navigation.navigate('Players', { teamId: item.id, tournamentId })}
    >
      <View style={styles.teamCard}>
        <View style={[styles.teamColorBox, { backgroundColor: item.color }]} />
        <View style={styles.teamInfo}>
          <Text style={styles.teamName}>{item.name}</Text>
          <Text style={styles.teamStats}>
            W: {item.wins} • L: {item.losses} • Pts: {item.points}
          </Text>
          <Text style={styles.playersCount}>
            {item.players?.length || 0} player{(item.players?.length || 0) !== 1 ? 's' : ''}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => handleDeleteTeam(item.id)}
        >
          <Text style={styles.deleteText}>✕</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {tournament.teams.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>No teams yet</Text>
          <Text style={styles.emptyStateSubtext}>
            Add teams to get started
          </Text>
        </View>
      ) : (
        <FlatList
          data={tournament.teams}
          renderItem={renderTeam}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
        />
      )}

      <TouchableOpacity
        style={styles.addButton}
        onPress={() => setModalVisible(true)}
      >
        <Text style={styles.addButtonText}>+ Add Team</Text>
      </TouchableOpacity>

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add New Team</Text>

            <Text style={styles.label}>Team name</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter team name"
              value={teamName}
              onChangeText={setTeamName}
              placeholderTextColor="#ccc"
            />

            <Text style={styles.label}>Team color</Text>
            <View style={styles.colorGrid}>
              {COLORS.map((color) => (
                <TouchableOpacity
                  key={color}
                  style={[
                    styles.colorOption,
                    { backgroundColor: color },
                    selectedColor === color && styles.selectedColor,
                  ]}
                  onPress={() => setSelectedColor(color)}
                >
                  {selectedColor === color && (
                    <Text style={styles.checkmark}>✓</Text>
                  )}
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  setModalVisible(false);
                  setTeamName('');
                  setSelectedColor(COLORS[0]);
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.addTeamButton}
                onPress={handleAddTeam}
              >
                <Text style={styles.addTeamButtonText}>Add Team</Text>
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
  teamCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 15,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  teamColorBox: {
    width: 40,
    height: 40,
    borderRadius: 8,
    marginRight: 15,
  },
  teamInfo: {
    flex: 1,
  },
  teamName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  teamStats: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  deleteButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#ff4444',
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteText: {
    color: '#fff',
    fontSize: 16,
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
  input: {
    backgroundColor: '#f5f5f5',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#333',
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
    justifyContent: 'space-between',
  },
  colorOption: {
    width: '23%',
    aspectRatio: 1,
    borderRadius: 8,
    marginBottom: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedColor: {
    borderWidth: 3,
    borderColor: '#333',
  },
  checkmark: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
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
  addTeamButton: {
    flex: 1,
    paddingVertical: 12,
    backgroundColor: '#2d5016',
    borderRadius: 8,
    alignItems: 'center',
  },
  addTeamButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  playersCount: {
    fontSize: 11,
    color: '#999',
    marginTop: 2,
  },
  errorText: {
    fontSize: 16,
    color: '#666',
    marginTop: 20,
    marginHorizontal: 20,
  },
});
