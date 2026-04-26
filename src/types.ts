export interface Player {
  id: string;
  name: string;
  teamId: string;
  points: number;
  matches: number;
}

export interface Team {
  id: string;
  name: string;
  color: string;
  tournamentId: string;
  wins: number;
  losses: number;
  points: number;
  players: Player[];
}

export interface Match {
  id: string;
  tournamentId: string;
  team1Id: string;
  team2Id: string;
  team1Score: number;
  team2Score: number;
  status: 'scheduled' | 'in-progress' | 'completed';
  sets: Set[];
  createdAt: string;
}

export interface Set {
  id: string;
  team1Points: number;
  team2Points: number;
  completed: boolean;
}

export interface Tournament {
  id: string;
  name: string;
  sport: 'throwball' | 'volleyball' | 'badminton' | 'other';
  format: 'round-robin' | 'knockout';
  setsPerMatch: number;
  pointsPerSet: number;
  createdAt: string;
  teams: Team[];
  matches: Match[];
}

export interface AppState {
  tournaments: {
    items: Tournament[];
    currentTournamentId: string | null;
  };
  matches: {
    currentMatchId: string | null;
  };
}
