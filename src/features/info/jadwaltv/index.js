const axios = require('axios');
const logger = require('../../../utils/logger');

// List TV channels available
const TV_CHANNELS = [
  'RCTI', 'SCTV', 'Indosiar', 'TransTV', 'Trans7', 'ANTV', 'GTV', 'MNC TV',
  'Metro TV', 'TV One', 'Kompas TV', 'NET.', 'RTV', 'Inews', 'TVRI'
];

/**
 * Jadwal TV Command
 */
module.exports = {
  name: 'jadwaltv',
  aliases: ['tv', 'tvschedule'],
  category: 'info',
  description: 'Cek jadwal acara TV Indonesia',
  usage: 'jadwaltv <nama channel> atau jadwaltv list',
  ownerOnly: false,
  
  async execute(sock, msg, args) {
    const chatId = msg.key.remoteJid;
    
    try {
      // No args or 'list' - show channel list
      if (args.length === 0 || args[0].toLowerCase() === 'list') {
        let listText = '📺 *LIST CHANNEL TV INDONESIA*\n\n';
        listText += '━━━━━━━━━━━━━━━━━━━━\n\n';
        
        TV_CHANNELS.forEach((channel, index) => {
          listText += (index + 1) + '. ' + channel + '\n';
        });
        
        listText += '\n━━━━━━━━━━━━━━━━━━━━\n\n';
        listText += '💡 *Cara Pakai:*\n';
        listText += 'jadwaltv <nama channel>\n\n';
        listText += '📝 *Contoh:*\n';
        listText += 'jadwaltv SCTV\n';
        listText += 'jadwaltv TransTV\n';
        listText += 'jadwaltv RCTI';
        
        await sock.sendMessage(chatId, {
          text: listText
        }, { quoted: msg });
        
        return;
      }
      
      const channel = args.join(' ');
      
      logger.info('JadwalTV: Checking schedule for ' + channel);
      
      // Call API
      const encodedChannel = encodeURIComponent(channel);
      const apiUrl = 'https://api.siputzx.my.id/api/info/jadwaltv?channel=' + encodedChannel;
      
      let apiResponse;
      try {
        apiResponse = await axios.get(apiUrl, {
          timeout: 15000,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
          }
        });
      } catch (apiError) {
        logger.error('JadwalTV: API error:', apiError.message);
        await sock.sendMessage(chatId, {
          text: '❌ Gagal mengambil jadwal TV. API tidak tersedia.'
        });
        return;
      }
      
      if (!apiResponse.data || !apiResponse.data.status || !apiResponse.data.data) {
        logger.error('JadwalTV: Invalid response');
        await sock.sendMessage(chatId, {
          text: '❌ Jadwal TV tidak ditemukan untuk channel: ' + channel + '\n\nGunakan: jadwaltv list untuk melihat channel yang tersedia'
        });
        return;
      }
      
      const scheduleData = apiResponse.data.data;
      
      // Build schedule text
      let infoText = '📺 *JADWAL TV: ' + channel.toUpperCase() + '*\n\n';
      infoText += '━━━━━━━━━━━━━━━━━━━━\n\n';
      
      // Show all schedule entries
      scheduleData.forEach((item, index) => {
        if (index > 0) {
          infoText += '\n';
        }
        
        infoText += '🕐 ' + item.jam + '\n';
        infoText += '📺 ' + item.acara + '\n';
      });
      
      infoText += '\n━━━━━━━━━━━━━━━━━━━━\n';
      infoText += '_Data dari JadwalTV.Net_';
      
      // Send as forwarded message
      await sock.sendMessage(chatId, {
        text: infoText
      }, {
        quoted: msg
      });
      
      logger.success('JadwalTV: Schedule sent for ' + channel);
      
    } catch (error) {
      logger.error('JadwalTV command error:', error);
      
      try {
        await sock.sendMessage(chatId, {
          text: '❌ Terjadi error: ' + error.message
        });
      } catch (e) {
        logger.error('Error sending error message:', e);
      }
    }
  }
};
