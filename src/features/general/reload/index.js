const { isAllowed } = require('../../../config/settings');
const path = require('path');
const logger = require('../../../utils/logger');

/**
 * Reload Command (Allowed JIDs Only)
 * Reload semua commands tanpa restart bot
 */
module.exports = {
  name: 'reload',
  aliases: ['refresh', 'rl'],
  category: 'general',
  description: 'Reload semua commands tanpa restart bot',
  usage: 'reload',
  ownerOnly: false,
  
  async execute(sock, msg, args) {
    const chatId = msg.key.remoteJid;
    const isGroup = chatId.endsWith('@g.us');
    
    // Get actual sender
    let sender;
    if (isGroup) {
      sender = msg.key.participant?.split('@')[0] || chatId.split('@')[0];
    } else {
      sender = chatId.split('@')[0];
    }
    
    // Check if sender is allowed
    if (!isAllowed(sender)) {
      logger.warn(`Reload: Unauthorized access attempt from ${sender}`);
      // Silent reject
      return;
    }
    
    try {
      logger.info('Reload: Starting command reload...');
      
      await sock.sendMessage(chatId, {
        text: '🔄 Memulai reload commands...'
      }, { quoted: msg });
      
      // Clear require cache untuk semua files di features folder
      const featuresPath = path.join(__dirname, '..', '..', '..');
      let clearedCount = 0;
      
      for (const key in require.cache) {
        // Clear hanya files di folder features, core, dan config
        if (key.includes('features') || key.includes('core') || key.includes('config')) {
          delete require.cache[key];
          clearedCount++;
        }
      }
      
      logger.success(`Reload: Cleared ${clearedCount} modules from cache`);
      
      // Test reload dengan load commands
      const { loadCommands } = require('../../../core/command-router');
      const commands = loadCommands();
      
      const successText = `✅ *Reload Berhasil*\n\n` +
                         `📦 Modules cleared: ${clearedCount}\n` +
                         `🔧 Commands loaded: ${commands.length}\n\n` +
                         `Semua perubahan code sudah diterapkan tanpa restart!`;
      
      await sock.sendMessage(chatId, {
        text: successText
      }, { quoted: msg });
      
      logger.success('Reload: Command reload completed');
      
    } catch (error) {
      logger.error('Reload command error:', error);
      await sock.sendMessage(chatId, {
        text: '❌ Error saat reload: ' + error.message
      }, { quoted: msg });
    }
  }
};
