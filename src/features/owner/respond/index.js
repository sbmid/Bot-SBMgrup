const { setBotResponding, isBotResponding } = require('../../../core/command-router');
const logger = require('../../../utils/logger');

/**
 * Respond On/Off Command (Owner Only)
 * Kontrol respons bot - matikan/nyalakan
 */
module.exports = {
  name: 'respond',
  aliases: ['resp', 'response'],
  category: 'owner',
  description: 'Matikan/nyalakan respons bot',
  usage: 'respond <on|off>',
  ownerOnly: true,
  
  async execute(sock, msg, args) {
    const chatId = msg.key.remoteJid;
    
    try {
      // Check args
      if (args.length === 0) {
        const currentState = isBotResponding() ? 'ON (merespons)' : 'OFF (tidak merespons)';
        await sock.sendMessage(chatId, {
          text: `📊 Status Bot: ${currentState}\n\nGunakan:\n• respond on - Nyalakan bot\n• respond off - Matikan bot`
        }, { quoted: msg });
        return;
      }
      
      const action = args[0].toLowerCase();
      
      if (action === 'on') {
        setBotResponding(true);
        logger.success('Bot responding: ON');
        
        await sock.sendMessage(chatId, {
          text: '✅ Bot sekarang merespons semua command'
        }, { quoted: msg });
        
      } else if (action === 'off') {
        setBotResponding(false);
        logger.warn('Bot responding: OFF');
        
        await sock.sendMessage(chatId, {
          text: '❌ Bot berhenti merespons (kecuali owner commands)'
        }, { quoted: msg });
        
      } else {
        await sock.sendMessage(chatId, {
          text: '❌ Parameter tidak valid\n\nGunakan:\n• respond on\n• respond off'
        }, { quoted: msg });
      }
      
    } catch (error) {
      logger.error('Respond command error:', error);
      await sock.sendMessage(chatId, {
        text: '❌ Error: ' + error.message
      }, { quoted: msg });
    }
  }
};
