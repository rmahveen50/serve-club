# ServeClub Development Guide

## Development Setup

### Prerequisites
- Node.js 16+
- npm or yarn
- Expo CLI: `npm install -g expo-cli`
- Android Studio (for Android development)
- Xcode (for iOS development on macOS)

### Environment Setup

1. **Clone and Install**
   ```bash
   git clone <repository>
   cd serveClub
   npm install
   ```

2. **Start Development Server**
   ```bash
   npm start
   ```

3. **Setup IDE**
   - VS Code recommended
   - Install ESLint and Prettier extensions

## Architecture

### State Management
ServeClub uses Redux Toolkit for predictable state management:

```
Store
├── tournaments
│   ├── items: Tournament[]
│   └── currentTournamentId: string | null
└── matches
    └── currentMatchId: string | null
```

### Data Flow
```
User Action → Component Event → Redux Action → Reducer → State Update → Re-render
                                                  ↓
                              AsyncStorage (Persistence)
```

### Redux Slices

#### `tournamentSlice.ts`
Handles all tournament-related actions:
- `addTournament`: Create new tournament
- `updateTournament`: Modify tournament (add teams, update matches)
- `deleteTournament`: Remove tournament
- `setCurrentTournament`: Track active tournament

#### `matchSlice.ts`
Manages match state:
- `setCurrentMatch`: Track match being scored

## Component Structure

### Screen Components
Each screen is a full-page component that manages its own local state and Redux integration:

```typescript
export default function MyScreen({ route, navigation }) {
  const dispatch = useDispatch<AppDispatch>();
  const data = useSelector((state: RootState) => state.data);
  
  const handleAction = async () => {
    // 1. Update Redux state
    dispatch(actionCreator(data));
    
    // 2. Persist to storage
    await saveTournament(data);
  };
  
  return <View>...</View>;
}
```

### Key Patterns

**Data Persistence Pattern**
```typescript
// Read from storage
const tournaments = await getTournaments();

// Write to storage
await saveTournament(tournament);
dispatch(updateTournament(tournament));
```

**Derived State with useMemo**
```typescript
const standings = useMemo(() => {
  return tournaments
    .map(calculateStats)
    .sort(sortByStats);
}, [tournaments]);
```

## Common Development Tasks

### Adding a New Feature

#### 1. Add to Redux Store
```typescript
// src/store/featureSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export const featureSlice = createSlice({
  name: 'feature',
  initialState: { /* ... */ },
  reducers: {
    setFeature: (state, action) => {
      state.value = action.payload;
    },
  },
});

export const { setFeature } = featureSlice.actions;
export default featureSlice.reducer;
```

```typescript
// src/store/index.ts - Add to store
import featureReducer from './featureSlice';

export const store = configureStore({
  reducer: {
    feature: featureReducer, // Add this
    tournaments: tournamentReducer,
    matches: matchReducer,
  },
});
```

#### 2. Create Screen Component
```typescript
// src/screens/MyFeatureScreen.tsx
import { useSelector, useDispatch } from 'react-redux';
import { RootState, AppDispatch } from '../store';

export default function MyFeatureScreen({ navigation }) {
  const dispatch = useDispatch<AppDispatch>();
  const data = useSelector((state: RootState) => state.feature.value);
  
  const handleAction = async () => {
    // Implement logic
  };
  
  return <View>{/* UI */}</View>;
}
```

#### 3. Add Navigation
```typescript
// App.tsx
<Stack.Screen
  name="MyFeature"
  component={MyFeatureScreen}
  options={{ title: 'My Feature' }}
/>
```

#### 4. Add Storage
```typescript
// src/services/storage.ts
export const saveFeature = async (feature) => {
  try {
    await AsyncStorage.setItem('feature_key', JSON.stringify(feature));
  } catch (error) {
    console.error('Error saving:', error);
  }
};
```

### Adding a New Sport Type

1. Update types:
```typescript
// src/types.ts
Tournament {
  sport: 'throwball' | 'volleyball' | 'badminton' | 'newsport'
}
```

2. Update sport picker:
```typescript
// CreateTournamentScreen.tsx
const SPORTS = [
  { label: 'Throwball', value: 'throwball' },
  { label: 'New Sport', value: 'newsport' },
];
```

### Extending Scoring Rules

1. Modify `Set` type to include sport-specific fields
2. Update `LiveScoringScreen` with conditional logic
3. Update standings calculations for new rules

## Performance Optimization

### Memoization
```typescript
// Prevent unnecessary re-renders
const MemoizedComponent = React.memo(MyComponent);

// Memoize expensive calculations
const standings = useMemo(() => calculateStandings(), [teams]);
```

### Lazy Loading
```typescript
// Load screens only when needed
const MyScreen = lazy(() => import('./screens/MyScreen'));
```

### AsyncStorage Tips
```typescript
// Batch operations
const [tournaments, matches] = await Promise.all([
  getTournaments(),
  getMatches(),
]);

// Pagination for large datasets
const getTournamentsPage = async (page, limit) => {
  const tournaments = await getTournaments();
  return tournaments.slice(page * limit, (page + 1) * limit);
};
```

## Testing

### Unit Testing
```bash
npm install --save-dev @testing-library/react-native jest
npm test
```

### Manual Testing Checklist
- [ ] Create tournament with each sport
- [ ] Add/delete teams
- [ ] Schedule/delete matches
- [ ] Score a complete match
- [ ] Check standings calculations
- [ ] Force quit app and reopen (test persistence)
- [ ] Test on both Android and iOS

### Test Data
Use `src/data/exampleData.ts` to quickly populate test tournaments:

```typescript
import { exampleTournament } from '../data/exampleData';
// Create tournament from example data
```

## Debugging

### React Native Debugger
```bash
npm install -g react-native-debugger
react-native-debugger
```

Then in app:
- Android: Shake device → Select "Debug"
- iOS: Cmd+D → Select "Debug"

### Console Logging
```typescript
console.log('value:', value);
console.warn('warning:', warning);
console.error('error:', error);
```

### AsyncStorage Inspector
```typescript
// Add to a debug screen
import AsyncStorage from '@react-native-async-storage/async-storage';

const debugStorage = async () => {
  const keys = await AsyncStorage.getAllKeys();
  const values = await AsyncStorage.multiGet(keys);
  console.log('Storage:', values);
};
```

## Code Style

### TypeScript Best Practices
```typescript
// ✅ Good - specific types
interface Team {
  id: string;
  name: string;
}

// ❌ Avoid - any type
const team: any = {};

// ✅ Good - union types for variants
type MatchStatus = 'scheduled' | 'in-progress' | 'completed';

// ❌ Avoid - string literals
const status = 'scheduled';
```

### Component Best Practices
```typescript
// ✅ Good - clear prop names
<Button onPress={handleCreateTournament} />

// ✅ Good - extracted styles
const styles = StyleSheet.create({ ... });

// ✅ Good - memoized callbacks
const handlePress = useCallback(() => { ... }, [deps]);

// ❌ Avoid - inline styles on every render
<View style={{ color: '#fff' }} />
```

## Version Control

### Commit Message Convention
```
feat: Add live scoring screen
fix: Correct standings calculation
docs: Update README with deployment steps
refactor: Simplify tournament reducer
```

### Branching Strategy
```
main          - Production ready
├── develop   - Integration branch
├── feature/* - Feature branches
└── bugfix/*  - Bug fix branches
```

## Deployment

### Build for Distribution

**Android**
```bash
npm install -g eas-cli
eas login
eas build --platform android --type apk
```

**iOS**
```bash
eas build --platform ios
```

### App Store / Play Store
1. Create developer accounts
2. Configure app signing
3. Build and submit through EAS or manual process

## Common Issues & Solutions

### Issue: "Module not found"
**Solution**: `npm install` and restart dev server

### Issue: State not persisting
**Solution**: Check AsyncStorage keys and error handling in `storage.ts`

### Issue: Navigation not working
**Solution**: Verify route names in navigation stack and component

### Issue: Performance slow
**Solution**: 
- Use React DevTools to profile
- Implement memoization
- Reduce re-renders with useCallback

## Future Enhancements

### Phase 2
- [ ] Multi-language support
- [ ] Dark mode theme
- [ ] Player-level statistics
- [ ] Match history export

### Phase 3
- [ ] Cloud sync with Firebase
- [ ] Photo uploads
- [ ] Social sharing
- [ ] Real-time notifications

### Phase 4
- [ ] Machine learning for predictions
- [ ] Advanced analytics dashboard
- [ ] Sponsorship/merchandise integration

## Resources

- [React Native Docs](https://reactnative.dev/docs/getting-started)
- [Redux Toolkit Guide](https://redux-toolkit.js.org/tutorials/quick-start)
- [Expo Documentation](https://docs.expo.dev/)
- [React Navigation Reference](https://reactnavigation.org/docs/getting-started)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)

## Contributing

1. Create feature branch: `git checkout -b feature/my-feature`
2. Make changes and commit
3. Push to branch: `git push origin feature/my-feature`
4. Open Pull Request

---

Happy coding! 🚀
