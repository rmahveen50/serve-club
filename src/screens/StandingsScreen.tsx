import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
} from 'react-native';
import { useSelector } from 'react-redux';
import { RootState } from '../store';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

type StandingsScreenProps = NativeStackScreenProps<any, 'Standings'>;

export default function StandingsScreen({ route }: StandingsScreenProps) {
  const { tournamentId } = route.params;

  const tournament = useSelector((state: RootState) =>
    state.tournaments.items.find((t) => t.id === tournamentId)
  );

  const standings = useMemo(() => {
    if (!tournament) return [];

    return tournament.teams
      .map((team) => {
        const matchesOfTeam = tournament.matches.filter(
          (match) =>
            (match.team1Id === team.id || match.team2Id === team.id) &&
            match.status === 'completed'
        );

        let wins = 0;
        let losses = 0;
        let pointsFor = 0;
        let pointsAgainst = 0;

        matchesOfTeam.forEach((match) => {
          if (match.team1Id === team.id) {
            if (match.team1Score > match.team2Score) {
              wins += 1;
            } else {
              losses += 1;
            }
            pointsFor += match.team1Score;
            pointsAgainst += match.team2Score;
          } else {
            if (match.team2Score > match.team1Score) {
              wins += 1;
            } else {
              losses += 1;
            }
            pointsFor += match.team2Score;
            pointsAgainst += match.team1Score;
          }
        });

        const pointDifference = pointsFor - pointsAgainst;
        const totalPoints = wins * 3;

        return {
          ...team,
          wins,
          losses,
          pointsFor,
          pointsAgainst,
          pointDifference,
          totalPoints,
          matches: matchesOfTeam.length,
        };
      })
      .sort((a, b) => {
        if (b.totalPoints !== a.totalPoints) {
          return b.totalPoints - a.totalPoints;
        }
        if (b.pointDifference !== a.pointDifference) {
          return b.pointDifference - a.pointDifference;
        }
        if (b.pointsFor !== a.pointsFor) {
          return b.pointsFor - a.pointsFor;
        }
        return 0;
      });
  }, [tournament]);

  if (!tournament) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Tournament not found</Text>
      </View>
    );
  }

  const renderTeam = ({ item, index }: any) => (
    <View
      style={[
        styles.standingRow,
        index === 0 && styles.firstPlace,
        index === 1 && styles.secondPlace,
        index === 2 && styles.thirdPlace,
      ]}
    >
      <View style={styles.rankContainer}>
        <Text style={styles.rank}>#{index + 1}</Text>
      </View>

      <View
        style={[styles.teamColorBox, { backgroundColor: item.color }]}
      />

      <View style={styles.teamInfo}>
        <Text style={styles.teamName}>{item.name}</Text>
        <Text style={styles.teamSubtext}>
          {item.matches} match{item.matches !== 1 ? 'es' : ''}
        </Text>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>W</Text>
          <Text style={styles.statValue}>{item.wins}</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>L</Text>
          <Text style={styles.statValue}>{item.losses}</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>PD</Text>
          <Text
            style={[
              styles.statValue,
              item.pointDifference > 0 && styles.positive,
              item.pointDifference < 0 && styles.negative,
            ]}
          >
            {item.pointDifference > 0 ? '+' : ''}{item.pointDifference}
          </Text>
        </View>
      </View>

      <View style={styles.pointsContainer}>
        <Text style={styles.points}>{item.totalPoints}</Text>
        <Text style={styles.pointsLabel}>pts</Text>
      </View>
    </View>
  );

  const renderHeader = () => (
    <View style={styles.header}>
      <Text style={styles.headerTitle}>Standings</Text>
      <View style={styles.headerSubtitle}>
        <Text style={styles.headerSubtitleText}>
          {tournament.matches.filter((m) => m.status === 'completed').length} of{' '}
          {tournament.matches.length} matches played
        </Text>
      </View>
    </View>
  );

  const renderColumnHeaders = () => (
    <View style={styles.columnHeaders}>
      <View style={styles.rankColumn}>
        <Text style={styles.columnHeader}>#</Text>
      </View>
      <View style={styles.teamColumn} />
      <View style={styles.teamNameColumn}>
        <Text style={styles.columnHeader}>Team</Text>
      </View>
      <View style={styles.statsColumns}>
        <Text style={[styles.columnHeader, styles.centered]}>W</Text>
        <Text style={[styles.columnHeader, styles.centered]}>L</Text>
        <Text style={[styles.columnHeader, styles.centered]}>PD</Text>
      </View>
      <View style={styles.pointsColumn}>
        <Text style={styles.columnHeader}>Pts</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {standings.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>No completed matches</Text>
          <Text style={styles.emptyStateSubtext}>
            Standings will appear once matches are completed
          </Text>
        </View>
      ) : (
        <FlatList
          data={standings}
          renderItem={renderTeam}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={
            <>
              {renderHeader()}
              {renderColumnHeaders()}
            </>
          }
          contentContainerStyle={styles.listContent}
          scrollEnabled={standings.length > 8}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  listContent: {
    paddingBottom: 20,
  },
  header: {
    backgroundColor: '#2d5016',
    paddingTop: 20,
    paddingBottom: 16,
    paddingHorizontal: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  headerSubtitle: {
    marginTop: 8,
  },
  headerSubtitleText: {
    fontSize: 13,
    color: '#ddd',
  },
  columnHeaders: {
    backgroundColor: '#fff',
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: '#e0e0e0',
    alignItems: 'center',
  },
  rankColumn: {
    width: 40,
  },
  teamColumn: {
    width: 40,
  },
  teamNameColumn: {
    flex: 1,
  },
  statsColumns: {
    flexDirection: 'row',
    width: 80,
    justifyContent: 'space-around',
  },
  pointsColumn: {
    width: 50,
    alignItems: 'flex-end',
  },
  columnHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: '#666',
    textTransform: 'uppercase',
  },
  centered: {
    textAlign: 'center',
  },
  standingRow: {
    backgroundColor: '#fff',
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginHorizontal: 12,
    marginVertical: 6,
    borderRadius: 8,
    alignItems: 'center',
    borderLeftWidth: 4,
    borderLeftColor: '#e0e0e0',
  },
  firstPlace: {
    borderLeftColor: '#FFD700',
    backgroundColor: '#fffef5',
  },
  secondPlace: {
    borderLeftColor: '#C0C0C0',
  },
  thirdPlace: {
    borderLeftColor: '#CD7F32',
  },
  rankContainer: {
    width: 40,
    alignItems: 'center',
  },
  rank: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
  },
  teamColorBox: {
    width: 32,
    height: 32,
    borderRadius: 6,
    marginRight: 10,
  },
  teamInfo: {
    flex: 1,
  },
  teamName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  teamSubtext: {
    fontSize: 11,
    color: '#999',
    marginTop: 2,
  },
  statsContainer: {
    flexDirection: 'row',
    width: 80,
    justifyContent: 'space-around',
  },
  stat: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 10,
    color: '#999',
    fontWeight: '600',
  },
  statValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#333',
    marginTop: 2,
  },
  positive: {
    color: '#4caf50',
  },
  negative: {
    color: '#f44336',
  },
  pointsContainer: {
    width: 50,
    alignItems: 'flex-end',
  },
  points: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2d5016',
  },
  pointsLabel: {
    fontSize: 10,
    color: '#999',
    marginTop: 2,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
  },
  errorText: {
    fontSize: 16,
    color: '#666',
    marginTop: 20,
    marginHorizontal: 20,
  },
});
