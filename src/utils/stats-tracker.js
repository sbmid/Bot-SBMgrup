/**
 * Stats Tracker
 * Track bot activity and command usage
 */

import fs from 'fs';
import path from 'path';

const STATS_FILE = path.join(process.cwd(), 'data', 'bot-stats.json');

let statsCache = null;
let startTime = Date.now();

/**
 * Load stats from file
 */
function loadStats() {
  try {
    if (!fs.existsSync(STATS_FILE)) {
      return {
        startTime: Date.now(),
        totalMessages: 0,
        totalCommands: 0,
        commandUsage: {},
        dailyActivity: {},
        lastUpdated: Date.now()
      };
    }
    
    const data = fs.readFileSync(STATS_FILE, 'utf-8');
    const stats = JSON.parse(data);
    
    // Update startTime if bot restarted
    if (!stats.startTime || stats.startTime === 0) {
      stats.startTime = Date.now();
    }
    
    return stats;
  } catch (error) {
    console.error('[stats-tracker] Load error:', error.message);
    return {
      startTime: Date.now(),
      totalMessages: 0,
      totalCommands: 0,
      commandUsage: {},
      dailyActivity: {},
      lastUpdated: Date.now()
    };
  }
}

/**
 * Save stats to file
 */
function saveStats(stats) {
  try {
    const dataDir = path.dirname(STATS_FILE);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    
    stats.lastUpdated = Date.now();
    fs.writeFileSync(STATS_FILE, JSON.stringify(stats, null, 2), 'utf-8');
    statsCache = stats;
  } catch (error) {
    console.error('[stats-tracker] Save error:', error.message);
  }
}

/**
 * Get current stats
 */
export function getStats() {
  if (!statsCache) {
    statsCache = loadStats();
    startTime = statsCache.startTime;
  }
  
  return {
    ...statsCache,
    uptime: Date.now() - startTime,
    memory: process.memoryUsage()
  };
}

/**
 * Track message
 */
export function trackMessage() {
  if (!statsCache) {
    statsCache = loadStats();
  }
  
  statsCache.totalMessages++;
  
  // Track daily activity
  const today = new Date().toISOString().split('T')[0];
  if (!statsCache.dailyActivity[today]) {
    statsCache.dailyActivity[today] = {
      messages: 0,
      commands: 0
    };
  }
  statsCache.dailyActivity[today].messages++;
  
  // Save every 10 messages to avoid excessive writes
  if (statsCache.totalMessages % 10 === 0) {
    saveStats(statsCache);
  }
}

/**
 * Track command usage
 */
export function trackCommand(commandName) {
  if (!statsCache) {
    statsCache = loadStats();
  }
  
  statsCache.totalCommands++;
  
  // Track command usage
  if (!statsCache.commandUsage[commandName]) {
    statsCache.commandUsage[commandName] = 0;
  }
  statsCache.commandUsage[commandName]++;
  
  // Track daily activity
  const today = new Date().toISOString().split('T')[0];
  if (!statsCache.dailyActivity[today]) {
    statsCache.dailyActivity[today] = {
      messages: 0,
      commands: 0
    };
  }
  statsCache.dailyActivity[today].commands++;
  
  // Save every 5 commands
  if (statsCache.totalCommands % 5 === 0) {
    saveStats(statsCache);
  }
}

/**
 * Reset stats
 */
export function resetStats() {
  statsCache = {
    startTime: Date.now(),
    totalMessages: 0,
    totalCommands: 0,
    commandUsage: {},
    dailyActivity: {},
    lastUpdated: Date.now()
  };
  
  saveStats(statsCache);
  startTime = statsCache.startTime;
}

/**
 * Get activity chart data (last 7 days)
 */
export function getActivityChartData() {
  if (!statsCache) {
    statsCache = loadStats();
  }
  
  const labels = [];
  const messagesData = [];
  const commandsData = [];
  
  // Get last 7 days
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    
    labels.push(date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }));
    
    const dayData = statsCache.dailyActivity[dateStr] || { messages: 0, commands: 0 };
    messagesData.push(dayData.messages);
    commandsData.push(dayData.commands);
  }
  
  return {
    labels,
    datasets: [
      {
        label: 'Messages',
        data: messagesData,
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        tension: 0.4
      },
      {
        label: 'Commands',
        data: commandsData,
        borderColor: 'rgb(16, 185, 129)',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        tension: 0.4
      }
    ]
  };
}

/**
 * Initialize stats tracker
 */
export function initStatsTracker() {
  statsCache = loadStats();
  startTime = statsCache.startTime;
  
  // Save stats every 5 minutes
  setInterval(() => {
    if (statsCache) {
      saveStats(statsCache);
    }
  }, 5 * 60 * 1000);
  
  console.log('[stats-tracker] Initialized');
}
