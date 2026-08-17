const { getBotName, getPrefix } = require('../../../config/settings');
const { loadCommands } = require('../../../core/command-router');
const logger = require('../../../utils/logger');

/**
 * Owner Menu Command (Owner Only)
 * Tampilkan list owner commands
 */
module.exports = {
  name: 'menuowner',
  aliases: ['ownermenu', 'omenu'],
  category: 'owner',
  description: 'Tampilkan menu owner commands',
  usage: 'menuowner',
  ownerOnly: true,
  
  async execute(sock, msg, args) {
    const chatId = msg.key.remoteJid;
    
    try {
      logger.info('Owner Menu: Generating owner menu');
      
      const botName = getBotName();
      const prefix = getPrefix();
      const commands = loadCommands();
      
      // Filter owner commands only
      const ownerCommands = commands.filter(cmd => cmd.ownerOnly === true);
      
      // Build menu text
      let menuText = `👑 *${botName} - Owner Menu*\n\n`;
      
      if (ownerCommands.length === 0) {
        menuText += `⚠️ Tidak ada owner commands\n`;
      } else {
        for (const cmd of ownerCommands) {
          const aliases = cmd.aliases ? ` (${cmd.aliases.join(', ')})` : '';
          menuText += `• *${prefix}${cmd.name}${aliases}*\n`;
          menuText += `  _${cmd.description}_\n`;
          if (cmd.usage) {
            menuText += `  Usage: \`${prefix}${cmd.usage}\`\n`;
          }
          menuText += `\n`;
        }
      }
      
      menuText += `━━━━━━━━━━━━━━━━━━━━\n`;
      menuText += `📝 *Notes*:\n`;
      menuText += `• Commands ini hanya bisa digunakan owner\n`;
      menuText += `• User biasa tidak bisa akses owner commands\n\n`;
      menuText += `💡 Ketik *${prefix}menu* untuk lihat public menu`;
      
      // Send menu
      await sock.sendMessage(chatId, {
        text: menuText
      }, { quoted: msg });
      
      logger.success('Owner menu sent');
      
    } catch (error) {
      logger.error('Owner menu command error:', error);
      await sock.sendMessage(chatId, {
        text: '❌ Error: ' + error.message
      }, { quoted: msg });
    }
  }
};
