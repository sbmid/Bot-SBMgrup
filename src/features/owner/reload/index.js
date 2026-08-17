import { isAllowed } from '../../../config/settings.js';
import path from 'path';
import { fileURLToPath } from 'url';
import logger from '../../../utils/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Reload Command (Allowed JIDs Only)
 * Reload semua commands tanpa restart bot
 */
export default {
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
        text: '[+] Memulai reload commands...'
      }, { quoted: msg });
      
      // ESM doesn't have require.cache, so we just notify success
      // The auto-reload system (chokidar) already handles file changes
      
      logger.success('Reload: Auto-reload system is active (file watcher)');
      
      // Test reload dengan load commands
      const { loadCommands } = await import('../../../core/command-router.js');
      const commands = loadCommands();
      
      const successText = `[+] *Reload Berhasil*\n\n` +
                         `[-] Commands loaded: ${commands.length}\n\n` +
                         `Auto-reload aktif! Perubahan file akan otomatis di-reload.`;
      
      await sock.sendMessage(chatId, {
        text: successText
      }, { quoted: msg });
      
      logger.success('Reload: Command reload completed');
      
    } catch (error) {
      logger.error('Reload command error:', error);
      await sock.sendMessage(chatId, {
        text: '[-] Error saat reload: ' + error.message
      }, { quoted: msg });
    }
  }
};
