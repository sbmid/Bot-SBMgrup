import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import * as logger from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Bot Coordinator
 * Manages multiple bot instances with shared identity
 * Auto-mutes bots when multiple instances exist in same group
 */

class BotCoordinator {
  constructor() {
    this.dbPath = path.join(process.cwd(), 'data', 'bot-coordination.json');
    this.ensureDatabase();
  }
  
  ensureDatabase() {
    const dataDir = path.join(process.cwd(), 'data');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    
    if (!fs.existsSync(this.dbPath)) {
      this.saveDatabase({
        bots: {},
        groups: {}
      });
    }
  }
  
  loadDatabase() {
    try {
      const data = fs.readFileSync(this.dbPath, 'utf-8');
      return JSON.parse(data);
    } catch (error) {
      logger.error('[BotCoordinator] Load DB error:', error);
      return { bots: {}, groups: {} };
    }
  }
  
  saveDatabase(data) {
    try {
      fs.writeFileSync(this.dbPath, JSON.stringify(data, null, 2));
    } catch (error) {
      logger.error('[BotCoordinator] Save DB error:', error);
    }
  }
  
  /**
   * Register bot instance
   */
  registerBot(phoneNumber, sessionId) {
    const db = this.loadDatabase();
    
    if (!db.bots[phoneNumber]) {
      db.bots[phoneNumber] = {
        sessions: [],
        activeGroups: {}
      };
    }
    
    if (!db.bots[phoneNumber].sessions.includes(sessionId)) {
      db.bots[phoneNumber].sessions.push(sessionId);
    }
    
    this.saveDatabase(db);
    logger.info(`[BotCoordinator] Registered bot: ${phoneNumber} (session: ${sessionId})`);
  }
  
  /**
   * Check if bot should be active in a group
   * SHARED DATABASE: All sessions check same coordination DB
   */
  shouldBotBeActive(phoneNumber, sessionId, groupJid, groupParticipants) {
    const db = this.loadDatabase();
    
    // Get all bots in this group (from participants)
    const botsInGroup = groupParticipants.filter(p => {
      const phone = p.split('@')[0].split(':')[0];
      return db.bots[phone] !== undefined;
    }).map(p => p.split('@')[0].split(':')[0]);
    
    // If only one bot (this bot), it should be active
    if (botsInGroup.length <= 1) {
      this.setGroupActive(phoneNumber, sessionId, groupJid, true);
      return true;
    }
    
    // IMPORTANT: Multiple bots detected
    // Check if there's already a primary bot assigned
    const currentPrimary = db.groups[groupJid]?.primaryBot;
    
    // If this bot is already the primary, keep it active
    if (currentPrimary && currentPrimary.phoneNumber === phoneNumber) {
      return true;
    }
    
    // If no primary set OR primary left group, check who should be primary
    const primaryStillPresent = currentPrimary && botsInGroup.includes(currentPrimary.phoneNumber);
    
    if (!currentPrimary || !primaryStillPresent) {
      // Sort bots by phone number (deterministic) and pick first as primary
      botsInGroup.sort();
      const primaryBot = botsInGroup[0];
      
      if (primaryBot === phoneNumber) {
        // This bot should be primary
        this.setGroupActive(phoneNumber, sessionId, groupJid, true);
        console.log(`[BotCoordinator] ${phoneNumber} is PRIMARY in group ${groupJid.split('@')[0]}`);
        return true;
      } else {
        // Another bot is primary, this should be muted
        this.setGroupActive(phoneNumber, sessionId, groupJid, false);
        console.log(`[BotCoordinator] ${phoneNumber} is MUTED in group ${groupJid.split('@')[0]} (primary: ${primaryBot})`);
        return false;
      }
    }
    
    // Primary already set and present, this bot should be muted
    this.setGroupActive(phoneNumber, sessionId, groupJid, false);
    console.log(`[BotCoordinator] ${phoneNumber} is MUTED in group ${groupJid.split('@')[0]} (primary: ${currentPrimary.phoneNumber})`);
    return false;
  }
  
  /**
   * Set group active status for a bot
   */
  setGroupActive(phoneNumber, sessionId, groupJid, isActive) {
    const db = this.loadDatabase();
    
    if (!db.bots[phoneNumber]) {
      db.bots[phoneNumber] = { sessions: [], activeGroups: {} };
    }
    
    db.bots[phoneNumber].activeGroups[groupJid] = isActive;
    
    if (isActive) {
      db.groups[groupJid] = {
        primaryBot: { phoneNumber, sessionId },
        lastActive: Date.now()
      };
    }
    
    this.saveDatabase(db);
  }
  
  /**
   * Check if bot is muted in a group
   */
  isBotMuted(phoneNumber, groupJid) {
    const db = this.loadDatabase();
    return db.bots[phoneNumber]?.activeGroups[groupJid] === false;
  }
  
  /**
   * Handle bot leaving or being removed from group
   */
  handleBotLeftGroup(phoneNumber, sessionId, groupJid) {
    const db = this.loadDatabase();
    
    if (db.bots[phoneNumber]?.activeGroups) {
      delete db.bots[phoneNumber].activeGroups[groupJid];
    }
    
    // If this was the primary bot, clear primary status
    if (db.groups[groupJid]?.primaryBot?.phoneNumber === phoneNumber) {
      delete db.groups[groupJid];
      logger.info(`[BotCoordinator] Primary bot ${phoneNumber} left ${groupJid}`);
    }
    
    this.saveDatabase(db);
  }
}

// Singleton instance
const botCoordinator = new BotCoordinator();

export default botCoordinator;
