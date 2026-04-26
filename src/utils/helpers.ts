// Utility functions for ServeClub

/**
 * Calculate record from match results
 */
export const calculateRecord = (wins: number, losses: number) => {
  return `${wins}-${losses}`;
};

/**
 * Calculate win percentage
 */
export const calculateWinPercentage = (wins: number, losses: number): string => {
  const total = wins + losses;
  if (total === 0) return '0%';
  const percentage = (wins / total) * 100;
  return `${percentage.toFixed(1)}%`;
};

/**
 * Format date for display
 */
export const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

/**
 * Format time for display
 */
export const formatTime = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

/**
 * Determine match winner
 */
export const getMatchWinner = (
  team1Score: number,
  team2Score: number,
  setsPerMatch: number
) => {
  const setsNeeded = Math.ceil(setsPerMatch / 2);
  if (team1Score === setsNeeded) return 'team1';
  if (team2Score === setsNeeded) return 'team2';
  return null;
};

/**
 * Calculate points for standings
 */
export const calculateStandingsPoints = (
  wins: number,
  pointsPerWin: number = 3
): number => {
  return wins * pointsPerWin;
};

/**
 * Sort array and maintain original order for ties
 */
export const stableSort = <T>(
  arr: T[],
  compareFn: (a: T, b: T) => number
): T[] => {
  return arr
    .map((item, index) => [item, index] as [T, number])
    .sort((a, b) => {
      const comparison = compareFn(a[0], b[0]);
      return comparison === 0 ? a[1] - b[1] : comparison;
    })
    .map((item) => item[0]);
};

/**
 * Check if tournament is complete
 */
export const isTournamentComplete = (
  totalMatches: number,
  completedMatches: number
): boolean => {
  return totalMatches > 0 && totalMatches === completedMatches;
};

/**
 * Generate random ID (lightweight alternative to uuid)
 */
export const generateId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * Validate tournament name
 */
export const isValidTournamentName = (name: string): boolean => {
  return name.trim().length > 0 && name.trim().length <= 100;
};

/**
 * Validate team name
 */
export const isValidTeamName = (name: string): boolean => {
  return name.trim().length > 0 && name.trim().length <= 50;
};

/**
 * Validate score input
 */
export const isValidScore = (score: number, maxScore: number): boolean => {
  return score >= 0 && score <= maxScore;
};

/**
 * Get point difference string for display
 */
export const getPointDifferenceDisplay = (difference: number): string => {
  if (difference > 0) return `+${difference}`;
  return difference.toString();
};

/**
 * Pluralize word based on count
 */
export const pluralize = (word: string, count: number): string => {
  return count === 1 ? word : `${word}s`;
};

/**
 * Format sport name for display
 */
export const formatSportName = (sport: string): string => {
  return sport.charAt(0).toUpperCase() + sport.slice(1);
};

/**
 * Format match status for display
 */
export const formatMatchStatus = (status: string): string => {
  const statusMap: Record<string, string> = {
    scheduled: 'Scheduled',
    'in-progress': 'In Progress',
    completed: 'Completed',
  };
  return statusMap[status] || status;
};

/**
 * Calculate sets required to win match
 */
export const calculateSetsRequired = (setsPerMatch: number): number => {
  return Math.ceil(setsPerMatch / 2);
};

/**
 * Get tournament progress percentage
 */
export const getTournamentProgress = (
  completedMatches: number,
  totalMatches: number
): number => {
  if (totalMatches === 0) return 0;
  return (completedMatches / totalMatches) * 100;
};

/**
 * Check if team has played
 */
export const hasTeamPlayed = (teamId: string, matches: any[]): boolean => {
  return matches.some(
    (m) =>
      m.status === 'completed' &&
      (m.team1Id === teamId || m.team2Id === teamId)
  );
};

/**
 * Debounce function
 */
export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: NodeJS.Timeout;
  return function executedFunction(...args: Parameters<T>) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

/**
 * Get color contrast (black or white text)
 */
export const getContrastColor = (hexColor: string): string => {
  // Convert hex to RGB
  const hex = hexColor.replace('#', '');
  const r = parseInt(hex.substr(0, 2), 16);
  const g = parseInt(hex.substr(2, 2), 16);
  const b = parseInt(hex.substr(4, 2), 16);

  // Calculate brightness
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  return brightness > 128 ? '#000000' : '#FFFFFF';
};
