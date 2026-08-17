const axios = require('axios');
const logger = require('../../utils/logger');
const { addScore } = require('./game-manager');

const API_URL = 'https://api.siputzx.my.id/api/games/tebakkalimat';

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
  name: 'tebakkalimat',
  aliases: ['tk'],
  category: 'games',
  description: 'Game tebak kalimat',
  usage: 'tebakkalimat',
  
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
      
      activeGames.set(chatId, {
        answer: answer,
        participants: new Set(),
        startTime: Date.now()
      });
      
      await sock.sendMessage(chatId, {
        text: `*TEBAK KALIMAT*\n\n${question}\n\nTimeout: 60 detik\nPoin: +10`
      }, { quoted: msg });
      
      logger.game('TebakKalimat', answer);
      logger.info(`TebakKalimat started in ${chatId}`);
      
      setTimeout(() => {
        if (activeGames.has(chatId)) {
          activeGames.delete(chatId);
          sock.sendMessage(chatId, {
            text: `Waktu habis!\n\nJawaban: ${answer}`
          });
          logger.info(`TebakKalimat timeout in ${chatId}`);
        }
      }, 60000);
      
    } catch (error) {
      logger.error('TebakKalimat error:', error);
      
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
      
      const score = addScore(userKey, 10);
      
      return {
        correct: true,
        userKey: userKey,
        answer: game.answer,
        totalScore: score.total
      };
    }
    
    game.participants.add(userKey);
    addScore(userKey, -2);
    
    return null;
  }
};
