const axios = require('axios');
const logger = require('../../../utils/logger');

/**
 * BMKG Command - Info Gempa
 */
module.exports = {
  name: 'bmkg',
  aliases: ['gempa', 'earthquake'],
  category: 'info',
  description: 'Info gempa terkini dari BMKG',
  usage: 'bmkg',
  ownerOnly: false,
  
  async execute(sock, msg, args) {
    const chatId = msg.key.remoteJid;
    
    try {
      logger.info('BMKG: Fetching earthquake data');
      
      // Call API
      const apiUrl = 'https://api.siputzx.my.id/api/info/bmkg';
      
      let apiResponse;
      try {
        apiResponse = await axios.get(apiUrl, {
          timeout: 15000,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
          }
        });
      } catch (apiError) {
        logger.error('BMKG: API error:', apiError.message);
        await sock.sendMessage(chatId, {
          text: '❌ Gagal mengambil data BMKG. API tidak tersedia.'
        });
        return;
      }
      
      if (!apiResponse.data || !apiResponse.data.status) {
        logger.error('BMKG: Invalid response');
        await sock.sendMessage(chatId, {
          text: '❌ Data BMKG tidak valid.'
        });
        return;
      }
      
      const data = apiResponse.data.data;
      
      // Build earthquake info text
      let infoText = '🌏 *INFO GEMPA BMKG*\n\n';
      
      // Gempa terbaru (auto)
      if (data.auto && data.auto.Infogempa && data.auto.Infogempa.gempa) {
        const gempa = data.auto.Infogempa.gempa;
        
        infoText += '━━━━━━━━━━━━━━━━━━━━\n';
        infoText += '📍 *GEMPA TERBARU*\n';
        infoText += '━━━━━━━━━━━━━━━━━━━━\n\n';
        infoText += '📅 Tanggal: ' + gempa.Tanggal + '\n';
        infoText += '🕐 Jam: ' + gempa.Jam + '\n';
        infoText += '📊 Magnitude: ' + gempa.Magnitude + ' SR\n';
        infoText += '📏 Kedalaman: ' + gempa.Kedalaman + '\n';
        infoText += '📍 Lokasi: ' + gempa.Lintang + ', ' + gempa.Bujur + '\n';
        infoText += '🗺️ Wilayah: ' + gempa.Wilayah + '\n';
        infoText += '🌊 Potensi: ' + gempa.Potensi + '\n';
        
        if (gempa.Dirasakan && gempa.Dirasakan !== '-') {
          infoText += '👥 Dirasakan: ' + gempa.Dirasakan + '\n';
        }
        
        infoText += '\n';
      }
      
      // 5 gempa terkini
      if (data.terkini && data.terkini.Infogempa && data.terkini.Infogempa.gempa) {
        const gempaList = data.terkini.Infogempa.gempa.slice(0, 5);
        
        infoText += '━━━━━━━━━━━━━━━━━━━━\n';
        infoText += '📋 *5 GEMPA TERKINI*\n';
        infoText += '━━━━━━━━━━━━━━━━━━━━\n\n';
        
        gempaList.forEach((g, index) => {
          infoText += (index + 1) + '. ' + g.Magnitude + ' SR - ' + g.Wilayah + '\n';
          infoText += '   ' + g.Tanggal + ' ' + g.Jam + '\n';
          infoText += '   Kedalaman: ' + g.Kedalaman + '\n\n';
        });
      }
      
      infoText += '_Data dari BMKG Indonesia_';
      
      // Send as forwarded message
      await sock.sendMessage(chatId, {
        text: infoText
      }, {
        quoted: msg
      });
      
      // Send shakemap image if available
      if (data.auto && data.auto.Infogempa && data.auto.Infogempa.gempa && data.auto.Infogempa.gempa.downloadShakemap) {
        const imageUrl = data.auto.Infogempa.gempa.downloadShakemap;
        
        try {
          const imageResponse = await axios.get(imageUrl, {
            timeout: 10000,
            responseType: 'arraybuffer'
          });
          
          await sock.sendMessage(chatId, {
            image: imageResponse.data,
            caption: '🗺️ Peta Shakemap Gempa Terbaru'
          });
          
          logger.success('BMKG: Shakemap sent');
        } catch (e) {
          logger.warn('BMKG: Failed to send shakemap:', e.message);
        }
      }
      
      logger.success('BMKG: Info sent');
      
    } catch (error) {
      logger.error('BMKG command error:', error);
      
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
