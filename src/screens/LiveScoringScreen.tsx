import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { RootState, AppDispatch } from '../store';
import { updateTournament } from '../store/tournamentSlice';
import { saveTournament } from '../services/storage';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

type LiveScoringScreenProps = NativeStackScreenProps<any, 'LiveScoring'>;

export default function LiveScoringScreen({ route, navigation }: LiveScoringScreenProps) {
  const dispatch = useDispatch<AppDispatch>();
  const { matchId, tournamentId } = route.params;

  const tournament = useSelector((state: RootState) =>
    state.tournaments.items.find((t) => t.id === tournamentId)
  );

  const match = tournament?.matches.find((m) => m.id === matchId);
  const team1 = tournament?.teams.find((t) => t.id === match?.team1Id);
  const team2 = tournament?.teams.find((t) => t.id === match?.team2Id);

  const [currentSetIndex, setCurrentSetIndex] = useState(0);

  if (!tournament || !match || !team1 || !team2) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Match not found</Text>
      </View>
    );
  }

  const currentSet = match.sets[currentSetIndex];
  const totalSets = match.sets.length;
  const isMatchComplete = match.status === 'completed';

  const team1SetsWon = match.sets.filter(
    (s) => s.completed && s.team1Points > s.team2Points
  ).length;
  const team2SetsWon = match.sets.filter(
    (s) => s.completed && s.team2Points > s.team1Points
  ).length;

  const setWinner =
    currentSet.completed
      ? currentSet.team1Points > currentSet.team2Points
        ? team1.name
        : team2.name
      : null;

  const canGoNext =
    currentSet.completed && currentSetIndex < totalSets - 1 && !isMatchComplete;

  const handleAdjustScore = async (teamNumber: 1 | 2, delta: 1 | -1) => {
    const updatedMatch = { ...match, sets: [...match.sets] };
    const currentSetToUpdate = { ...match.sets[currentSetIndex] };

    if (teamNumber === 1) {
      const next = currentSetToUpdate.team1Points + delta;
      if (next < 0) return;
      currentSetToUpdate.team1Points = next;
    } else {
      const next = currentSetToUpdate.team2Points + delta;
      if (next < 0) return;
      currentSetToUpdate.team2Points = next;
    }

    // Recalculate set completion: first team to reach pointsPerSet wins (no tie allowed)
    const { team1Points, team2Points } = currentSetToUpdate;
    const t1Enough = team1Points >= tournament.pointsPerSet;
    const t2Enough = team2Points >= tournament.pointsPerSet;
    currentSetToUpdate.completed =
      (t1Enough || t2Enough) && team1Points !== team2Points;

    updatedMatch.sets[currentSetIndex] = currentSetToUpdate;

    // Recalculate match-level state
    const newTeam1Sets = updatedMatch.sets.filter(
      (s) => s.completed && s.team1Points > s.team2Points
    ).length;
    const newTeam2Sets = updatedMatch.sets.filter(
      (s) => s.completed && s.team2Points > s.team1Points
    ).length;
    const setsNeeded = Math.ceil(tournament.setsPerMatch / 2);

    if (newTeam1Sets >= setsNeeded || newTeam2Sets >= setsNeeded) {
      updatedMatch.status = 'completed';
    } else if (updatedMatch.sets.some((s) => s.team1Points > 0 || s.team2Points > 0)) {
      updatedMatch.status = 'in-progress';
    } else {
      updatedMatch.status = 'scheduled';
    }

    updatedMatch.team1Score = newTeam1Sets;
    updatedMatch.team2Score = newTeam2Sets;

    const updatedTournament = {
      ...tournament,
      matches: tournament.matches.map((m) =>
        m.id === matchId ? updatedMatch : m
      ),
    };

    try {
      dispatch(updateTournament(updatedTournament));
      await saveTournament(updatedTournament);
    } catch (error) {
      Alert.alert('Error', 'Failed to update score');
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.matchScoreLabel}>
          Sets  {team1SetsWon} – {team2SetsWon}
        </Text>
        <View style={styles.setNavRow}>
          <TouchableOpacity
            style={[styles.setNavBtn, currentSetIndex === 0 && styles.setNavBtnDisabled]}
            onPress={() => currentSetIndex > 0 && setCurrentSetIndex(currentSetIndex - 1)}
            disabled={currentSetIndex === 0}
          >
            <Text style={styles.setNavBtnText}>‹</Text>
          </TouchableOpacity>

          <Text style={styles.setTitle}>
            Set {currentSetIndex + 1}{totalSets > 1 ? ` / ${totalSets}` : ''}
          </Text>

          <TouchableOpacity
            style={[styles.setNavBtn, !canGoNext && styles.setNavBtnDisabled]}
            onPress={() => canGoNext && setCurrentSetIndex(currentSetIndex + 1)}
            disabled={!canGoNext}
          >
            <Text style={styles.setNavBtnText}>›</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.statusText}>
          {isMatchComplete
            ? 'Match Complete'
            : currentSet.completed
            ? 'Set Complete'
            : match.status === 'in-progress'
            ? 'In Progress'
            : 'Tap + to start scoring'}
        </Text>
      </View>

      {/* Score panels — +/− live inside each team's colored card */}
      <View style={styles.scorePanels}>
        <View style={[styles.scorePanel, { backgroundColor: team1.color }]}>
          <Text style={styles.teamLabel} numberOfLines={1}>{team1.name}</Text>
          <Text style={styles.scoreNumber}>{currentSet.team1Points}</Text>
          <View style={styles.panelControls}>
            <TouchableOpacity
              style={[styles.adjustBtn, styles.minusBtn, currentSet.team1Points === 0 && styles.adjustBtnDisabled]}
              onPress={() => handleAdjustScore(1, -1)}
              disabled={currentSet.team1Points === 0}
            >
              <Text style={styles.adjustBtnText}>−</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.adjustBtn, styles.plusBtn, (currentSet.completed || isMatchComplete) && styles.adjustBtnDisabled]}
              onPress={() => handleAdjustScore(1, 1)}
              disabled={currentSet.completed || isMatchComplete}
            >
              <Text style={styles.adjustBtnText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.vsCol}>
          <Text style={styles.vsText}>VS</Text>
        </View>

        <View style={[styles.scorePanel, { backgroundColor: team2.color }]}>
          <Text style={styles.teamLabel} numberOfLines={1}>{team2.name}</Text>
          <Text style={styles.scoreNumber}>{currentSet.team2Points}</Text>
          <View style={styles.panelControls}>
            <TouchableOpacity
              style={[styles.adjustBtn, styles.minusBtn, currentSet.team2Points === 0 && styles.adjustBtnDisabled]}
              onPress={() => handleAdjustScore(2, -1)}
              disabled={currentSet.team2Points === 0}
            >
              <Text style={styles.adjustBtnText}>−</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.adjustBtn, styles.plusBtn, (currentSet.completed || isMatchComplete) && styles.adjustBtnDisabled]}
              onPress={() => handleAdjustScore(2, 1)}
              disabled={currentSet.completed || isMatchComplete}
            >
              <Text style={styles.adjustBtnText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Set complete banner */}
      {currentSet.completed && !isMatchComplete && (
        <View style={styles.setCompleteBanner}>
          <Text style={styles.setBannerTitle}>Set {currentSetIndex + 1} Complete</Text>
          {setWinner && (
            <Text style={styles.setBannerWinner}>{setWinner} wins this set</Text>
          )}
          {canGoNext && (
            <TouchableOpacity
              style={styles.nextSetBtn}
              onPress={() => setCurrentSetIndex(currentSetIndex + 1)}
            >
              <Text style={styles.nextSetBtnText}>Next Set →</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Match complete banner */}
      {isMatchComplete && (
        <View style={styles.matchCompleteBanner}>
          <Text style={styles.matchBannerTitle}>Match Complete</Text>
          <Text style={styles.matchBannerScore}>
            {team1.name}  {team1SetsWon} – {team2SetsWon}  {team2.name}
          </Text>
          <TouchableOpacity
            style={styles.doneBtn}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.doneBtnText}>← Back to Matches</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Set history chips — only when there are multiple sets */}
      {totalSets > 1 && (
        <View style={styles.setsHistory}>
          <Text style={styles.setsHistoryLabel}>Sets</Text>
          <View style={styles.setsRow}>
            {match.sets.map((set, index) => (
              <TouchableOpacity
                key={set.id}
                onPress={() => setCurrentSetIndex(index)}
                style={[
                  styles.setChip,
                  index === currentSetIndex && styles.setChipActive,
                  set.completed && index !== currentSetIndex && styles.setChipDone,
                ]}
              >
                <Text
                  style={[
                    styles.setChipText,
                    index === currentSetIndex && styles.setChipActiveText,
                    set.completed && index !== currentSetIndex && styles.setChipDoneText,
                  ]}
                >
                  {set.completed
                    ? `${set.team1Points}–${set.team2Points}`
                    : `Set ${index + 1}`}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    paddingBottom: 40,
  },

  // Header
  header: {
    backgroundColor: '#2d5016',
    paddingTop: 16,
    paddingBottom: 20,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  matchScoreLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  setNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  setNavBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  setNavBtnDisabled: {
    opacity: 0.25,
  },
  setNavBtnText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '500',
    lineHeight: 28,
  },
  setTitle: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
    minWidth: 110,
    textAlign: 'center',
  },
  statusText: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 12,
    marginTop: 10,
    letterSpacing: 0.5,
  },

  // Score panels
  scorePanels: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 20,
    gap: 8,
    alignItems: 'stretch',
  },
  scorePanel: {
    flex: 1,
    borderRadius: 16,
    paddingVertical: 24,
    paddingHorizontal: 10,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 5,
  },
  teamLabel: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
  },
  scoreNumber: {
    color: '#fff',
    fontSize: 76,
    fontWeight: '800',
    lineHeight: 84,
    marginBottom: 18,
  },
  panelControls: {
    flexDirection: 'row',
    gap: 12,
  },
  adjustBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    justifyContent: 'center',
    alignItems: 'center',
  },
  minusBtn: {
    backgroundColor: 'rgba(0,0,0,0.15)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  plusBtn: {
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  adjustBtnDisabled: {
    opacity: 0.3,
  },
  adjustBtnText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    lineHeight: 28,
  },
  vsCol: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  vsText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#bbb',
    letterSpacing: 1,
  },

  // Set complete banner
  setCompleteBanner: {
    marginHorizontal: 16,
    marginBottom: 16,
    backgroundColor: '#e8f5e9',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#a5d6a7',
  },
  setBannerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2e7d32',
    marginBottom: 4,
  },
  setBannerWinner: {
    fontSize: 13,
    color: '#388e3c',
    marginBottom: 12,
  },
  nextSetBtn: {
    backgroundColor: '#2d5016',
    paddingHorizontal: 28,
    paddingVertical: 10,
    borderRadius: 8,
  },
  nextSetBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },

  // Match complete banner
  matchCompleteBanner: {
    marginHorizontal: 16,
    marginBottom: 16,
    backgroundColor: '#2d5016',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  matchBannerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 6,
  },
  matchBannerScore: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 16,
  },
  doneBtn: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  doneBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },

  // Set history
  setsHistory: {
    marginHorizontal: 16,
    marginTop: 4,
  },
  setsHistoryLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#aaa',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: 8,
  },
  setsRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  setChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  setChipActive: {
    backgroundColor: '#2d5016',
    borderColor: '#2d5016',
  },
  setChipDone: {
    backgroundColor: '#e8f5e9',
    borderColor: '#a5d6a7',
  },
  setChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#777',
  },
  setChipActiveText: {
    color: '#fff',
  },
  setChipDoneText: {
    color: '#388e3c',
  },

  errorText: {
    fontSize: 16,
    color: '#666',
    margin: 20,
  },
});
