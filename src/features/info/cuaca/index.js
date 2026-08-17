const axios = require('axios');
const logger = require('../../../utils/logger');

/**
 * Cuaca Command - Cek Cuaca
 */
module.exports = {
  name: 'cuaca',
  aliases: ['weather', 'cekcuaca'],
  category: 'info',
  description: 'Cek prakiraan cuaca wilayah Indonesia',
  usage: 'cuaca <nama kota/wilayah>',
  ownerOnly: false,
  
  async execute(sock, msg, args) {
    const chatId = msg.key.remoteJid;
    
    try {
      // Validasi args
      if (args.length === 0) {
        await sock.sendMessage(chatId, {
          text: '❌ Nama kota/wilayah tidak ditemukan\n\nContoh: cuaca Jakarta\nContoh: cuaca Pekalongan'
        }, { quoted: msg });
        return;
      }
      
      const query = args.join(' ');
      
      logger.info('Cuaca: Checking weather for ' + query);
      
      // Call API
      const encodedQuery = encodeURIComponent(query);
      const apiUrl = 'https://api.siputzx.my.id/api/info/cuaca?q=' + encodedQuery;
      
      let apiResponse;
      try {
        apiResponse = await axios.get(apiUrl, {
          timeout: 15000,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
          }
        });
      } catch (apiError) {
        logger.error('Cuaca: API error:', apiError.message);
        await sock.sendMessage(chatId, {
          text: '❌ Gagal mengambil data cuaca. API tidak tersedia.'
        });
        return;
      }
      
      if (!apiResponse.data || !apiResponse.data.status) {
        logger.error('Cuaca: Invalid response');
        await sock.sendMessage(chatId, {
          text: '❌ Data cuaca tidak ditemukan untuk wilayah: ' + query
        });
        return;
      }
      
      const data = apiResponse.data.data;
      
      // Build weather info text
      let infoText = '🌤️ *PRAKIRAAN CUACA*\n\n';
      
      // Wilayah info
      if (data.wilayah) {
        infoText += '📍 *Wilayah*\n';
        infoText += 'Nama: ' + data.wilayah.nama + '\n';
        infoText += 'Provinsi: ' + (data.weather[0]?.lokasi?.provinsi || 'N/A') + '\n';
        infoText += 'Kabupaten: ' + (data.weather[0]?.lokasi?.kotkab || 'N/A') + '\n';
        infoText += 'Kecamatan: ' + (data.weather[0]?.lokasi?.kecamatan || 'N/A') + '\n\n';
      }
      
      // Weather forecast (show next 6 entries)
      if (data.weather && data.weather[0] && data.weather[0].cuaca) {
        infoText += '━━━━━━━━━━━━━━━━━━━━\n';
        infoText += '📅 *PRAKIRAAN 24 JAM*\n';
        infoText += '━━━━━━━━━━━━━━━━━━━━\n\n';
        
        // Flatten all weather entries
        const allWeather = [];
        data.weather[0].cuaca.forEach(dayArray => {
          dayArray.forEach(entry => {
            allWeather.push(entry);
          });
        });
        
        // Show next 6 entries
        const forecast = allWeather.slice(0, 6);
        
        forecast.forEach((w, index) => {
          const localTime = w.local_datetime || w.utc_datetime;
          const temp = w.t + '°C';
          const weather = w.weather_desc || 'N/A';
          const humidity = w.hu + '%';
          const wind = w.ws + ' km/h';
          
          infoText += '🕐 *' + localTime + '*\n';
          infoText += '🌡️ Suhu: ' + temp + '\n';
          infoText += '☁️ Cuaca: ' + weather + '\n';
          infoText += '💧 Kelembaban: ' + humidity + '\n';
          infoText += '💨 Angin: ' + wind + '\n\n';
        });
      }
      
      infoText += '_Data dari BMKG Indonesia_';
      
      // Send as forwarded message
      await sock.sendMessage(chatId, {
        text: infoText
      }, {
        quoted: msg
      });
      
      logger.success('Cuaca: Info sent for ' + query);
      
    } catch (error) {
      logger.error('Cuaca command error:', error);
      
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
