const axios = require('axios');
const logger = require('../../utils/logger');
const { addScore } = require('./game-manager');

const API_URL = 'https://api.siputzx.my.id/api/games/caklontong';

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

module.exports = {
  name: 'caklontong',
  aliases: ['cak'],
  category: 'games',
  description: 'Game cak lontong',
  usage: 'caklontong',
  
  async execute(sock, msg, args) {
    const chatId = msg.key.remoteJid;
    
    try {
      if (activeGames.has(chatId)) {
        await sock.sendMessage(chatId, {
          text: 'Masih ada game aktif! Jawab dulu atau tunggu timeout'
        }, { quoted: msg });
        return;
      }
      
      const { data } = await axios.get(API_URL, { timeout: 10000 });
      
      if (!data.status || !data.data) {
        throw new Error('API error');
      }
      
      const question = data.data.soal;
      const answer = data.data.jawaban.toLowerCase().trim();
      const desc = data.data.deskripsi;
      
      activeGames.set(chatId, {
        answer: answer,
        description: desc,
        participants: new Set(),
        startTime: Date.now()
      });
      
      await sock.sendMessage(chatId, {
        text: `*CAK LONTONG*\n\n${question}\n\nTimeout: 60 detik\nPoin: +15`
      }, { quoted: msg });
      
      logger.game('CakLontong', answer);
      logger.info(`CakLontong started in ${chatId}`);
      
      setTimeout(() => {
        if (activeGames.has(chatId)) {
          const game = activeGames.get(chatId);
          activeGames.delete(chatId);
          sock.sendMessage(chatId, {
            text: `Waktu habis!\n\nJawaban: ${game.answer}\n${game.description}`
          });
          logger.info(`CakLontong timeout in ${chatId}`);
        }
      }, 60000);
      
    } catch (error) {
      logger.error('CakLontong error:', error);
      
      await sock.sendMessage(chatId, {
        text: 'Error: Gagal mengambil soal. Coba lagi'
      }, { quoted: msg });
    }
  },
  
  checkAnswer(msg, text) {
    const chatId = msg.key.remoteJid;
    const userKey = getUserKey(msg);
    
    if (!activeGames.has(chatId)) {
      return null;
    }
    
    const game = activeGames.get(chatId);
    
    if (game.participants.has(userKey)) {
      return null;
    }
    
    const userAnswer = text.toLowerCase().trim();
    const isCorrect = userAnswer === game.answer;
    
    if (isCorrect) {
      game.participants.add(userKey);
      activeGames.delete(chatId);
      
      const score = addScore(userKey, 15);
      
      return {
        correct: true,
        userKey: userKey,
        answer: game.answer,
        description: game.description,
        totalScore: score.total
      };
    }
    
    game.participants.add(userKey);
    addScore(userKey, -2);
    
    return null;
  }
};
