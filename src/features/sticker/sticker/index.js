const sharp = require('sharp');
const path = require('path');
const { downloadContentFromMessage } = require('@teamolduser/baileys');
const { deleteFile } = require('../../../utils/cleanup');
const logger = require('../../../utils/logger');
const fs = require('fs');
const { exec } = require('child_process');
const { promisify } = require('util');
const execPromise = promisify(exec);

/**
 * Sticker Command
 * Convert image atau video ke sticker (reply media)
 */
module.exports = {
  name: 'sticker',
  aliases: ['s', 'stiker'],
  category: 'sticker',
  description: 'Convert image/video ke sticker (reply media)',
  usage: 'sticker [reply to image/video]',
  ownerOnly: false,
  
  async execute(sock, msg, args) {
    const chatId = msg.key.remoteJid;
    
    try {
      // Check if replying to media
      const quotedMessage = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      
      if (!quotedMessage) {
        await sock.sendMessage(chatId, {
          text: '*Sticker Converter*\n\n' +
                'Cara Pakai:\n' +
                'Reply image atau video, lalu ketik: sticker\n\n' +
                'Support: JPG, PNG, WebP, MP4, GIF\n' +
                'Video max 10 detik'
        }, { quoted: msg });
        return;
      }
      
      // Check media type
      const isImage = quotedMessage.imageMessage;
      const isVideo = quotedMessage.videoMessage;
      const isSticker = quotedMessage.stickerMessage;
      
      if (!isImage && !isVideo && !isSticker) {
        await sock.sendMessage(chatId, {
          text: 'Reply ke image, video, atau sticker saja!'
        }, { quoted: msg });
        return;
      }
      
      logger.info('Sticker: Converting ' + (isImage ? 'image' : isVideo ? 'video' : 'sticker') + ' to sticker');
      
      // Download media
      const mediaMessage = isImage ? quotedMessage.imageMessage : 
                          isVideo ? quotedMessage.videoMessage : 
                          quotedMessage.stickerMessage;
      
      let buffer;
      try {
        const stream = await downloadContentFromMessage(mediaMessage, isImage ? 'image' : isVideo ? 'video' : 'sticker');
        const chunks = [];
        
        for await (const chunk of stream) {
          chunks.push(chunk);
        }
        
        buffer = Buffer.concat(chunks);
        logger.success('Sticker: Media downloaded, size: ' + buffer.length + ' bytes');
      } catch (downloadError) {
        logger.error('Sticker: Download error:', downloadError.message);
        await sock.sendMessage(chatId, {
          text: 'Gagal download media: ' + downloadError.message
        });
        return;
      }
      
      // Save to temp
      const tempInput = path.join(process.cwd(), 'temp', 'sticker-input-' + Date.now() + (isVideo ? '.mp4' : '.png'));
      fs.writeFileSync(tempInput, buffer);
      
      logger.info('Sticker: Media saved to ' + tempInput);
      
      const stickerPath = tempInput.replace(isVideo ? '.mp4' : '.png', '.webp');
      
      try {
        if (isVideo) {
          // Convert video to animated sticker with FFmpeg
          logger.info('Sticker: Converting video with FFmpeg...');
          
          const ffmpegCmd = `ffmpeg -i "${tempInput}" -vf "scale=512:512:force_original_aspect_ratio=decrease,fps=15,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=#00000000" -c:v libwebp -lossless 0 -compression_level 6 -q:v 50 -loop 0 -preset default -an -vsync 0 -t 10 "${stickerPath}"`;
          
          await execPromise(ffmpegCmd);
          logger.success('Sticker: Video converted to animated sticker');
        } else {
          // Convert image to static sticker with sharp
          logger.info('Sticker: Converting image with Sharp...');
          
          await sharp(tempInput)
            .resize(512, 512, {
              fit: 'contain',
              background: { r: 0, g: 0, b: 0, alpha: 0 }
            })
            .webp({ quality: 100 })
            .toFile(stickerPath);
          
          logger.success('Sticker: Image converted to sticker');
        }
      } catch (convertError) {
        logger.error('Sticker: Conversion error:', convertError.message);
        await sock.sendMessage(chatId, {
          text: 'Gagal convert ke sticker: ' + convertError.message + '\n\n' +
                (isVideo ? 'Pastikan FFmpeg sudah terinstall!' : '')
        });
        
        deleteFile(tempInput);
        return;
      }
      
      // Check file size
      const stats = fs.statSync(stickerPath);
      const fileSizeKB = stats.size / 1024;
      
      if (fileSizeKB > 1024) { // WhatsApp limit ~1MB for stickers
        await sock.sendMessage(chatId, {
          text: 'Sticker terlalu besar!\n\n' +
                'Size: ' + fileSizeKB.toFixed(2) + ' KB\n' +
                'Max: 1024 KB\n\n' +
                'Gunakan video/gambar yang lebih kecil'
        });
        
        deleteFile(tempInput);
        deleteFile(stickerPath);
        return;
      }
      
      // Send sticker
      try {
        await sock.sendMessage(chatId, {
          sticker: fs.readFileSync(stickerPath),
          mimetype: 'image/webp'
        }, { quoted: msg });
        
        logger.success('Sticker: Sent successfully');
        
      } catch (sendError) {
        logger.error('Sticker: Send error:', sendError.message);
        await sock.sendMessage(chatId, {
          text: 'Gagal mengirim sticker: ' + sendError.message
        });
      }
      
      // Cleanup
      setTimeout(() => {
        deleteFile(tempInput);
        deleteFile(stickerPath);
      }, 5000);
      
    } catch (error) {
      logger.error('Sticker command error:', error);
      
      try {
        await sock.sendMessage(chatId, {
          text: 'Terjadi error: ' + error.message
        });
      } catch (e) {
        logger.error('Error sending error message:', e);
      }
    }
  }
};
