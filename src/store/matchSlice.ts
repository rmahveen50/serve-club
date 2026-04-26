import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface MatchState {
  currentMatchId: string | null;
}

const initialState: MatchState = {
  currentMatchId: null,
};

export const matchSlice = createSlice({
  name: 'matches',
  initialState,
  reducers: {
    setCurrentMatch: (state, action: PayloadAction<string | null>) => {
      state.currentMatchId = action.payload;
    },
  },
});

export const { setCurrentMatch } = matchSlice.actions;

export default matchSlice.reducer;
