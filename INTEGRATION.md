# ServeClub - Integration & API Guide

## Current Architecture

ServeClub is built as a **standalone mobile app** with **local data persistence** using AsyncStorage. This guide covers how to extend it with backend services.

## Local-First Approach (Current)

```
Mobile App (React Native)
    ↓
    ├→ Redux Store (state management)
    ├→ AsyncStorage (local persistence)
    └→ File system (if needed)
```

**Pros:**
- Works offline
- No network latency
- No server costs
- User data stays on device

**Cons:**
- Single device only
- No cloud backup
- No cross-device sync

## Hybrid Approach (Recommended for Next Phase)

```
Mobile App (React Native)
    ↓
    ├→ Redux Store
    ├→ AsyncStorage (local cache)
    ├→ Firebase/Backend (sync)
    └→ API Client
        ↓
    Backend Server
    ├→ Database
    ├→ Authentication
    ├→ Push Notifications
    └→ Analytics
```

## Adding Backend Integration

### Step 1: Install Dependencies

```bash
npm install axios
# Or for Firebase
npm install firebase
# Or for Supabase
npm install @supabase/supabase-js
```

### Step 2: Create API Service

```typescript
// src/services/api.ts
import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const tournamentAPI = {
  // Get all tournaments
  getTournaments: async (userId: string) => {
    const { data } = await api.get(`/tournaments?userId=${userId}`);
    return data;
  },

  // Create tournament
  createTournament: async (tournament: Tournament, userId: string) => {
    const { data } = await api.post('/tournaments', {
      ...tournament,
      userId,
    });
    return data;
  },

  // Update tournament
  updateTournament: async (
    tournamentId: string,
    tournament: Partial<Tournament>
  ) => {
    const { data } = await api.put(`/tournaments/${tournamentId}`, tournament);
    return data;
  },

  // Delete tournament
  deleteTournament: async (tournamentId: string) => {
    await api.delete(`/tournaments/${tournamentId}`);
  },
};

export const matchAPI = {
  // Score update
  updateMatch: async (matchId: string, match: Partial<Match>) => {
    const { data } = await api.put(`/matches/${matchId}`, match);
    return data;
  },
};
```

### Step 3: Create Sync Service

```typescript
// src/services/sync.ts
import { getTournaments, saveTournament } from './storage';
import { tournamentAPI } from './api';

export const syncWithServer = async (userId: string) => {
  try {
    // Get local tournaments
    const localTournaments = await getTournaments();

    // Sync each tournament
    for (const tournament of localTournaments) {
      if (!tournament.syncedAt) {
        // New tournament - push to server
        const synced = await tournamentAPI.createTournament(tournament, userId);
        await saveTournament({ ...tournament, id: synced.id, syncedAt: Date.now() });
      } else if (tournament.updatedAt > tournament.syncedAt) {
        // Updated tournament - push to server
        await tournamentAPI.updateTournament(tournament.id, tournament);
        await saveTournament({ ...tournament, syncedAt: Date.now() });
      }
    }

    // Fetch server tournaments
    const serverTournaments = await tournamentAPI.getTournaments(userId);

    // Merge with local (server wins on conflicts)
    for (const serverT of serverTournaments) {
      const localT = localTournaments.find((t) => t.id === serverT.id);
      if (!localT || serverT.updatedAt > localT.updatedAt) {
        await saveTournament(serverT);
      }
    }
  } catch (error) {
    console.error('Sync failed:', error);
    // Gracefully degrade - app still works offline
  }
};
```

### Step 4: Update Components

```typescript
// In HomeScreen.tsx
import { syncWithServer } from '../services/sync';

useEffect(() => {
  const user = getCurrentUser(); // Your auth method
  if (user) {
    syncWithServer(user.id);
  }
}, []);
```

## Backend API Specification

### Endpoints

#### Tournaments

```http
GET    /api/tournaments?userId=<id>
POST   /api/tournaments
PUT    /api/tournaments/<id>
DELETE /api/tournaments/<id>
```

Request/Response:
```json
{
  "id": "uuid",
  "name": "Summer Tournament",
  "sport": "throwball",
  "format": "round-robin",
  "setsPerMatch": 3,
  "pointsPerSet": 21,
  "teams": [...],
  "matches": [...],
  "createdAt": "2025-01-01T00:00:00Z",
  "updatedAt": "2025-01-01T00:00:00Z",
  "syncedAt": 1704067200000,
  "userId": "user-id"
}
```

#### Matches

```http
PUT    /api/matches/<id>
GET    /api/matches?tournamentId=<id>
```

Request:
```json
{
  "team1Score": 2,
  "team2Score": 1,
  "status": "completed",
  "sets": [...]
}
```

#### Teams

```http
PUT    /api/teams/<id>
GET    /api/teams?tournamentId=<id>
```

## Firebase Integration Example

```typescript
// src/services/firebase.ts
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, setDoc, doc } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID,
  storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.REACT_APP_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

// Save tournament to Firebase
export const saveTournamentToFirebase = async (tournament: Tournament) => {
  const user = auth.currentUser;
  if (!user) throw new Error('User not authenticated');

  const tournamentRef = doc(
    db,
    'users',
    user.uid,
    'tournaments',
    tournament.id
  );
  await setDoc(tournamentRef, tournament);
};
```

## Authentication

### Add Auth Service

```typescript
// src/services/auth.ts
export interface User {
  id: string;
  email: string;
  displayName?: string;
}

export const login = async (email: string, password: string): Promise<User> => {
  // Implement your auth logic
};

export const logout = async (): Promise<void> => {
  // Implement logout
};

export const getCurrentUser = (): User | null => {
  // Get from Redux or session
};
```

### Add Auth Screen

```typescript
// src/screens/LoginScreen.tsx
import { login } from '../services/auth';

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async () => {
    try {
      const user = await login(email, password);
      // Navigate to main app
      navigation.replace('Home');
    } catch (error) {
      Alert.alert('Login failed', error.message);
    }
  };

  return (
    <View>
      {/* Login UI */}
    </View>
  );
}
```

## Supabase Integration

### Setup Supabase

```typescript
// src/services/supabase.ts
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.REACT_APP_SUPABASE_URL;
const supabaseAnonKey = process.env.REACT_APP_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Get tournaments
export const getTournamentsFromSupabase = async (userId: string) => {
  const { data, error } = await supabase
    .from('tournaments')
    .select('*')
    .eq('user_id', userId);

  if (error) throw error;
  return data;
};

// Update match in real-time
export const subscribeToMatch = (matchId: string, callback) => {
  return supabase
    .from('matches')
    .on('*', (payload) => {
      callback(payload.new);
    })
    .subscribe();
};
```

### Database Schema (PostgreSQL)

```sql
-- Users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(255) UNIQUE NOT NULL,
  display_name VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Tournaments table
CREATE TABLE tournaments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  sport VARCHAR(50),
  format VARCHAR(50),
  sets_per_match INT,
  points_per_set INT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Teams table
CREATE TABLE teams (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tournament_id UUID REFERENCES tournaments(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  color VARCHAR(7),
  wins INT DEFAULT 0,
  losses INT DEFAULT 0,
  points INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Matches table
CREATE TABLE matches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tournament_id UUID REFERENCES tournaments(id) ON DELETE CASCADE,
  team1_id UUID REFERENCES teams(id),
  team2_id UUID REFERENCES teams(id),
  team1_score INT DEFAULT 0,
  team2_score INT DEFAULT 0,
  status VARCHAR(50) DEFAULT 'scheduled',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Match sets table
CREATE TABLE match_sets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  match_id UUID REFERENCES matches(id) ON DELETE CASCADE,
  team1_points INT DEFAULT 0,
  team2_points INT DEFAULT 0,
  completed BOOLEAN DEFAULT FALSE,
  set_number INT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_tournaments_user_id ON tournaments(user_id);
CREATE INDEX idx_teams_tournament_id ON teams(tournament_id);
CREATE INDEX idx_matches_tournament_id ON matches(tournament_id);
CREATE INDEX idx_match_sets_match_id ON match_sets(match_id);
```

## Offline First Pattern

### Conflict Resolution

```typescript
// Automatic merge strategy
export const mergeConflicts = (local: Tournament, server: Tournament) => {
  return {
    ...local,
    teams: mergeArrays(local.teams, server.teams, 'id'),
    matches: mergeArrays(local.matches, server.matches, 'id'),
    updatedAt: Math.max(local.updatedAt, server.updatedAt),
  };
};

const mergeArrays = (
  local: any[],
  server: any[],
  keyField: string
) => {
  const merged = new Map();

  // Add server items
  server.forEach((item) => {
    merged.set(item[keyField], item);
  });

  // Add/update local items (local takes precedence for offline edits)
  local.forEach((item) => {
    if (!merged.has(item[keyField]) || item.updatedAt > merged.get(item[keyField]).updatedAt) {
      merged.set(item[keyField], item);
    }
  });

  return Array.from(merged.values());
};
```

## Real-Time Updates

### Push Notifications

```typescript
// src/services/notifications.ts
import * as Notifications from 'expo-notifications';

export const requestNotificationPermissions = async () => {
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
};

export const subscribeToNotifications = () => {
  const subscription = Notifications.addNotificationResponseReceivedListener(
    (response) => {
      const data = response.notification.request.content.data;
      // Handle notification action
      console.log('Notification received:', data);
    }
  );

  return subscription;
};
```

## Monitoring & Analytics

```typescript
// src/services/analytics.ts
import { getAnalytics, logEvent } from 'firebase/analytics';

const analytics = getAnalytics();

export const trackEvent = (eventName: string, params?: any) => {
  logEvent(analytics, eventName, params);
};

// Usage in components
trackEvent('tournament_created', {
  sport: tournament.sport,
  teamCount: tournament.teams.length,
});

trackEvent('match_completed', {
  duration: matchDuration,
  setCount: match.sets.length,
});
```

## Migration Path

### Phase 1: Current (Local Only)
- ✅ Offline functionality
- ✅ Local storage
- ✅ No backend needed

### Phase 2: Add Backend (3-6 months)
- Add authentication
- Cloud sync
- Simple REST API
- Single user support

### Phase 3: Advanced (6-12 months)
- Real-time collaboration
- Multi-user tournaments
- Analytics dashboard
- Push notifications

### Phase 4: Scale (1-2 years)
- Public tournament directory
- Social features
- Sponsorship integration
- Web app

## Environment Variables

```bash
# .env file
REACT_APP_API_URL=http://localhost:3000
REACT_APP_FIREBASE_API_KEY=
REACT_APP_FIREBASE_AUTH_DOMAIN=
REACT_APP_SUPABASE_URL=
REACT_APP_SUPABASE_ANON_KEY=
```

## Testing Backend Integration

```bash
# Start mock API server
npm install -g json-server
json-server --watch db.json --port 3000
```

```json
// db.json
{
  "tournaments": [
    {
      "id": "1",
      "name": "Test Tournament",
      "sport": "throwball",
      ...
    }
  ]
}
```

## Resources

- [Firebase Docs](https://firebase.google.com/docs)
- [Supabase Docs](https://supabase.com/docs)
- [Axios Documentation](https://axios-http.com/)
- [React Query](https://tanstack.com/query/latest) - Alternative to Redux for server state
- [RTK Query](https://redux-toolkit.js.org/rtk-query/overview) - Built-in server sync for Redux

---

Start with **Phase 1 (local only)**, then gradually add backend features as needed.
