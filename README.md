# ServeClub - Net Sports Tournament Scoring App

A React Native app for scoring and managing tournament stats for club net sports like Throwball, Volleyball, and Badminton on Android and iOS.

## Features

✅ **Create Tournaments** - Set up tournaments with custom sport, format, and scoring rules
✅ **Team Management** - Add teams with custom colors
✅ **Match Scheduling** - Schedule matches between teams in round-robin or knockout format
✅ **Live Scoring** - Real-time point scoring with undo functionality
✅ **Auto Standings** - Automatically calculated leaderboard based on wins/losses
✅ **Data Persistence** - All data saved locally using AsyncStorage
✅ **Multi-Sport Support** - Throwball, Volleyball, Badminton (extensible)

## Tech Stack

- **React Native** with Expo
- **Redux Toolkit** for state management
- **TypeScript** for type safety
- **React Navigation** for routing
- **AsyncStorage** for data persistence

## Project Structure

```
src/
├── screens/              # All app screens
│   ├── HomeScreen.tsx
│   ├── CreateTournamentScreen.tsx
│   ├── TournamentDetailScreen.tsx
│   ├── TeamsScreen.tsx
│   ├── MatchesScreen.tsx
│   ├── LiveScoringScreen.tsx
│   └── StandingsScreen.tsx
├── store/               # Redux configuration
│   ├── index.ts
│   ├── tournamentSlice.ts
│   └── matchSlice.ts
├── services/            # Business logic & storage
│   └── storage.ts
└── types.ts             # TypeScript interfaces
```

## Installation & Setup

### Prerequisites
- Node.js 16+ installed
- npm or yarn package manager
- Expo CLI: `npm install -g expo-cli`

### Steps

1. **Install Dependencies**
   ```bash
   cd serveClub
   npm install
   ```

2. **Start the App**
   
   **For Expo Go (quickest setup)**
   ```bash
   npm start
   ```
   Then:
   - Android: Press `a`
   - iOS: Press `i`
   - Web: Press `w`

   **For iOS (requires macOS)**
   ```bash
   npm run ios
   ```

   **For Android**
   ```bash
   npm run android
   ```

## Usage Guide

### 1. Create a Tournament
- From home screen, tap "+ Create Tournament"
- Enter tournament name
- Select sport (Throwball, Volleyball, Badminton)
- Choose format (Round Robin or Knockout)
- Set points per set (typically 21)
- Tap "Create tournament"

### 2. Add Teams
- Go to "Teams" tab
- Tap "+ Add Team"
- Enter team name and pick a color
- Tap "Add Team"
- Repeat for all teams

### 3. Schedule Matches
- Go to "Matches" tab
- Tap "+ Schedule Match"
- Select two teams
- Tap "Schedule"
- Matches appear in the list

### 4. Score Live
- From matches list, tap "Start" on a match
- Add points for either team
- Use "Undo" to correct mistakes
- Navigate between sets with "Next Set"
- Sets auto-complete when one team reaches the point limit
- Match auto-completes when a team wins required sets

### 5. View Standings
- Go to "Standings" tab
- Teams ranked by:
  - Total points (wins × 3)
  - Point difference
  - Points for
- Only includes completed matches

## Key Components

### Redux Store
- **tournaments**: List of tournaments and current tournament
- **matches**: Current match state

### Data Model
```typescript
Tournament {
  id: string
  name: string
  sport: 'throwball' | 'volleyball' | 'badminton'
  format: 'round-robin' | 'knockout'
  setsPerMatch: number (1, 3, or 5)
  pointsPerSet: number
  teams: Team[]
  matches: Match[]
}

Team {
  id: string
  name: string
  color: string
  wins: number
  losses: number
  points: number
}

Match {
  id: string
  team1Id: string
  team2Id: string
  status: 'scheduled' | 'in-progress' | 'completed'
  sets: Set[]
  team1Score: number (sets won)
  team2Score: number (sets won)
}

Set {
  team1Points: number
  team2Points: number
  completed: boolean
}
```

## Customization

### Add New Sports
Edit `CreateTournamentScreen.tsx`:
```typescript
const SPORTS = [
  { label: 'Throwball', value: 'throwball' },
  { label: 'Volleyball', value: 'volleyball' },
  { label: 'Badminton', value: 'badminton' },
  { label: 'New Sport', value: 'newsport' }, // Add here
];
```

### Change Color Theme
Primary color is `#2d5016` (green). Search and replace in all files to change:
- Header background
- Buttons
- Accents

### Add Firebase Backend
1. Install: `npm install firebase`
2. Create `services/firebase.ts`
3. Update `saveTournament()` and `getTournaments()` in `services/storage.ts` to sync with Firebase

## Scoring Logic

### Points Calculation
- **Match Winner**: First team to win required sets (e.g., best of 3 = 2 sets)
- **Set Winner**: First team to reach pointsPerSet (e.g., 21)
- **Standings Points**: Win = 3 pts, Loss = 0 pts
- **Tiebreaker**: Point difference, then points for

### Example: Best of 3, 21 points
- Set 1: Team A 21, Team B 18 → Set to Team A
- Set 2: Team A 19, Team B 21 → Set to Team B
- Set 3 (deciding): Team A 25, Team B 23 → Set to Team A
- Match Winner: Team A (2 sets to 1)

## Features to Add

- 📊 Export standings as PDF/CSV
- 🏆 Tournament history & archives
- 📱 Push notifications for match reminders
- 🎯 Player stats (individual player scoring)
- ⚙️ Custom scoring rules editor
- 🌐 Multi-device sync with cloud backend
- 📸 Photo upload for teams
- 🏅 Achievement badges

## Build & Deployment

### Build APK (Android)
```bash
eas build --platform android
```

### Build IPA (iOS)
```bash
eas build --platform ios
```

Requires EAS account: `npm install -g eas-cli && eas login`

## Troubleshooting

**App won't start**
- Clear cache: `npm start -- --clear`
- Reinstall: `rm -rf node_modules && npm install`

**Data not persisting**
- Check AsyncStorage: `adb logcat | grep AsyncStorage`
- Clear app data from device settings

**Navigation issues**
- Ensure `@react-navigation` packages are installed
- Check console for missing imports

## License

MIT License

## Support

For issues or feature requests, open an issue on the project repository.

---

**Happy scoring! 🏐**
