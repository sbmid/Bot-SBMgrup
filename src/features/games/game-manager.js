const fs = require('fs');
const path = require('path');

const SCORE_FILE = path.join(__dirname, '..', '..', '..', 'data', 'game-scores.json');

// Ensure data directory exists
const dataDir = path.dirname(SCORE_FILE);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Load scores
function loadScores() {
  try {
    if (fs.existsSync(SCORE_FILE)) {
      const data = fs.readFileSync(SCORE_FILE, 'utf8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Error loading scores:', error);
  }
  return {};
}

// Save scores
function saveScores(scores) {
  try {
    fs.writeFileSync(SCORE_FILE, JSON.stringify(scores, null, 2));
  } catch (error) {
    console.error('Error saving scores:', error);
  }
}

// Add score to user
function addScore(userKey, points) {
  const scores = loadScores();
  
  if (!scores[userKey]) {
    scores[userKey] = {
      total: 0,
      correct: 0,
      wrong: 0
    };
  }
  
  scores[userKey].total += points;
  if (points > 0) {
    scores[userKey].correct += 1;
  } else {
    scores[userKey].wrong += 1;
  }
  
  saveScores(scores);
  return scores[userKey];
}

// Get user score
function getUserScore(userKey) {
  const scores = loadScores();
  return scores[userKey] || { total: 0, correct: 0, wrong: 0 };
}

// Get leaderboard (top 10)
function getLeaderboard() {
  const scores = loadScores();
  
  const sorted = Object.entries(scores)
    .map(([key, data]) => ({ userKey: key, ...data }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 10);
  
  return sorted;
}

// Reset user score
function resetUserScore(userKey) {
  const scores = loadScores();
  delete scores[userKey];
  saveScores(scores);
}

module.exports = {
  addScore,
  getUserScore,
  getLeaderboard,
  resetUserScore
};
