const axios = require('axios');
const logger = require('../../utils/logger');
const { addScore } = require('./game-manager');

const API_URL = 'https://api.siputzx.my.id/api/games/lengkapikalimat';

// Store active games per chat
const activeGames = new Map();

function getUserKey(msg) {
  const chatId = msg.key.remoteJid;
  const isGroup = chatId.endsWith('@g.us');
  
  if (isGroup) {
    return msg.key.participant || chatId;
  } else {
    return chatId;
  }
}

/**
 * Lengkapi Kalimat Game
 */
module.exports = {
  name: 'lengkapikalimat',
  aliases: ['lk'],
  category: 'games',
  description: 'Game lengkapi kalimat/peribahasa',
  usage: 'lengkapikalimat',
  
  async execute(sock, msg, args) {
    const chatId = msg.key.remoteJid;
    
    try {
      // Check if game already active
      if (activeGames.has(chatId)) {
        await sock.sendMessage(chatId, {
          text: 'Masih ada game aktif! Jawab dulu atau tunggu timeout'
        }, { quoted: msg });
        return;
      }
      
      // Fetch question
      const { data } = await axios.get(API_URL, { timeout: 10000 });
      
      if (!data.status || !data.data) {
        throw new Error('API error');
      }
      
      const question = data.data.pertanyaan;
      const answer = data.data.jawaban.toLowerCase().trim();
      
      // Store active game
      activeGames.set(chatId, {
        answer: answer,
        participants: new Set(),
        startTime: Date.now()
      });
      
      // Send question
      await sock.sendMessage(chatId, {
        text: `*LENGKAPI KALIMAT*\n\n${question}\n\nTimeout: 60 detik\nPoin: +10`
      }, { quoted: msg });
      
      logger.game('LengkapiKalimat', answer);
      logger.info(`LengkapiKalimat started in ${chatId}`);
      
      // Auto timeout after 60 seconds
      setTimeout(() => {
        if (activeGames.has(chatId)) {
          activeGames.delete(chatId);
          sock.sendMessage(chatId, {
            text: `Waktu habis!\n\nJawaban: ${answer}`
          });
          logger.info(`LengkapiKalimat timeout in ${chatId}`);
        }
      }, 60000);
      
    } catch (error) {
      logger.error('LengkapiKalimat error:', error);
      
      await sock.sendMessage(chatId, {
        text: 'Error: Gagal mengambil soal. Coba lagi'
      }, { quoted: msg });
    }
  },
  
  // Check answer (called from message handler)
  checkAnswer(msg, text) {
    const chatId = msg.key.remoteJid;
    const userKey = getUserKey(msg);
    
    if (!activeGames.has(chatId)) {
      return null;
    }
    
    const game = activeGames.get(chatId);
    
    // Prevent same user answering multiple times
    if (game.participants.has(userKey)) {
      return null;
    }
    
    const userAnswer = text.toLowerCase().trim();
    const isCorrect = userAnswer === game.answer;
    
    if (isCorrect) {
      game.participants.add(userKey);
      activeGames.delete(chatId);
      
      const score = addScore(userKey, 10);
      
      return {
        correct: true,
        userKey: userKey,
        answer: game.answer,
        totalScore: score.total
      };
    }
    
    // Wrong answer
    game.participants.add(userKey);
    addScore(userKey, -2);
    
    return null;
  }
};
