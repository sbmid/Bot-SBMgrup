const axios = require('axios');
const config = require('../../../../config/config.json');
const logger = require('../../../utils/logger');

/**
 * Google Search Command
 * Usage: .google <query>
 */
module.exports = {
  name: 'google',
  aliases: ['g', 'search'],
  category: 'searching',
  description: 'Search on Google',
  usage: 'google <query>',
  
  async execute(sock, msg, args) {
    const chatId = msg.key.remoteJid;
    
    try {
      const query = args.join(' ');
      
      if (!query) {
        return await sock.sendMessage(chatId, {
          text: 'Masukkan kata kunci pencarian!\n\nContoh: .google one piece'
        }, { quoted: msg });
      }
      
      logger.info(`[Google] Searching: ${query}`);
      
      await sock.sendMessage(chatId, {
        text: `🔍 Searching Google for: *${query}*\n\nPlease wait...`
      }, { quoted: msg });
      
      // Call alyachan API
      const apiKey = config.apiKeys.alyachan;
      const response = await axios.get('https://api.alyachan.dev/api/searching/google', {
        params: { q: query },
        headers: {
          'Authorization': `Bearer ${apiKey}`
        },
        timeout: 30000
      });
      
      if (!response.data.status || !response.data.data || response.data.data.length === 0) {
        throw new Error('No results found');
      }
      
      const results = response.data.data.slice(0, 10); // Top 10 results
      logger.success(`[Google] Found ${results.length} results`);
      
      // Format results
      let text = `🔍 *Google Search Results*\n`;
      text += `Query: _${query}_\n`;
      text += `Found: ${results.length} results\n\n`;
      
      results.forEach((result, index) => {
        text += `*${index + 1}. ${result.title}*\n`;
        text += `${result.snippet}\n`;
        text += `🔗 ${result.url}\n\n`;
      });
      
      text += `_Powered by Alyachan API_`;
      
      // Send results
      await sock.sendMessage(chatId, {
        text: text.trim()
      }, { quoted: msg });
      
      logger.success('[Google] Results sent');
      
    } catch (error) {
      logger.error('[Google] Error:', error);
      
      await sock.sendMessage(chatId, {
        text: `❌ Error searching Google: ${error.message}\n\nTips:\n- Coba kata kunci yang lebih spesifik\n- Pastikan koneksi internet stabil\n- Coba lagi dalam beberapa saat`
      }, { quoted: msg });
    }
  }
};
