const axios = require('axios');
const { downloadContentFromMessage } = require('@teamolduser/baileys');
const fs = require('fs');
const path = require('path');
const config = require('../../../../config/config.json');
const logger = require('../../../utils/logger');

/**
 * Remini Command - Enhance image quality with AI
 * Usage: .remini <reply to image>
 */
module.exports = {
  name: 'remini',
  aliases: ['rem', 'ai-enhance'],
  category: 'tools',
  description: 'Enhance image quality using AI Remini',
  usage: 'remini <reply to image>',
  
  async execute(sock, msg, args) {
    const chatId = msg.key.remoteJid;
    
    try {
      // Check if replying to image
      const quotedMsg = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      const hasImage = quotedMsg?.imageMessage;
      
      if (!hasImage) {
        return await sock.sendMessage(chatId, {
          text: 'Reply ke gambar yang ingin di-enhance!\n\nContoh: Reply gambar lalu ketik .remini'
        }, { quoted: msg });
      }
      
      logger.info('[Remini] Processing AI enhancement...');
      
      await sock.sendMessage(chatId, {
        text: '⏳ Enhancing with AI Remini...\n\nThis may take a few seconds.'
      }, { quoted: msg });
      
      // Download image from quoted message
      const stream = await downloadContentFromMessage(quotedMsg.imageMessage, 'image');
      const tempPath = path.join(__dirname, '../../../../temp', `remini_input_${Date.now()}.jpg`);
      const writer = fs.createWriteStream(tempPath);
      
      for await (const chunk of stream) {
        writer.write(chunk);
      }
      
      writer.end();
      await new Promise((resolve) => writer.on('finish', resolve));
      
      logger.info('[Remini] Image downloaded, uploading...');
      
      // Upload to catbox
      const imageBuffer = fs.readFileSync(tempPath);
      const formData = new FormData();
      formData.append('reqtype', 'fileupload');
      formData.append('fileToUpload', new Blob([imageBuffer]), 'image.jpg');
      
      const uploadResponse = await axios.post('https://catbox.moe/user/api.php', formData, {
        headers: formData.headers || {}
      });
      
      const imageUrl = uploadResponse.data.trim();
      logger.info(`[Remini] Image uploaded: ${imageUrl}`);
      
      // Call alyachan API
      const apiKey = config.apiKeys.alyachan;
      const response = await axios.get('https://api.alyachan.dev/api/tools/remini', {
        params: {
          image_url: imageUrl
        },
        headers: {
          'Authorization': `Bearer ${apiKey}`
        },
        timeout: 60000 // 60 second timeout for AI processing
      });
      
      if (!response.data.status) {
        throw new Error('API returned error status');
      }
      
      const resultUrl = response.data.data.url;
      const { width, height, file_size, content_type } = response.data.data;
      
      logger.success(`[Remini] AI enhancement complete: ${resultUrl}`);
      
      // Send enhanced image
      await sock.sendMessage(chatId, {
        image: { url: resultUrl },
        caption: `✨ *AI Remini Enhancement*

📊 *Before:*
Size: ${quotedMsg.imageMessage.width || '?'}x${quotedMsg.imageMessage.height || '?'}

📊 *After:*
Size: ${width}x${height}
File: ${file_size ? (file_size / 1024 / 1024).toFixed(2) + ' MB' : 'Unknown'}
Type: ${content_type}

_AI-powered enhancement by Alyachan API_`
      }, { quoted: msg });
      
      // Cleanup
      fs.unlinkSync(tempPath);
      logger.success('[Remini] Image sent and cleaned up');
      
    } catch (error) {
      logger.error('[Remini] Error:', error);
      
      await sock.sendMessage(chatId, {
        text: `❌ Error enhancing image: ${error.message}\n\nTips:\n- Reply ke gambar yang valid\n- Pastikan gambar tidak rusak\n- Coba lagi dalam beberapa saat`
      }, { quoted: msg });
    }
  }
};
