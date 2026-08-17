const axios = require('axios');
const path = require('path');
const sharp = require('sharp');
const { deleteFile } = require('../../../utils/cleanup');
const logger = require('../../../utils/logger');
const fs = require('fs');

/**
 * Brat Sticker Command
 * Generate brat-style text sticker
 */
module.exports = {
  name: 'brat',
  aliases: ['brattext'],
  category: 'sticker',
  description: 'Generate brat-style text sticker',
  usage: 'brat <text>',
  ownerOnly: false,
  
  async execute(sock, msg, args) {
    const chatId = msg.key.remoteJid;
    
    try {
      // Validasi args
      if (args.length === 0) {
        await sock.sendMessage(chatId, {
          text: '❌ Text tidak ditemukan\n\nContoh: brat Hello world!'
        }, { quoted: msg });
        return;
      }
      
      const text = args.join(' ');
      
      logger.info('Brat: Generating sticker for text: ' + text);
      
      // Call API
      const encodedText = encodeURIComponent(text);
      const apiUrl = `https://api.siputzx.my.id/api/m/brat?text=${encodedText}&delay=500`;
      
      logger.info('Brat: Calling API - ' + apiUrl);
      
      let apiResponse;
      try {
        apiResponse = await axios.get(apiUrl, {
          timeout: 30000,
          responseType: 'arraybuffer',
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
          }
        });
      } catch (apiError) {
        logger.error('Brat: API error:', apiError.message);
        await sock.sendMessage(chatId, {
          text: '❌ Gagal membuat sticker. API tidak tersedia.'
        });
        return;
      }
      
      // Check if response is image
      const contentType = apiResponse.headers['content-type'];
      
      if (!contentType || !contentType.includes('image')) {
        logger.error('Brat: Invalid response type - ' + contentType);
        await sock.sendMessage(chatId, {
          text: '❌ Response bukan image. API error.'
        });
        return;
      }
      
      logger.success('Brat: Image received, size: ' + apiResponse.data.length + ' bytes');
      
      // Save original image to temp
      const tempPath = path.join(process.cwd(), 'temp', 'brat-' + Date.now() + '.png');
      fs.writeFileSync(tempPath, apiResponse.data);
      
      logger.info('Brat: Saved to ' + tempPath);
      
      // Convert to WebP sticker format using sharp
      const stickerPath = tempPath.replace('.png', '.webp');
      
      try {
        await sharp(tempPath)
          .resize(512, 512, {
            fit: 'contain',
            background: { r: 0, g: 0, b: 0, alpha: 0 }
          })
          .webp({ quality: 100 })
          .toFile(stickerPath);
        
        logger.success('Brat: Converted to WebP sticker - ' + stickerPath);
      } catch (convertError) {
        logger.error('Brat: Sharp conversion error:', convertError.message);
        await sock.sendMessage(chatId, {
          text: '❌ Gagal convert ke sticker format: ' + convertError.message
        });
        
        // Cleanup
        deleteFile(tempPath);
        return;
      }
      
      // Send as sticker
      try {
        await sock.sendMessage(chatId, {
          sticker: fs.readFileSync(stickerPath)
        }, { quoted: msg });
        
        logger.success('Brat: Sticker sent successfully');
        
      } catch (sendError) {
        logger.error('Brat: Error sending sticker:', sendError.message);
        await sock.sendMessage(chatId, {
          text: '❌ Gagal mengirim sticker: ' + sendError.message
        });
      }
      
      // Cleanup temp files
      setTimeout(() => {
        deleteFile(tempPath);
        deleteFile(stickerPath);
      }, 5000);
      
    } catch (error) {
      logger.error('Brat command error:', error);
      
      try {
        await sock.sendMessage(chatId, {
          text: '❌ Terjadi error: ' + error.message
        }, { quoted: msg });
      } catch (e) {
        logger.error('Error sending error message:', e);
      }
    }
  }
};
