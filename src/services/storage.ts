import AsyncStorage from '@react-native-async-storage/async-storage';
import { Tournament } from '../types';
import { store } from '../store';
import { setTournaments } from '../store/tournamentSlice';

const TOURNAMENTS_KEY = 'serveclub_tournaments';

export const initializeApp = async () => {
  try {
    const savedTournaments = await AsyncStorage.getItem(TOURNAMENTS_KEY);
    if (savedTournaments) {
      const tournaments = JSON.parse(savedTournaments);
      store.dispatch(setTournaments(tournaments));
    }
  } catch (error) {
    console.error('Error initializing app:', error);
  }
};

export const saveTournaments = async (tournaments: Tournament[]) => {
  try {
    await AsyncStorage.setItem(TOURNAMENTS_KEY, JSON.stringify(tournaments));
  } catch (error) {
    console.error('Error saving tournaments:', error);
  }
};

export const getTournaments = async (): Promise<Tournament[]> => {
  try {
    const tournaments = await AsyncStorage.getItem(TOURNAMENTS_KEY);
    return tournaments ? JSON.parse(tournaments) : [];
  } catch (error) {
    console.error('Error getting tournaments:', error);
    return [];
  }
};

export const saveTournament = async (tournament: Tournament) => {
  try {
    const tournaments = await getTournaments();
    const index = tournaments.findIndex((t) => t.id === tournament.id);
    if (index !== -1) {
      tournaments[index] = tournament;
    } else {
      tournaments.push(tournament);
    }
    await saveTournaments(tournaments);
  } catch (error) {
    console.error('Error saving tournament:', error);
  }
};

export const deleteTournament = async (tournamentId: string) => {
  try {
    const tournaments = await getTournaments();
    const filtered = tournaments.filter((t) => t.id !== tournamentId);
    await saveTournaments(filtered);
  } catch (error) {
    console.error('Error deleting tournament:', error);
  }
};
