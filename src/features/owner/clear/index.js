const { clearAllTemp } = require('../../../utils/cleanup');
const logger = require('../../../utils/logger');

/**
 * Clear Command (Owner Only)
 * Bersihkan semua file temporary
 */
module.exports = {
  name: 'clear',
  aliases: ['cleanup', 'clean'],
  category: 'owner',
  description: 'Bersihkan file temporary',
  usage: 'clear',
  ownerOnly: true,
  
  async execute(sock, msg, args) {
    const chatId = msg.key.remoteJid;
    
    try {
      logger.info('Clear: Scanning temp files...');
      
      // Reply scanning
      const scanMsg = await sock.sendMessage(chatId, {
        text: '🔍 Memindai file temporary...'
      }, { quoted: msg });
      
      // Clear all temp files
      const result = await clearAllTemp();
      
      if (result.errors > 0) {
        logger.warn(`Clear completed with ${result.errors} errors`);
      }
      
      // Build result message
      let resultText = '';
      
      if (result.deletedCount === 0) {
        resultText = '✨ Folder temp sudah bersih\n\n';
        resultText += '📊 Statistics:\n';
        resultText += '• Files: 0\n';
        resultText += '• Size: 0 MB';
      } else {
        resultText = '🗑️ Berhasil membersihkan temp files\n\n';
        resultText += '📊 Statistics:\n';
        resultText += `• Files dihapus: ${result.deletedCount}\n`;
        resultText += `• Space freed: ${result.freedSizeMB} MB`;
        
        if (result.errors > 0) {
          resultText += `\n• Errors: ${result.errors} files gagal dihapus`;
        }
      }
      
      // Update message
      await sock.sendMessage(chatId, {
        text: resultText,
        edit: scanMsg.key
      });
      
      logger.success(`Clear completed: ${result.deletedCount} files deleted (${result.freedSizeMB} MB)`);
      
    } catch (error) {
      logger.error('Clear command error:', error);
      await sock.sendMessage(chatId, {
        text: '❌ Error: ' + error.message
      }, { quoted: msg });
    }
  }
};
