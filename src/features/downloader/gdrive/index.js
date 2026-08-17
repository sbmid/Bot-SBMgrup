const axios = require('axios');
const logger = require('../../../utils/logger');

module.exports = {
  name: 'gdrive',
  aliases: ['googledrive', 'drive'],
  category: 'downloader',
  description: 'Download file dari Google Drive',
  usage: '.gdrive <url>',
  
  async execute(sock, msg, args, sessionId) {
    const text = args.join(' ').trim();
    const chatId = msg.key.remoteJid;
    
    if (!text) {
      return await sock.sendMessage(chatId, {
        text: '❌ Masukkan URL Google Drive\n\nContoh: .gdrive https://drive.google.com/file/d/xxxxx/view'
      }, { quoted: msg });
    }
    
    // Validate Google Drive URL
    if (!text.includes('drive.google.com')) {
      return await sock.sendMessage(chatId, {
        text: '❌ URL harus dari Google Drive (drive.google.com)'
      }, { quoted: msg });
    }
    
    try {
      await sock.sendMessage(chatId, {
        text: '⏳ Mengambil informasi file dari Google Drive...'
      }, { quoted: msg });
      
      const apiUrl = `https://api.siputzx.my.id/api/d/gdrive?url=${encodeURIComponent(text)}`;
      const response = await axios.get(apiUrl, {
        timeout: 30000
      });
      
      if (!response.data || !response.data.status) {
        throw new Error('Gagal mengambil data dari API');
      }
      
      const { name, download, link } = response.data.data;
      
      await sock.sendMessage(chatId, {
        text: `📁 *${name}*\n\n⏳ Mengunduh file...`
      }, { quoted: msg });
      
      // Download file
      const fileResponse = await axios.get(download, {
        responseType: 'arraybuffer',
        timeout: 60000,
        maxContentLength: 100 * 1024 * 1024, // 100MB max
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });
      
      const buffer = Buffer.from(fileResponse.data);
      const fileSize = (buffer.length / (1024 * 1024)).toFixed(2);
      
      logger.info(`[GDrive] Downloaded: ${name} (${fileSize} MB)`);
      
      // Determine mimetype from response headers or filename
      let mimetype = fileResponse.headers['content-type'] || 'application/octet-stream';
      const ext = name.split('.').pop().toLowerCase();
      
      // Override mimetype based on extension
      const mimetypeMap = {
        'mp4': 'video/mp4',
        'mkv': 'video/x-matroska',
        'avi': 'video/x-msvideo',
        'mp3': 'audio/mpeg',
        'wav': 'audio/wav',
        'm4a': 'audio/mp4',
        'jpg': 'image/jpeg',
        'jpeg': 'image/jpeg',
        'png': 'image/png',
        'gif': 'image/gif',
        'pdf': 'application/pdf',
        'doc': 'application/msword',
        'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'xls': 'application/vnd.ms-excel',
        'xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'zip': 'application/zip',
        'rar': 'application/x-rar-compressed',
        'apk': 'application/vnd.android.package-archive'
      };
      
      if (mimetypeMap[ext]) {
        mimetype = mimetypeMap[ext];
      }
      
      const caption = `📁 *${name}*\n📦 Size: ${fileSize} MB\n🔗 Source: Google Drive`;
      
      // Send based on type
      if (mimetype.startsWith('image/')) {
        await sock.sendMessage(chatId, {
          image: buffer,
          caption: caption
        }, { quoted: msg });
      } else if (mimetype.startsWith('video/')) {
        await sock.sendMessage(chatId, {
          video: buffer,
          caption: caption,
          mimetype: mimetype
        }, { quoted: msg });
      } else if (mimetype.startsWith('audio/')) {
        await sock.sendMessage(chatId, {
          audio: buffer,
          mimetype: mimetype
        }, { quoted: msg });
      } else {
        await sock.sendMessage(chatId, {
          document: buffer,
          mimetype: mimetype,
          fileName: name,
          caption: caption
        }, { quoted: msg });
      }
      
      logger.success(`[GDrive] Sent to user: ${name}`);
      
    } catch (error) {
      logger.error('[GDrive] Error:', error.message);
      
      let errorMsg = '❌ Gagal mengunduh file dari Google Drive';
      
      if (error.response?.status === 404) {
        errorMsg = '❌ File tidak ditemukan atau link tidak valid';
      } else if (error.response?.status === 403) {
        errorMsg = '❌ File bersifat privat. Pastikan file dapat diakses publik (Anyone with the link)';
      } else if (error.message.includes('timeout')) {
        errorMsg = '❌ Timeout: File terlalu besar atau koneksi lambat';
      } else if (error.message.includes('maxContentLength')) {
        errorMsg = '❌ File terlalu besar (max 100MB)';
      }
      
      await sock.sendMessage(chatId, {
        text: errorMsg
      }, { quoted: msg });
    }
  }
};
