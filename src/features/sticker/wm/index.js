const sharp = require('sharp');
const path = require('path');
const { downloadContentFromMessage } = require('@teamolduser/baileys');
const { deleteFile } = require('../../../utils/cleanup');
const logger = require('../../../utils/logger');
const fs = require('fs');

/**
 * WM (Watermark) Command
 * Add watermark to sticker (reply to image/sticker)
 */
module.exports = {
  name: 'wm',
  aliases: [],
  category: 'sticker',
  description: 'Tambah watermark ke sticker (reply image/sticker)',
  usage: 'wm <pack|author> atau wm <pack>|<author>',
  ownerOnly: false,
  
  async execute(sock, msg, args) {
    const chatId = msg.key.remoteJid;
    
    try {
      // Check if replying to image/sticker
      const quotedMessage = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      
      if (!quotedMessage) {
        await sock.sendMessage(chatId, {
          text: '❌ Reply ke image atau sticker!\n\nContoh:\n- wm Adit|Bot\n- wm Adit\n- wm |Bot'
        }, { quoted: msg });
        return;
      }
      
      // Check if quoted message is image or sticker
      const isImage = quotedMessage.imageMessage;
      const isSticker = quotedMessage.stickerMessage;
      
      if (!isImage && !isSticker) {
        await sock.sendMessage(chatId, {
          text: '❌ Reply ke image atau sticker saja!'
        }, { quoted: msg });
        return;
      }
      
      // Parse watermark text
      let packname = 'Sticker';
      let author = 'Bot';
      
      if (args.length > 0) {
        const text = args.join(' ');
        
        if (text.includes('|')) {
          const parts = text.split('|');
          packname = parts[0].trim() || 'Sticker';
          author = parts[1].trim() || 'Bot';
        } else {
          packname = text.trim();
        }
      }
      
      logger.info('WM: Creating sticker with watermark - ' + packname + ' | ' + author);
      
      // Download image/sticker
      const mediaMessage = isImage ? quotedMessage.imageMessage : quotedMessage.stickerMessage;
      
      let buffer;
      try {
        const stream = await downloadContentFromMessage(mediaMessage, isImage ? 'image' : 'sticker');
        const chunks = [];
        
        for await (const chunk of stream) {
          chunks.push(chunk);
        }
        
        buffer = Buffer.concat(chunks);
        logger.success('WM: Media downloaded, size: ' + buffer.length + ' bytes');
      } catch (downloadError) {
        logger.error('WM: Download error:', downloadError.message);
        await sock.sendMessage(chatId, {
          text: '❌ Gagal download media: ' + downloadError.message
        });
        return;
      }
      
      // Save to temp
      const tempInput = path.join(process.cwd(), 'temp', 'wm-input-' + Date.now() + '.png');
      fs.writeFileSync(tempInput, buffer);
      
      logger.info('WM: Media saved to ' + tempInput);
      
      // Convert to WebP sticker with sharp
      const stickerPath = tempInput.replace('.png', '.webp');
      
      try {
        await sharp(tempInput)
          .resize(512, 512, {
            fit: 'contain',
            background: { r: 0, g: 0, b: 0, alpha: 0 }
          })
          .webp({ quality: 100 })
          .toFile(stickerPath);
        
        logger.success('WM: Converted to sticker - ' + stickerPath);
      } catch (convertError) {
        logger.error('WM: Conversion error:', convertError.message);
        await sock.sendMessage(chatId, {
          text: '❌ Gagal convert ke sticker: ' + convertError.message
        });
        
        deleteFile(tempInput);
        return;
      }
      
      // Send sticker with metadata (watermark)
      try {
        await sock.sendMessage(chatId, {
          sticker: fs.readFileSync(stickerPath),
          mimetype: 'image/webp',
          packname: packname,
          author: author
        }, { quoted: msg });
        
        logger.success('WM: Sticker sent with watermark');
        
      } catch (sendError) {
        logger.error('WM: Send error:', sendError.message);
        await sock.sendMessage(chatId, {
          text: '❌ Gagal mengirim sticker: ' + sendError.message
        });
      }
      
      // Cleanup
      setTimeout(() => {
        deleteFile(tempInput);
        deleteFile(stickerPath);
      }, 5000);
      
    } catch (error) {
      logger.error('WM command error:', error);
      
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
