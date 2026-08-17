const { getLeaderboard } = require('./game-manager');
const logger = require('../../utils/logger');

/**
 * Leaderboard - Top 10 Game Scores
 */
module.exports = {
  name: 'leaderboard',
  aliases: ['lb', 'rank'],
  category: 'games',
  description: 'Leaderboard game top 10',
  usage: 'leaderboard',
  
  async execute(sock, msg, args) {
    const chatId = msg.key.remoteJid;
    
    try {
      const leaderboard = getLeaderboard();
      
      if (leaderboard.length === 0) {
        await sock.sendMessage(chatId, {
          text: 'Leaderboard masih kosong\nMain game untuk masuk rank!'
        }, { quoted: msg });
        return;
      }
      
      let text = '*LEADERBOARD GAME*\n\n';
      
      const mentions = [];
      
      leaderboard.forEach((entry, index) => {
        const rank = index + 1;
        const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `${rank}.`;
        
        // Extract phone number from userKey
        const phone = entry.userKey.split('@')[0];
        const mention = entry.userKey;
        
        mentions.push(mention);
        
        text += `${medal} @${phone}\n`;
        text += `   Poin: ${entry.total} | Benar: ${entry.correct} | Salah: ${entry.wrong}\n\n`;
      });
      
      text += 'Main game: lengkapikalimat, tekateki, tebakkalimat, caklontong';
      
      await sock.sendMessage(chatId, {
        text: text,
        mentions: mentions
      }, { quoted: msg });
      
      logger.info('Leaderboard displayed');
      
    } catch (error) {
      logger.error('Leaderboard error:', error);
      
      await sock.sendMessage(chatId, {
        text: 'Error: Gagal menampilkan leaderboard'
      }, { quoted: msg });
    }
  }
};
