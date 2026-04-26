# ServeClub - Quick Start Guide

## 5-Minute Setup

### Step 1: Install Dependencies
```bash
cd c:\Users\rmahv\projects\serveClub
npm install
```

### Step 2: Start Development Server
```bash
npm start
```

### Step 3: Open on Device/Emulator

**Option A: Expo Go (Recommended for Testing)**
1. Install "Expo Go" app from Google Play or App Store
2. Scan QR code from terminal with your phone

**Option B: Android Emulator**
- Make sure Android emulator is running
- Press `a` in terminal

**Option C: iOS Simulator (macOS only)**
- Press `i` in terminal

### Step 4: Test the App

1. **Create Tournament**
   - Tap "+ Create Tournament"
   - Name: "Test Tournament"
   - Sport: Throwball
   - Format: Round Robin
   - Points: 21

2. **Add Teams**
   - Go to Teams tab
   - Add "Team A" (Red)
   - Add "Team B" (Blue)
   - Add "Team C" (Green)

3. **Schedule Matches**
   - Go to Matches tab
   - Schedule: A vs B, B vs C, A vs C

4. **Score a Match**
   - Start "A vs B" match
   - Tap "+ Point" buttons to add scores
   - Use Undo if needed
   - Progress to next set when first team wins

5. **View Standings**
   - Go to Standings tab
   - Teams ranked by wins

## File Structure

```
serveClub/
├── src/
│   ├── screens/              ← All app screens
│   ├── store/                ← Redux state management
│   ├── services/             ← Data persistence
│   └── types.ts              ← TypeScript definitions
├── App.tsx                   ← Main app entry
├── package.json
└── README.md
```

## Common Tasks

### Add New Screen
1. Create file in `src/screens/MyNewScreen.tsx`
2. Add to navigation in `App.tsx`
3. Import and use `useSelector`, `useDispatch` for state

### Add New Redux Slice
1. Create file: `src/store/mySlice.ts`
2. Add to store config in `src/store/index.ts`
3. Use actions in components

### Modify Styling
- Edit `styles` object at bottom of each screen file
- Colors: Change `#2d5016` to customize theme

### Add Persistence for New Fields
- Edit `src/services/storage.ts`
- Add new AsyncStorage keys

## Debugging

### View Logs
```bash
# In terminal during npm start
```

### React Native Debugger
```bash
npm install -g react-native-debugger
react-native-debugger
# Then enable in Dev Menu (Shake phone or Cmd+D)
```

### Clear Everything
```bash
npm start -- --clear
```

## Deployment

### Android APK
```bash
npm install -g eas-cli
eas login
eas build --platform android
```

### iOS IPA
```bash
eas build --platform ios
```

## Next Steps

1. ✅ Customize team colors/theme
2. ✅ Add your logo/branding
3. ✅ Test with real tournament data
4. ✅ Deploy to TestFlight or Google Play

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "Module not found" | Run `npm install` |
| White screen | Check terminal for errors |
| AsyncStorage errors | May need to clear app cache |
| Slow on emulator | Use Expo Go on real device |

## Resources

- [React Native Docs](https://reactnative.dev)
- [Expo Docs](https://docs.expo.dev)
- [Redux Toolkit](https://redux-toolkit.js.org)
- [React Navigation](https://reactnavigation.org)

---

**Questions?** Check README.md for detailed documentation.
