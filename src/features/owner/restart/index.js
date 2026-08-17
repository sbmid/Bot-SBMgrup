import logger from '../../../utils/logger.js';

/**
 * Restart Command (Owner Only)
 * Restart bot process
 */
export default {
  name: 'restart',
  aliases: ['reboot', 'rs'],
  category: 'owner',
  description: 'Restart bot process',
  usage: 'restart',
  ownerOnly: true,
  
  async execute(sock, msg, args) {
    const chatId = msg.key.remoteJid;
    
    try {
      logger.info('Restart: Bot restart requested');
      
      await sock.sendMessage(chatId, {
        text: '[+] Restarting bot...\n\n[!] Bot akan kembali dalam beberapa detik.'
      }, { quoted: msg });
      
      logger.warn('Restart: Exiting process...');
      
      // Delay 1 detik sebelum exit
      setTimeout(() => {
        process.exit(0);
      }, 1000);
      
    } catch (error) {
      logger.error('Restart command error:', error);
      await sock.sendMessage(chatId, {
        text: '[-] Error saat restart: ' + error.message
      }, { quoted: msg });
    }
  }
};
