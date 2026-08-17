const axios = require('axios');
const { downloadContentFromMessage } = require('@teamolduser/baileys');
const fs = require('fs');
const path = require('path');
const config = require('../../../../config/config.json');
const logger = require('../../../utils/logger');

/**
 * Upscale Command - Upscale image resolution
 * Usage: .upscale <reply to image>
 */
module.exports = {
  name: 'upscale',
  aliases: ['ups', 'scale'],
  category: 'tools',
  description: 'Upscale image resolution',
  usage: 'upscale <reply to image>',
  
  async execute(sock, msg, args) {
    const chatId = msg.key.remoteJid;
    
    try {
      // Check if replying to image
      const quotedMsg = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      const hasImage = quotedMsg?.imageMessage;
      
      if (!hasImage) {
        return await sock.sendMessage(chatId, {
          text: 'Reply ke gambar yang ingin di-upscale!\n\nContoh: Reply gambar lalu ketik .upscale'
        }, { quoted: msg });
      }
      
      logger.info('[Upscale] Processing image upscaling...');
      
      await sock.sendMessage(chatId, {
        text: '⏳ Upscaling image resolution...\n\nProcessing with AI...'
      }, { quoted: msg });
      
      // Download image from quoted message
      const stream = await downloadContentFromMessage(quotedMsg.imageMessage, 'image');
      const tempPath = path.join(__dirname, '../../../../temp', `upscale_input_${Date.now()}.jpg`);
      const writer = fs.createWriteStream(tempPath);
      
      for await (const chunk of stream) {
        writer.write(chunk);
      }
      
      writer.end();
      await new Promise((resolve) => writer.on('finish', resolve));
      
      logger.info('[Upscale] Image downloaded, uploading...');
      
      // Upload to catbox
      const imageBuffer = fs.readFileSync(tempPath);
      const formData = new FormData();
      formData.append('reqtype', 'fileupload');
      formData.append('fileToUpload', new Blob([imageBuffer]), 'image.jpg');
      
      const uploadResponse = await axios.post('https://catbox.moe/user/api.php', formData, {
        headers: formData.headers || {}
      });
      
      const imageUrl = uploadResponse.data.trim();
      logger.info(`[Upscale] Image uploaded: ${imageUrl}`);
      
      // Call alyachan API (same endpoint, different command name)
      const apiKey = config.apiKeys.alyachan;
      const response = await axios.get('https://api.alyachan.dev/api/tools/remini', {
        params: {
          image_url: imageUrl
        },
        headers: {
          'Authorization': `Bearer ${apiKey}`
        },
        timeout: 60000
      });
      
      if (!response.data.status) {
        throw new Error('API returned error status');
      }
      
      const resultUrl = response.data.data.url;
      const { width, height, file_size, content_type } = response.data.data;
      
      // Calculate upscale ratio
      const originalWidth = quotedMsg.imageMessage.width || 0;
      const originalHeight = quotedMsg.imageMessage.height || 0;
      const ratio = originalWidth > 0 ? (width / originalWidth).toFixed(2) : '?';
      
      logger.success(`[Upscale] Upscaling complete: ${resultUrl}`);
      
      // Send upscaled image
      await sock.sendMessage(chatId, {
        image: { url: resultUrl },
        caption: `📈 *Image Upscaled*

*Original:*
${originalWidth}x${originalHeight}

*Upscaled:*
${width}x${height}
Ratio: ${ratio}x
Size: ${file_size ? (file_size / 1024 / 1024).toFixed(2) + ' MB' : 'Unknown'}
Format: ${content_type}

_AI-powered upscaling by Alyachan API_`
      }, { quoted: msg });
      
      // Cleanup
      fs.unlinkSync(tempPath);
      logger.success('[Upscale] Image sent and cleaned up');
      
    } catch (error) {
      logger.error('[Upscale] Error:', error);
      
      await sock.sendMessage(chatId, {
        text: `❌ Error upscaling image: ${error.message}\n\nPastikan:\n- Reply ke gambar\n- Gambar tidak terlalu besar (max 10MB)\n- Format valid (JPG/PNG/WEBP)`
      }, { quoted: msg });
    }
  }
};
