import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Provider } from 'react-redux';
import { store } from './src/store';
import { initializeApp } from './src/services/storage';

import HomeScreen from './src/screens/HomeScreen';
import CreateTournamentScreen from './src/screens/CreateTournamentScreen';
import TournamentDetailScreen from './src/screens/TournamentDetailScreen';
import TeamsScreen from './src/screens/TeamsScreen';
import MatchesScreen from './src/screens/MatchesScreen';
import LiveScoringScreen from './src/screens/LiveScoringScreen';
import StandingsScreen from './src/screens/StandingsScreen';
import PlayersScreen from './src/screens/PlayersScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function TournamentStackNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: '#2d5016',
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      }}
    >
      <Stack.Screen
        name="Home"
        component={HomeScreen}
        options={{ title: 'ServeClub' }}
      />
      <Stack.Screen
        name="CreateTournament"
        component={CreateTournamentScreen}
        options={{ title: 'Create Tournament' }}
      />
      <Stack.Screen
        name="TournamentDetail"
        component={TournamentDetailScreen}
        options={{ title: 'Tournament' }}
      />
      <Stack.Screen
        name="Teams"
        component={TeamsScreen}
        options={{ title: 'Teams' }}
      />
      <Stack.Screen
        name="Matches"
        component={MatchesScreen}
        options={{ title: 'Matches' }}
      />
      <Stack.Screen
        name="LiveScoring"
        component={LiveScoringScreen}
        options={{ title: 'Live Scoring' }}
      />
      <Stack.Screen
        name="Standings"
        component={StandingsScreen}
        options={{ title: 'Standings' }}
      />
      <Stack.Screen
        name="Players"
        component={PlayersScreen}
        options={{ title: 'Players' }}
      />
    </Stack.Navigator>
  );
}

export default function App() {
  useEffect(() => {
    initializeApp();
  }, []);

  return (
    <Provider store={store}>
      <NavigationContainer>
        <TournamentStackNavigator />
      </NavigationContainer>
    </Provider>
  );
}
