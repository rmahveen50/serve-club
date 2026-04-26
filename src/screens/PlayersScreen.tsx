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
import { Player } from '../types';
import uuid from 'react-native-uuid';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

type PlayersScreenProps = NativeStackScreenProps<any, 'Players'>;

export default function PlayersScreen({ route }: PlayersScreenProps) {
  const dispatch = useDispatch<AppDispatch>();
  const { teamId, tournamentId } = route.params;

  const tournament = useSelector((state: RootState) =>
    state.tournaments.items.find((t) => t.id === tournamentId)
  );
  const team = tournament?.teams.find((t) => t.id === teamId);

  const [modalVisible, setModalVisible] = useState(false);
  const [playerName, setPlayerName] = useState('');

  if (!tournament || !team) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Team not found</Text>
      </View>
    );
  }

  const handleAddPlayer = async () => {
    if (!playerName.trim()) {
      Alert.alert('Error', 'Please enter a player name');
      return;
    }

    const newPlayer: Player = {
      id: String(uuid.v4()),
      name: playerName.trim(),
      teamId,
      points: 0,
      matches: 0,
    };

    const updatedTournament = {
      ...tournament,
      teams: tournament.teams.map((t) =>
        t.id === teamId ? { ...t, players: [...t.players, newPlayer] } : t
      ),
    };

    try {
      dispatch(updateTournament(updatedTournament));
      await saveTournament(updatedTournament);
      setPlayerName('');
      setModalVisible(false);
    } catch (error) {
      Alert.alert('Error', 'Failed to add player');
    }
  };

  const handleDeletePlayer = async (playerId: string) => {
    Alert.alert('Delete Player', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const updatedTournament = {
            ...tournament,
            teams: tournament.teams.map((t) =>
              t.id === teamId
                ? { ...t, players: t.players.filter((p) => p.id !== playerId) }
                : t
            ),
          };

          try {
            dispatch(updateTournament(updatedTournament));
            await saveTournament(updatedTournament);
          } catch (error) {
            Alert.alert('Error', 'Failed to delete player');
          }
        },
      },
    ]);
  };

  const renderPlayer = ({ item }: { item: Player }) => (
    <View style={styles.playerCard}>
      <View style={[styles.playerAvatar, { backgroundColor: team.color }]}>
        <Text style={styles.playerAvatarText}>
          {item.name.charAt(0).toUpperCase()}
        </Text>
      </View>
      <Text style={styles.playerName}>{item.name}</Text>
      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => handleDeletePlayer(item.id)}
      >
        <Text style={styles.deleteText}>✕</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={[styles.teamBanner, { backgroundColor: team.color }]}>
        <Text style={styles.teamBannerText}>{team.name}</Text>
        <Text style={styles.playerCountText}>
          {team.players.length} player{team.players.length !== 1 ? 's' : ''}
        </Text>
      </View>

      {team.players.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>No players yet</Text>
          <Text style={styles.emptyStateSubtext}>Add players to this team</Text>
        </View>
      ) : (
        <FlatList
          data={team.players}
          renderItem={renderPlayer}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
        />
      )}

      <TouchableOpacity
        style={styles.addButton}
        onPress={() => setModalVisible(true)}
      >
        <Text style={styles.addButtonText}>+ Add Player</Text>
      </TouchableOpacity>

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add Player</Text>

            <Text style={styles.label}>Player name</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter player name"
              value={playerName}
              onChangeText={setPlayerName}
              placeholderTextColor="#ccc"
              autoFocus
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  setModalVisible(false);
                  setPlayerName('');
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.addPlayerButton}
                onPress={handleAddPlayer}
              >
                <Text style={styles.addPlayerButtonText}>Add Player</Text>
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
  teamBanner: {
    paddingVertical: 20,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  teamBannerText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  playerCountText: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 4,
  },
  listContent: {
    padding: 15,
    paddingBottom: 100,
  },
  playerCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 15,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  playerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  playerAvatarText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  playerName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: '#333',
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
    fontSize: 14,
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
  addPlayerButton: {
    flex: 1,
    paddingVertical: 12,
    backgroundColor: '#2d5016',
    borderRadius: 8,
    alignItems: 'center',
  },
  addPlayerButtonText: {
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
