/**
 * TikTok Downloader with Fallback
 * Command: tt, tiktok, ttdl
 */

import { tryWithFallback, formatFallbackMessage } from '../../utils/downloader-fallback.js';
import { ttdlSiputzx, ttdlTikwm, ttdlMusicalDown } from '../../utils/scrapers/tiktok.js';
import fs from 'fs';
import path from 'path';
import { downloadFile } from '../../utils/download.js';
import { deleteFile } from '../../utils/cleanup.js';

export const info = {
  name: 'TikTok Downloader',
  menu: ['tt', 'tiktok', 'ttdl'],
  case: ['tt', 'tiktok', 'ttdl'],
  description: 'Download video TikTok tanpa watermark',
  owner: false
};

export default async function handler(context) {
  const { sock, msg, args, prefix, command } = context;

  if (!args[0]) {
    return sock.sendMessage(msg.key.remoteJid, {
      text: '[!] URL TikTok tidak ditemukan\n\nContoh: tt https://vt.tiktok.com/ZSxxx/'
    }, { quoted: msg });
  }

  const url = args[0];
  
  // Validate TikTok URL
  const ttRegex = /(tiktok\.com|vt\.tiktok|vm\.tiktok)/;
  if (!ttRegex.test(url)) {
    return sock.sendMessage(msg.key.remoteJid, {
      text: '[!] URL TikTok tidak valid'
    }, { quoted: msg });
  }

  // Define downloaders with fallback
  const downloaders = [
    { 
      name: 'Siputzx', 
      fn: async (url) => await ttdlSiputzx(url) 
    },
    { 
      name: 'Tikwm', 
      fn: async (url) => await ttdlTikwm(url) 
    },
    { 
      name: 'MusicalDown', 
      fn: async (url) => await ttdlMusicalDown(url) 
    }
  ];

  // Try with fallback
  const result = await tryWithFallback(downloaders, context, url);

  if (!result.success) {
    return sock.sendMessage(msg.key.remoteJid, {
      text: formatFallbackMessage(result)
    }, { quoted: msg });
  }

  // Success - download and send video
  const data = result.data;
  
  try {
    // Download video to temp
    const fileName = `tiktok-${Date.now()}.mp4`;
    const filePath = path.join(process.cwd(), 'temp', fileName);
    
    const downloadResult = await downloadFile(data.videoUrl, filePath, 60000);
    
    if (!downloadResult.success) {
      throw new Error('Download failed: ' + downloadResult.error);
    }

    // Build caption
    const caption = `[+] TikTok Download\n\n` +
      `Author: ${data.author}\n` +
      `Username: @${data.username}\n` +
      `Views: ${formatNumber(data.playCount)}\n` +
      `Likes: ${formatNumber(data.likeCount)}\n` +
      `Comments: ${formatNumber(data.commentCount)}\n` +
      `Shares: ${formatNumber(data.shareCount)}`;


    // Send video
    await sock.sendMessage(msg.key.remoteJid, {
      video: fs.readFileSync(filePath),
      caption: caption,
      mimetype: 'video/mp4'
    }, { quoted: msg });

    // Cleanup
    setTimeout(() => {
      deleteFile(filePath);
    }, 5000);

  } catch (error) {
    console.error('[tt] Send error:', error);
    await sock.sendMessage(msg.key.remoteJid, {
      text: '[-] Gagal mengirim video: ' + error.message
    }, { quoted: msg });
  }
}

// Format number dengan K/M suffix
function formatNumber(num) {
  if (!num || num === '0') return '0';
  
  const n = parseInt(num);
  
  if (isNaN(n)) return num;
  
  if (n >= 1000000) {
    return (n / 1000000).toFixed(1) + 'M';
  } else if (n >= 1000) {
    return (n / 1000).toFixed(1) + 'K';
  } else {
    return n.toString();
  }
}
