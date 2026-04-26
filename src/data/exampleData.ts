// Example tournament data for testing
// Copy and modify these to test the app quickly

export const exampleTournament = {
  name: "Summer Throwball Championship 2025",
  sport: "throwball",
  format: "round-robin",
  setsPerMatch: 3,
  pointsPerSet: 21,
  teams: [
    { name: "Dragons", color: "#FF6B6B" },
    { name: "Tigers", color: "#4ECDC4" },
    { name: "Eagles", color: "#45B7D1" },
    { name: "Phoenix", color: "#FFA07A" },
  ],
};

// Example match results (for testing standings)
export const exampleMatches = [
  {
    teams: ["Dragons", "Tigers"],
    team1Score: 2, // Dragons won 2-0
    team2Score: 0,
  },
  {
    teams: ["Eagles", "Phoenix"],
    team1Score: 1, // Eagles won 2-1
    team2Score: 1,
  },
  {
    teams: ["Dragons", "Eagles"],
    team1Score: 1, // Draw scenario for testing
    team2Score: 1,
  },
];

// Usage instructions:
// 1. Copy this file content
// 2. Create tournament in app
// 3. Add teams with matching names and colors
// 4. Schedule matches between teams
// 5. Add sample scores to test standings calculation
