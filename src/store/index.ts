import { configureStore } from '@reduxjs/toolkit';
import tournamentReducer from './tournamentSlice';
import matchReducer from './matchSlice';

export const store = configureStore({
  reducer: {
    tournaments: tournamentReducer,
    matches: matchReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
