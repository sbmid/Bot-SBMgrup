const axios = require('axios');
const { downloadContentFromMessage } = require('@teamolduser/baileys');
const fs = require('fs');
const path = require('path');
const config = require('../../../../config/config.json');
const logger = require('../../../utils/logger');

/**
 * HD Command - Enhance image quality
 * Usage: .hd <reply to image>
 */
module.exports = {
  name: 'hd',
  aliases: ['enhance', 'hq'],
  category: 'tools',
  description: 'Enhance image quality to HD',
  usage: 'hd <reply to image>',
  
  async execute(sock, msg, args) {
    const chatId = msg.key.remoteJid;
    
    try {
      // Check if replying to image
      const quotedMsg = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      const hasImage = quotedMsg?.imageMessage;
      
      if (!hasImage) {
        return await sock.sendMessage(chatId, {
          text: 'Reply ke gambar yang ingin di-enhance!\n\nContoh: Reply gambar lalu ketik .hd'
        }, { quoted: msg });
      }
      
      logger.info('[HD] Processing image enhancement...');
      
      await sock.sendMessage(chatId, {
        text: '⏳ Enhancing image to HD...'
      }, { quoted: msg });
      
      // Download image from quoted message
      const stream = await downloadContentFromMessage(quotedMsg.imageMessage, 'image');
      const tempPath = path.join(__dirname, '../../../../temp', `hd_input_${Date.now()}.jpg`);
      const writer = fs.createWriteStream(tempPath);
      
      for await (const chunk of stream) {
        writer.write(chunk);
      }
      
      writer.end();
      await new Promise((resolve) => writer.on('finish', resolve));
      
      logger.info('[HD] Image downloaded, uploading to processing...');
      
      // Upload to file hosting first (using catbox or similar)
      const imageBuffer = fs.readFileSync(tempPath);
      const formData = new FormData();
      formData.append('reqtype', 'fileupload');
      formData.append('fileToUpload', new Blob([imageBuffer]), 'image.jpg');
      
      const uploadResponse = await axios.post('https://catbox.moe/user/api.php', formData, {
        headers: formData.headers || {}
      });
      
      const imageUrl = uploadResponse.data.trim();
      logger.info(`[HD] Image uploaded: ${imageUrl}`);
      
      // Call alyachan API
      const apiKey = config.apiKeys.alyachan;
      const response = await axios.get('https://api.alyachan.dev/api/tools/remini', {
        params: {
          image_url: imageUrl
        },
        headers: {
          'Authorization': `Bearer ${apiKey}`
        }
      });
      
      if (!response.data.status) {
        throw new Error('API returned error status');
      }
      
      const resultUrl = response.data.data.url;
      logger.success(`[HD] Enhancement complete: ${resultUrl}`);
      
      // Send enhanced image
      await sock.sendMessage(chatId, {
        image: { url: resultUrl },
        caption: `✅ *HD Enhancement Complete*

Original: ${quotedMsg.imageMessage.width || '?'}x${quotedMsg.imageMessage.height || '?'}
Enhanced: ${response.data.data.width}x${response.data.data.height}

Size: ${response.data.data.file_size ? (response.data.data.file_size / 1024 / 1024).toFixed(2) + ' MB' : 'Unknown'}
Format: ${response.data.data.content_type}

_Powered by Alyachan API_`
      }, { quoted: msg });
      
      // Cleanup
      fs.unlinkSync(tempPath);
      logger.success('[HD] Image sent and cleaned up');
      
    } catch (error) {
      logger.error('[HD] Error:', error);
      
      await sock.sendMessage(chatId, {
        text: `❌ Error enhancing image: ${error.message}\n\nPastikan:\n- Reply ke gambar\n- Gambar tidak terlalu besar\n- Format gambar valid (JPG/PNG)`
      }, { quoted: msg });
    }
  }
};
