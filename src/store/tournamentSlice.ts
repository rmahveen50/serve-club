import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Tournament } from '../types';
import uuid from 'react-native-uuid';

interface TournamentState {
  items: Tournament[];
  currentTournamentId: string | null;
}

const initialState: TournamentState = {
  items: [],
  currentTournamentId: null,
};

export const tournamentSlice = createSlice({
  name: 'tournaments',
  initialState,
  reducers: {
    setTournaments: (state, action: PayloadAction<Tournament[]>) => {
      state.items = action.payload;
    },
    addTournament: (state, action: PayloadAction<Tournament>) => {
      state.items.push(action.payload);
    },
    setCurrentTournament: (state, action: PayloadAction<string | null>) => {
      state.currentTournamentId = action.payload;
    },
    updateTournament: (state, action: PayloadAction<Tournament>) => {
      const index = state.items.findIndex((t) => t.id === action.payload.id);
      if (index !== -1) {
        state.items[index] = action.payload;
      }
    },
    deleteTournament: (state, action: PayloadAction<string>) => {
      state.items = state.items.filter((t) => t.id !== action.payload);
      if (state.currentTournamentId === action.payload) {
        state.currentTournamentId = null;
      }
    },
  },
});

export const {
  setTournaments,
  addTournament,
  setCurrentTournament,
  updateTournament,
  deleteTournament,
} = tournamentSlice.actions;

export default tournamentSlice.reducer;
