import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { RootState, AppDispatch } from '../store';
import {
  setCurrentTournament,
  deleteTournament,
} from '../store/tournamentSlice';
import { deleteTournament as deleteTournamentStorage } from '../services/storage';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

type HomeScreenProps = NativeStackScreenProps<any, 'Home'>;

export default function HomeScreen({ navigation }: HomeScreenProps) {
  const dispatch = useDispatch<AppDispatch>();
  const tournaments = useSelector((state: RootState) => state.tournaments.items);

  const handleCreateTournament = () => {
    navigation.navigate('CreateTournament');
  };

  const handleTournamentSelect = (tournamentId: string) => {
    dispatch(setCurrentTournament(tournamentId));
    navigation.navigate('TournamentDetail', { tournamentId });
  };

  const handleDeleteTournament = (tournamentId: string) => {
    Alert.alert(
      'Delete Tournament',
      'Are you sure you want to delete this tournament?',
      [
        { text: 'Cancel', onPress: () => {}, style: 'cancel' },
        {
          text: 'Delete',
          onPress: async () => {
            dispatch(deleteTournament(tournamentId));
            await deleteTournamentStorage(tournamentId);
          },
          style: 'destructive',
        },
      ]
    );
  };

  const renderTournament = ({ item }: any) => (
    <TouchableOpacity
      style={styles.tournamentCard}
      onPress={() => handleTournamentSelect(item.id)}
    >
      <View style={styles.cardContent}>
        <Text style={styles.tournamentName}>{item.name}</Text>
        <Text style={styles.tournamentInfo}>
          {item.sport.charAt(0).toUpperCase() + item.sport.slice(1)} •{' '}
          {item.teams.length} teams
        </Text>
        <Text style={styles.tournamentDate}>
          Created: {new Date(item.createdAt).toLocaleDateString()}
        </Text>
      </View>
      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => handleDeleteTournament(item.id)}
      >
        <Text style={styles.deleteButtonText}>✕</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>ServeClub</Text>
        <Text style={styles.headerSubtitle}>
          Net sports scoring for local clubs
        </Text>
      </View>

      {tournaments.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>No tournaments yet</Text>
          <Text style={styles.emptyStateSubtext}>
            Create one to get started
          </Text>
        </View>
      ) : (
        <FlatList
          data={tournaments}
          renderItem={renderTournament}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
        />
      )}

      <TouchableOpacity
        style={styles.createButton}
        onPress={handleCreateTournament}
      >
        <Text style={styles.createButtonText}>+ Create Tournament</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#2d5016',
    paddingTop: 40,
    paddingBottom: 30,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#ddd',
    marginTop: 5,
  },
  listContent: {
    padding: 15,
    paddingBottom: 100,
  },
  tournamentCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 15,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  cardContent: {
    flex: 1,
  },
  tournamentName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  tournamentInfo: {
    fontSize: 13,
    color: '#666',
    marginTop: 4,
  },
  tournamentDate: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  deleteButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#ff4444',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
  deleteButtonText: {
    color: '#fff',
    fontSize: 18,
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
  createButton: {
    position: 'absolute',
    bottom: 30,
    left: 15,
    right: 15,
    backgroundColor: '#2d5016',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  createButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
