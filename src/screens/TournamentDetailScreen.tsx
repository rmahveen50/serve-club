import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  ScrollView,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { RootState, AppDispatch } from '../store';
import { updateTournament } from '../store/tournamentSlice';
import { saveTournament } from '../services/storage';
import { Team, Player, Match, Set } from '../types';
import uuid from 'react-native-uuid';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

type Props = NativeStackScreenProps<any, 'TournamentDetail'>;
type Tab = 'teams' | 'matches' | 'standings';

const COLORS = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A',
  '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2',
];

export default function TournamentDetailScreen({ route, navigation }: Props) {
  const dispatch = useDispatch<AppDispatch>();
  const { tournamentId } = route.params;

  const tournament = useSelector((state: RootState) =>
    state.tournaments.items.find((t) => t.id === tournamentId)
  );

  // ── Tab ──────────────────────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState<Tab>('teams');

  // ── Teams tab ─────────────────────────────────────────────────────────────
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [addTeamModal, setAddTeamModal] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamColor, setNewTeamColor] = useState(COLORS[0]);

  // ── Players (within team detail) ─────────────────────────────────────────
  const [addPlayerModal, setAddPlayerModal] = useState(false);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [playerDetail, setPlayerDetail] = useState<Player | null>(null);

  // ── Matches tab ───────────────────────────────────────────────────────────
  const [addMatchModal, setAddMatchModal] = useState(false);
  const [matchTeam1Id, setMatchTeam1Id] = useState('');
  const [matchTeam2Id, setMatchTeam2Id] = useState('');
  const [team1Picker, setTeam1Picker] = useState(false);
  const [team2Picker, setTeam2Picker] = useState(false);

  if (!tournament) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Tournament not found</Text>
      </View>
    );
  }

  const selectedTeam = tournament.teams.find((t) => t.id === selectedTeamId);

  // ── Standings calc ────────────────────────────────────────────────────────
  const standings = useMemo(() => {
    return tournament.teams
      .map((team) => {
        const played = tournament.matches.filter(
          (m) =>
            (m.team1Id === team.id || m.team2Id === team.id) &&
            m.status === 'completed'
        );
        let wins = 0, losses = 0, pf = 0, pa = 0;
        played.forEach((m) => {
          const mine = m.team1Id === team.id ? m.team1Score : m.team2Score;
          const opp = m.team1Id === team.id ? m.team2Score : m.team1Score;
          mine > opp ? wins++ : losses++;
          pf += mine;
          pa += opp;
        });
        return {
          ...team,
          wins, losses,
          pointDiff: pf - pa,
          totalPts: wins * 3,
          matchesPlayed: played.length,
        };
      })
      .sort((a, b) => {
        if (b.totalPts !== a.totalPts) return b.totalPts - a.totalPts;
        if (b.pointDiff !== a.pointDiff) return b.pointDiff - a.pointDiff;
        return 0;
      });
  }, [tournament]);

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleAddTeam = async () => {
    if (!newTeamName.trim()) {
      Alert.alert('Error', 'Please enter a team name');
      return;
    }
    const team: Team = {
      id: String(uuid.v4()),
      name: newTeamName.trim(),
      color: newTeamColor,
      tournamentId,
      wins: 0, losses: 0, points: 0,
      players: [],
    };
    const updated = { ...tournament, teams: [...tournament.teams, team] };
    try {
      dispatch(updateTournament(updated));
      await saveTournament(updated);
      setNewTeamName('');
      setNewTeamColor(COLORS[0]);
      setAddTeamModal(false);
    } catch {
      Alert.alert('Error', 'Failed to add team');
    }
  };

  const handleDeleteTeam = (teamId: string) => {
    Alert.alert('Delete Team', 'This will also remove all matches for this team.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          const updated = {
            ...tournament,
            teams: tournament.teams.filter((t) => t.id !== teamId),
            matches: tournament.matches.filter(
              (m) => m.team1Id !== teamId && m.team2Id !== teamId
            ),
          };
          try {
            dispatch(updateTournament(updated));
            await saveTournament(updated);
            if (selectedTeamId === teamId) setSelectedTeamId(null);
          } catch {
            Alert.alert('Error', 'Failed to delete team');
          }
        },
      },
    ]);
  };

  const handleAddPlayer = async () => {
    if (!newPlayerName.trim() || !selectedTeamId) return;
    const player: Player = {
      id: String(uuid.v4()),
      name: newPlayerName.trim(),
      teamId: selectedTeamId,
      points: 0, matches: 0,
    };
    const updated = {
      ...tournament,
      teams: tournament.teams.map((t) =>
        t.id === selectedTeamId ? { ...t, players: [...t.players, player] } : t
      ),
    };
    try {
      dispatch(updateTournament(updated));
      await saveTournament(updated);
      setNewPlayerName('');
      setAddPlayerModal(false);
    } catch {
      Alert.alert('Error', 'Failed to add player');
    }
  };

  const handleDeletePlayer = (playerId: string) => {
    if (!selectedTeamId) return;
    Alert.alert('Delete Player', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          const updated = {
            ...tournament,
            teams: tournament.teams.map((t) =>
              t.id === selectedTeamId
                ? { ...t, players: t.players.filter((p) => p.id !== playerId) }
                : t
            ),
          };
          try {
            dispatch(updateTournament(updated));
            await saveTournament(updated);
          } catch {
            Alert.alert('Error', 'Failed to delete player');
          }
        },
      },
    ]);
  };

  const handleCreateMatch = async () => {
    if (!matchTeam1Id || !matchTeam2Id) {
      Alert.alert('Error', 'Please select both teams');
      return;
    }
    if (matchTeam1Id === matchTeam2Id) {
      Alert.alert('Error', 'A team cannot play against itself');
      return;
    }
    const sets: Set[] = Array.from({ length: tournament.setsPerMatch }).map(() => ({
      id: String(uuid.v4()),
      team1Points: 0, team2Points: 0, completed: false,
    }));
    const match: Match = {
      id: String(uuid.v4()),
      tournamentId,
      team1Id: matchTeam1Id,
      team2Id: matchTeam2Id,
      team1Score: 0, team2Score: 0,
      status: 'scheduled',
      sets,
      createdAt: new Date().toISOString(),
    };
    const updated = { ...tournament, matches: [...tournament.matches, match] };
    try {
      dispatch(updateTournament(updated));
      await saveTournament(updated);
      setMatchTeam1Id('');
      setMatchTeam2Id('');
      setTeam1Picker(false);
      setTeam2Picker(false);
      setAddMatchModal(false);
    } catch {
      Alert.alert('Error', 'Failed to create match');
    }
  };

  const handleDeleteMatch = (matchId: string) => {
    Alert.alert('Delete Match', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          const updated = {
            ...tournament,
            matches: tournament.matches.filter((m) => m.id !== matchId),
          };
          try {
            dispatch(updateTournament(updated));
            await saveTournament(updated);
          } catch {
            Alert.alert('Error', 'Failed to delete match');
          }
        },
      },
    ]);
  };

  // ── Tab switch ────────────────────────────────────────────────────────────
  const handleTabPress = (tab: Tab) => {
    setActiveTab(tab);
    if (tab !== 'teams') setSelectedTeamId(null);
  };

  // ── Player detail derived data ────────────────────────────────────────────
  const playerDetailTeam = playerDetail
    ? tournament.teams.find((t) => t.id === playerDetail.teamId)
    : null;
  const playerDetailMatchCount = playerDetailTeam
    ? tournament.matches.filter(
        (m) =>
          (m.team1Id === playerDetailTeam.id || m.team2Id === playerDetailTeam.id) &&
          m.status === 'completed'
      ).length
    : 0;

  // ── Derived for match modal ───────────────────────────────────────────────
  const matchT1 = tournament.teams.find((t) => t.id === matchTeam1Id);
  const matchT2 = tournament.teams.find((t) => t.id === matchTeam2Id);

  // ── Team match count helper ───────────────────────────────────────────────
  const teamMatchesPlayed = (teamId: string) =>
    tournament.matches.filter(
      (m) => (m.team1Id === teamId || m.team2Id === teamId) && m.status === 'completed'
    ).length;

  // =========================================================================
  // RENDER
  // =========================================================================
  return (
    <View style={styles.container}>

      {/* Tournament header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{tournament.name}</Text>
        <Text style={styles.headerInfo}>
          {tournament.sport.charAt(0).toUpperCase() + tournament.sport.slice(1)}
          {'  ·  '}
          {tournament.format === 'round-robin' ? 'Round Robin' : 'Knockout'}
          {'  ·  '}
          Best of {tournament.setsPerMatch}
        </Text>
      </View>

      {/* Stats bar */}
      <View style={styles.statsBar}>
        <View style={styles.statItem}>
          <Text style={styles.statVal}>{tournament.teams.length}</Text>
          <Text style={styles.statLbl}>Teams</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statVal}>
            {tournament.matches.filter((m) => m.status === 'completed').length}
            /{tournament.matches.length}
          </Text>
          <Text style={styles.statLbl}>Matches</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statVal}>{tournament.pointsPerSet}</Text>
          <Text style={styles.statLbl}>Pts/Set</Text>
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {(['teams', 'matches', 'standings'] as Tab[]).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => handleTabPress(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ── TEAMS TAB ──────────────────────────────────────────────────────── */}
      {activeTab === 'teams' && (
        <View style={styles.tabContent}>
          {selectedTeamId && selectedTeam ? (
            // Team detail — players list
            <>
              <TouchableOpacity style={styles.backRow} onPress={() => setSelectedTeamId(null)}>
                <Text style={styles.backText}>‹  Teams</Text>
              </TouchableOpacity>

              <View style={[styles.teamBanner, { backgroundColor: selectedTeam.color }]}>
                <Text style={styles.teamBannerName}>{selectedTeam.name}</Text>
                <Text style={styles.teamBannerSub}>
                  {selectedTeam.players.length} player{selectedTeam.players.length !== 1 ? 's' : ''}
                  {'  ·  '}
                  {teamMatchesPlayed(selectedTeam.id)} match{teamMatchesPlayed(selectedTeam.id) !== 1 ? 'es' : ''} played
                </Text>
              </View>

              {selectedTeam.players.length === 0 ? (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyText}>No players yet</Text>
                  <Text style={styles.emptySub}>Add players to this team</Text>
                </View>
              ) : (
                <FlatList
                  data={selectedTeam.players}
                  keyExtractor={(item) => item.id}
                  contentContainerStyle={styles.listPad}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={styles.playerCard}
                      onPress={() => setPlayerDetail(item)}
                    >
                      <View style={[styles.playerAvatar, { backgroundColor: selectedTeam.color }]}>
                        <Text style={styles.playerAvatarText}>
                          {item.name.charAt(0).toUpperCase()}
                        </Text>
                      </View>
                      <View style={styles.playerInfo}>
                        <Text style={styles.playerName}>{item.name}</Text>
                        <Text style={styles.playerSub}>
                          {teamMatchesPlayed(selectedTeam.id)} match{teamMatchesPlayed(selectedTeam.id) !== 1 ? 'es' : ''} played
                        </Text>
                      </View>
                      <Text style={styles.chevron}>›</Text>
                      <TouchableOpacity
                        style={styles.deleteBtn}
                        onPress={() => handleDeletePlayer(item.id)}
                      >
                        <Text style={styles.deleteBtnText}>✕</Text>
                      </TouchableOpacity>
                    </TouchableOpacity>
                  )}
                />
              )}

              <TouchableOpacity style={styles.addBtn} onPress={() => setAddPlayerModal(true)}>
                <Text style={styles.addBtnText}>+ Add Player</Text>
              </TouchableOpacity>
            </>
          ) : (
            // Teams list
            <>
              {tournament.teams.length === 0 ? (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyText}>No teams yet</Text>
                  <Text style={styles.emptySub}>Add teams to get started</Text>
                </View>
              ) : (
                <FlatList
                  data={tournament.teams}
                  keyExtractor={(item) => item.id}
                  contentContainerStyle={styles.listPad}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={styles.teamCard}
                      onPress={() => setSelectedTeamId(item.id)}
                    >
                      <View style={[styles.teamColorBar, { backgroundColor: item.color }]} />
                      <View style={styles.teamCardBody}>
                        <Text style={styles.teamCardName}>{item.name}</Text>
                        <Text style={styles.teamCardSub}>
                          {item.players.length} player{item.players.length !== 1 ? 's' : ''}
                          {'  ·  '}
                          W {item.wins} / L {item.losses}
                        </Text>
                      </View>
                      <Text style={styles.chevron}>›</Text>
                      <TouchableOpacity
                        style={styles.deleteBtn}
                        onPress={() => handleDeleteTeam(item.id)}
                      >
                        <Text style={styles.deleteBtnText}>✕</Text>
                      </TouchableOpacity>
                    </TouchableOpacity>
                  )}
                />
              )}

              <TouchableOpacity style={styles.addBtn} onPress={() => setAddTeamModal(true)}>
                <Text style={styles.addBtnText}>+ Add Team</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      )}

      {/* ── MATCHES TAB ────────────────────────────────────────────────────── */}
      {activeTab === 'matches' && (
        <View style={styles.tabContent}>
          {tournament.matches.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No matches yet</Text>
              <Text style={styles.emptySub}>Schedule matches between teams</Text>
            </View>
          ) : (
            <FlatList
              data={tournament.matches}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listPad}
              renderItem={({ item }) => {
                const t1 = tournament.teams.find((t) => t.id === item.team1Id);
                const t2 = tournament.teams.find((t) => t.id === item.team2Id);
                return (
                  <View style={styles.matchCard}>
                    <View style={styles.matchTeamsRow}>
                      <View style={[styles.matchTeamBadge, { backgroundColor: t1?.color }]}>
                        <Text style={styles.matchTeamText} numberOfLines={1}>
                          {t1?.name ?? 'Team 1'}
                        </Text>
                      </View>
                      {item.status === 'completed' ? (
                        <Text style={styles.matchScore}>
                          {item.team1Score} – {item.team2Score}
                        </Text>
                      ) : (
                        <Text style={styles.matchVs}>vs</Text>
                      )}
                      <View style={[styles.matchTeamBadge, { backgroundColor: t2?.color }]}>
                        <Text style={styles.matchTeamText} numberOfLines={1}>
                          {t2?.name ?? 'Team 2'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.matchFooter}>
                      <View style={[styles.statusPill, matchStatusStyle(item.status)]}>
                        <Text style={[styles.statusPillText, matchStatusTextStyle(item.status)]}>
                          {item.status === 'scheduled'
                            ? 'Scheduled'
                            : item.status === 'in-progress'
                            ? 'In Progress'
                            : 'Completed'}
                        </Text>
                      </View>
                      <View style={styles.matchActions}>
                        {item.status !== 'completed' && (
                          <TouchableOpacity
                            style={[styles.matchBtn, styles.matchBtnStart]}
                            onPress={() =>
                              navigation.navigate('LiveScoring', { matchId: item.id, tournamentId })
                            }
                          >
                            <Text style={styles.matchBtnStartText}>
                              {item.status === 'scheduled' ? 'Start' : 'Resume'}
                            </Text>
                          </TouchableOpacity>
                        )}
                        {item.status === 'completed' && (
                          <TouchableOpacity
                            style={[styles.matchBtn, styles.matchBtnView]}
                            onPress={() =>
                              navigation.navigate('LiveScoring', { matchId: item.id, tournamentId })
                            }
                          >
                            <Text style={styles.matchBtnViewText}>View</Text>
                          </TouchableOpacity>
                        )}
                        <TouchableOpacity
                          style={styles.deleteBtn}
                          onPress={() => handleDeleteMatch(item.id)}
                        >
                          <Text style={styles.deleteBtnText}>✕</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                );
              }}
            />
          )}

          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => setAddMatchModal(true)}
          >
            <Text style={styles.addBtnText}>+ Schedule Match</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ── STANDINGS TAB ──────────────────────────────────────────────────── */}
      {activeTab === 'standings' && (
        <View style={styles.tabContent}>
          {standings.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No completed matches</Text>
              <Text style={styles.emptySub}>Standings appear once matches are completed</Text>
            </View>
          ) : (
            <FlatList
              data={standings}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listPad}
              ListHeaderComponent={
                <>
                  <Text style={styles.standingsMeta}>
                    {tournament.matches.filter((m) => m.status === 'completed').length} / {tournament.matches.length} matches completed
                  </Text>
                  <View style={styles.standingColRow}>
                    <Text style={[styles.standingCol, { flex: 1 }]}>Team</Text>
                    <Text style={[styles.standingCol, styles.standingColNum]}>W</Text>
                    <Text style={[styles.standingCol, styles.standingColNum]}>L</Text>
                    <Text style={[styles.standingCol, styles.standingColNum]}>PD</Text>
                    <Text style={[styles.standingCol, styles.standingColPts]}>Pts</Text>
                  </View>
                </>
              }
              renderItem={({ item, index }) => (
                <View style={[
                  styles.standingRow,
                  index === 0 && styles.standingGold,
                  index === 1 && styles.standingSilver,
                  index === 2 && styles.standingBronze,
                ]}>
                  <Text style={styles.standingRank}>#{index + 1}</Text>
                  <View style={[styles.standingDot, { backgroundColor: item.color }]} />
                  <Text style={[styles.standingName, { flex: 1 }]} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={[styles.standingNum, { width: 28 }]}>{item.wins}</Text>
                  <Text style={[styles.standingNum, { width: 28 }]}>{item.losses}</Text>
                  <Text style={[
                    styles.standingNum,
                    { width: 36 },
                    item.pointDiff > 0 && styles.pdPos,
                    item.pointDiff < 0 && styles.pdNeg,
                  ]}>
                    {item.pointDiff > 0 ? '+' : ''}{item.pointDiff}
                  </Text>
                  <Text style={[styles.standingPts, { width: 40 }]}>{item.totalPts}</Text>
                </View>
              )}
            />
          )}
        </View>
      )}

      {/* ── ADD TEAM MODAL ─────────────────────────────────────────────────── */}
      <Modal visible={addTeamModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Add Team</Text>

            <Text style={styles.modalLabel}>Team name</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Enter team name"
              value={newTeamName}
              onChangeText={setNewTeamName}
              placeholderTextColor="#bbb"
            />

            <Text style={styles.modalLabel}>Color</Text>
            <View style={styles.colorGrid}>
              {COLORS.map((c) => (
                <TouchableOpacity
                  key={c}
                  style={[styles.colorSwatch, { backgroundColor: c }, newTeamColor === c && styles.colorSwatchSelected]}
                  onPress={() => setNewTeamColor(c)}
                >
                  {newTeamColor === c && <Text style={styles.colorCheck}>✓</Text>}
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => { setAddTeamModal(false); setNewTeamName(''); setNewTeamColor(COLORS[0]); }}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalConfirmBtn} onPress={handleAddTeam}>
                <Text style={styles.modalConfirmText}>Add Team</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── ADD PLAYER MODAL ───────────────────────────────────────────────── */}
      <Modal visible={addPlayerModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Add Player</Text>

            <Text style={styles.modalLabel}>Player name</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Enter player name"
              value={newPlayerName}
              onChangeText={setNewPlayerName}
              placeholderTextColor="#bbb"
              autoFocus
            />

            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => { setAddPlayerModal(false); setNewPlayerName(''); }}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalConfirmBtn} onPress={handleAddPlayer}>
                <Text style={styles.modalConfirmText}>Add Player</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── SCHEDULE MATCH MODAL ───────────────────────────────────────────── */}
      <Modal visible={addMatchModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.modalTitle}>Schedule Match</Text>

              <Text style={styles.modalLabel}>Team 1</Text>
              <TouchableOpacity
                style={styles.picker}
                onPress={() => { setTeam1Picker((v) => !v); setTeam2Picker(false); }}
              >
                <Text style={styles.pickerText}>{matchT1?.name ?? 'Select Team 1'}</Text>
                <Text style={styles.pickerArrow}>▾</Text>
              </TouchableOpacity>
              {team1Picker && (
                <View style={styles.pickerDropdown}>
                  {tournament.teams.map((t) => (
                    <TouchableOpacity
                      key={t.id}
                      style={styles.pickerOption}
                      onPress={() => { setMatchTeam1Id(t.id); setTeam1Picker(false); }}
                    >
                      <View style={[styles.pickerDot, { backgroundColor: t.color }]} />
                      <Text style={styles.pickerOptionText}>{t.name}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              <Text style={styles.modalLabel}>Team 2</Text>
              <TouchableOpacity
                style={styles.picker}
                onPress={() => { setTeam2Picker((v) => !v); setTeam1Picker(false); }}
              >
                <Text style={styles.pickerText}>{matchT2?.name ?? 'Select Team 2'}</Text>
                <Text style={styles.pickerArrow}>▾</Text>
              </TouchableOpacity>
              {team2Picker && (
                <View style={styles.pickerDropdown}>
                  {tournament.teams.map((t) => (
                    <TouchableOpacity
                      key={t.id}
                      style={styles.pickerOption}
                      onPress={() => { setMatchTeam2Id(t.id); setTeam2Picker(false); }}
                    >
                      <View style={[styles.pickerDot, { backgroundColor: t.color }]} />
                      <Text style={styles.pickerOptionText}>{t.name}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </ScrollView>

            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => {
                  setAddMatchModal(false);
                  setMatchTeam1Id(''); setMatchTeam2Id('');
                  setTeam1Picker(false); setTeam2Picker(false);
                }}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalConfirmBtn} onPress={handleCreateMatch}>
                <Text style={styles.modalConfirmText}>Schedule</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── PLAYER DETAIL MODAL ────────────────────────────────────────────── */}
      <Modal visible={playerDetail !== null} transparent animationType="fade">
        <View style={styles.centeredOverlay}>
          <View style={styles.playerDetailCard}>
            {playerDetail && playerDetailTeam && (
              <>
                <View style={[styles.playerDetailAvatar, { backgroundColor: playerDetailTeam.color }]}>
                  <Text style={styles.playerDetailAvatarText}>
                    {playerDetail.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.playerDetailName}>{playerDetail.name}</Text>

                <View style={styles.playerDetailTeamRow}>
                  <View style={[styles.playerDetailDot, { backgroundColor: playerDetailTeam.color }]} />
                  <Text style={styles.playerDetailTeamName}>{playerDetailTeam.name}</Text>
                </View>

                <View style={styles.playerDetailStats}>
                  <View style={styles.playerDetailStat}>
                    <Text style={styles.playerDetailStatVal}>{playerDetailMatchCount}</Text>
                    <Text style={styles.playerDetailStatLbl}>Matches Played</Text>
                  </View>
                  <View style={styles.playerDetailStatDivider} />
                  <View style={styles.playerDetailStat}>
                    <Text style={styles.playerDetailStatVal}>{playerDetail.points}</Text>
                    <Text style={styles.playerDetailStatLbl}>Points</Text>
                  </View>
                </View>
              </>
            )}
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={() => setPlayerDetail(null)}
            >
              <Text style={styles.closeBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ── Status helpers ──────────────────────────────────────────────────────────
const matchStatusStyle = (status: string) => {
  if (status === 'completed') return styles.pillCompleted;
  if (status === 'in-progress') return styles.pillInProgress;
  return styles.pillScheduled;
};
const matchStatusTextStyle = (status: string) => {
  if (status === 'completed') return styles.pillCompletedText;
  if (status === 'in-progress') return styles.pillInProgressText;
  return styles.pillScheduledText;
};

// ── Styles ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  errorText: { fontSize: 16, color: '#666', margin: 20 },

  // Header
  header: {
    backgroundColor: '#2d5016',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
  },
  headerTitle: { fontSize: 22, fontWeight: 'bold', color: '#fff' },
  headerInfo: { fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 4 },

  // Stats bar
  statsBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  statItem: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  statDivider: { width: 1, backgroundColor: '#eee', marginVertical: 8 },
  statVal: { fontSize: 20, fontWeight: 'bold', color: '#2d5016' },
  statLbl: { fontSize: 11, color: '#888', marginTop: 2 },

  // Tabs
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  tab: { flex: 1, paddingVertical: 13, alignItems: 'center' },
  tabActive: { borderBottomWidth: 3, borderBottomColor: '#2d5016' },
  tabText: { fontSize: 13, color: '#888', fontWeight: '500' },
  tabTextActive: { color: '#2d5016', fontWeight: '700' },

  // Tab content wrapper
  tabContent: { flex: 1 },

  // Shared list / empty
  listPad: { padding: 14, paddingBottom: 90 },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  emptyText: { fontSize: 17, fontWeight: '600', color: '#888' },
  emptySub: { fontSize: 13, color: '#bbb', marginTop: 6, textAlign: 'center' },

  // Shared bottom button
  addBtn: {
    position: 'absolute',
    bottom: 20,
    left: 14,
    right: 14,
    backgroundColor: '#2d5016',
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
  addBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },

  // Shared delete button
  deleteBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#ff4444',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  deleteBtnText: { color: '#fff', fontSize: 13, fontWeight: 'bold' },

  // Chevron
  chevron: { fontSize: 20, color: '#ccc', marginRight: 4 },

  // Teams list
  teamCard: {
    backgroundColor: '#fff',
    borderRadius: 10,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  teamColorBar: { width: 6, alignSelf: 'stretch' },
  teamCardBody: { flex: 1, paddingVertical: 14, paddingHorizontal: 14 },
  teamCardName: { fontSize: 15, fontWeight: '600', color: '#222' },
  teamCardSub: { fontSize: 12, color: '#888', marginTop: 3 },

  // Team detail
  backRow: { paddingHorizontal: 16, paddingVertical: 12 },
  backText: { fontSize: 14, color: '#2d5016', fontWeight: '600' },
  teamBanner: {
    marginHorizontal: 14,
    marginBottom: 14,
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  teamBannerName: { fontSize: 20, fontWeight: 'bold', color: '#fff' },
  teamBannerSub: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 4 },

  // Player card
  playerCard: {
    backgroundColor: '#fff',
    borderRadius: 10,
    marginBottom: 10,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  playerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  playerAvatarText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  playerInfo: { flex: 1 },
  playerName: { fontSize: 15, fontWeight: '600', color: '#222' },
  playerSub: { fontSize: 12, color: '#888', marginTop: 2 },

  // Match card
  matchCard: {
    backgroundColor: '#fff',
    borderRadius: 10,
    marginBottom: 10,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  matchTeamsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  matchTeamBadge: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 8,
    alignItems: 'center',
  },
  matchTeamText: { color: '#fff', fontWeight: '600', fontSize: 13 },
  matchVs: { fontSize: 12, fontWeight: '700', color: '#bbb', marginHorizontal: 10 },
  matchScore: { fontSize: 16, fontWeight: '800', color: '#333', marginHorizontal: 10 },
  matchFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  matchActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  matchBtn: { paddingHorizontal: 16, paddingVertical: 7, borderRadius: 6 },
  matchBtnStart: { backgroundColor: '#2d5016' },
  matchBtnStartText: { color: '#fff', fontWeight: '600', fontSize: 13 },
  matchBtnView: { backgroundColor: '#4caf50' },
  matchBtnViewText: { color: '#fff', fontWeight: '600', fontSize: 13 },

  // Status pills
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusPillText: { fontSize: 11, fontWeight: '600' },
  pillScheduled: { backgroundColor: '#e3f2fd' },
  pillScheduledText: { color: '#1976d2' },
  pillInProgress: { backgroundColor: '#fff3e0' },
  pillInProgressText: { color: '#f57c00' },
  pillCompleted: { backgroundColor: '#e8f5e9' },
  pillCompletedText: { color: '#388e3c' },

  // Standings
  standingsMeta: { fontSize: 12, color: '#aaa', marginBottom: 10, textAlign: 'center' },
  standingColRow: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    marginBottom: 6,
    alignItems: 'center',
  },
  standingCol: { fontSize: 11, fontWeight: '700', color: '#888', textTransform: 'uppercase' },
  standingColNum: { width: 28, textAlign: 'center' },
  standingColPts: { width: 40, textAlign: 'right' },
  standingRow: {
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 10,
    marginBottom: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#ddd',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 2,
    elevation: 1,
  },
  standingGold: { borderLeftColor: '#FFD700', backgroundColor: '#fffef5' },
  standingSilver: { borderLeftColor: '#C0C0C0' },
  standingBronze: { borderLeftColor: '#CD7F32' },
  standingRank: { width: 32, fontSize: 13, fontWeight: '700', color: '#555' },
  standingDot: { width: 28, height: 28, borderRadius: 6, marginRight: 10 },
  standingName: { fontSize: 14, fontWeight: '600', color: '#222' },
  standingNum: { textAlign: 'center', fontSize: 13, fontWeight: '600', color: '#555' },
  standingPts: { textAlign: 'right', fontSize: 16, fontWeight: '800', color: '#2d5016' },
  pdPos: { color: '#4caf50' },
  pdNeg: { color: '#f44336' },

  // Modals
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  centeredOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBox: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingTop: 24,
    maxHeight: '85%',
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#222', marginBottom: 20 },
  modalLabel: { fontSize: 13, fontWeight: '600', color: '#555', marginBottom: 8, marginTop: 14 },
  modalInput: {
    backgroundColor: '#f7f7f7',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    color: '#222',
  },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 24 },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ddd',
    alignItems: 'center',
  },
  modalCancelText: { fontSize: 14, fontWeight: '600', color: '#777' },
  modalConfirmBtn: {
    flex: 1,
    paddingVertical: 13,
    backgroundColor: '#2d5016',
    borderRadius: 10,
    alignItems: 'center',
  },
  modalConfirmText: { fontSize: 14, fontWeight: '600', color: '#fff' },

  // Color picker
  colorGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 6 },
  colorSwatch: { width: 44, height: 44, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  colorSwatchSelected: { borderWidth: 3, borderColor: '#333' },
  colorCheck: { fontSize: 18, fontWeight: 'bold', color: '#fff' },

  // Match team picker
  picker: {
    backgroundColor: '#f7f7f7',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pickerText: { fontSize: 14, color: '#333' },
  pickerArrow: { fontSize: 12, color: '#aaa' },
  pickerDropdown: {
    backgroundColor: '#fafafa',
    borderRadius: 8,
    marginTop: 4,
    borderWidth: 1,
    borderColor: '#eee',
  },
  pickerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  pickerDot: { width: 20, height: 20, borderRadius: 4, marginRight: 10 },
  pickerOptionText: { fontSize: 14, color: '#333' },

  // Player detail modal (centered)
  playerDetailCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 28,
    alignItems: 'center',
    width: '80%',
  },
  playerDetailAvatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  playerDetailAvatarText: { color: '#fff', fontSize: 28, fontWeight: 'bold' },
  playerDetailName: { fontSize: 20, fontWeight: '700', color: '#222', marginBottom: 8 },
  playerDetailTeamRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  playerDetailDot: { width: 14, height: 14, borderRadius: 4, marginRight: 8 },
  playerDetailTeamName: { fontSize: 14, color: '#555', fontWeight: '500' },
  playerDetailStats: {
    flexDirection: 'row',
    backgroundColor: '#f7f7f7',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    width: '100%',
  },
  playerDetailStat: { flex: 1, alignItems: 'center' },
  playerDetailStatVal: { fontSize: 24, fontWeight: '800', color: '#2d5016' },
  playerDetailStatLbl: { fontSize: 11, color: '#888', marginTop: 4, textAlign: 'center' },
  playerDetailStatDivider: { width: 1, backgroundColor: '#e0e0e0', marginHorizontal: 8 },
  closeBtn: {
    paddingHorizontal: 36,
    paddingVertical: 12,
    backgroundColor: '#2d5016',
    borderRadius: 10,
  },
  closeBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },
});
