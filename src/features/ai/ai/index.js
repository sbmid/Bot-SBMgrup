const axios = require('axios');
const logger = require('../../../utils/logger');

/**
 * AI Chat Command
 * Chat dengan AI (GLM-4-Flash)
 */
module.exports = {
  name: 'ai',
  aliases: ['chat', 'ask'],
  category: 'ai',
  description: 'Chat dengan AI',
  usage: 'ai <pertanyaan>',
  ownerOnly: false,
  
  async execute(sock, msg, args) {
    const chatId = msg.key.remoteJid;
    
    try {
      logger.info('AI: Command triggered with args: ' + JSON.stringify(args));
      
      if (args.length === 0) {
        logger.info('AI: No args, sending usage');
        
        await sock.sendMessage(chatId, {
          text: '*AI Chat*\n\n' +
                '📋 *Cara Pakai:*\n' +
                'ai <pertanyaan>\n\n' +
                '📌 *Contoh:*\n' +
                '• ai siapa kamu\n' +
                '• ai apa itu JavaScript\n' +
                '• ai cara bikin bot WhatsApp'
        }, { quoted: msg });
        
        logger.success('AI: Usage sent');
        return;
      }
      
      const prompt = args.join(' ');
      
      logger.info('AI: Processing prompt - ' + prompt.substring(0, 50) + '...');
      
      // System prompt
      const systemPrompt = 'Kamu adalah AI yang diciptakan khusus untuk menjawab member grup SBM.ID. ' +
                          'Jawab dengan ramah, informatif, dan to the point. ' +
                          'Gunakan bahasa Indonesia yang santai tapi sopan.';
      
      // Call API
      const apiUrl = 'https://api.siputzx.my.id/api/ai/glm47flash';
      
      const response = await axios.get(apiUrl, {
        params: {
          prompt: prompt,
          system: systemPrompt,
          temperature: 0.7
        },
        timeout: 30000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });
      
      if (!response.data || !response.data.status) {
        throw new Error('API response invalid');
      }
      
      const aiResponse = response.data.data?.response;
      
      if (!aiResponse) {
        throw new Error('No response from AI');
      }
      
      logger.success('AI: Response received');
      
      // Send response
      const replyText = aiResponse + '\n\n' +
                       '━━━━━━━━━━━━━━━━━\n' +
                       '💡 Powered by GLM-4-Flash';
      
      await sock.sendMessage(chatId, {
        text: replyText
      }, { quoted: msg });
      
      logger.success('AI: Response sent');
      
    } catch (error) {
      logger.error('AI command error:', error);
      
      let errorMsg = '❌ *AI Error*\n\n';
      
      if (error.message.includes('timeout')) {
        errorMsg += '⏱️ Timeout - AI server lambat, coba lagi';
      } else if (error.message.includes('ENOTFOUND')) {
        errorMsg += '🌐 Koneksi gagal - Cek internet';
      } else if (error.response?.status === 429) {
        errorMsg += '⚠️ Terlalu banyak request - Tunggu sebentar';
      } else {
        errorMsg += '```\n' + error.message + '\n```';
      }
      
      try {
        await sock.sendMessage(chatId, { text: errorMsg }, { quoted: msg });
      } catch (e) {
        logger.error('Error sending error message:', e);
      }
    }
  }
};
