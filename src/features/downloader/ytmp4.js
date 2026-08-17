/**
 * YouTube MP4 Downloader with Fallback
 * Command: ytmp4, ytv
 */

import { tryWithFallback, formatFallbackMessage } from '../../utils/downloader-fallback.js';
import { ytdlRapidAPI, ytdlSaveTube } from '../../utils/scrapers/youtube.js';

export const info = {
  name: 'YouTube MP4',
  menu: ['ytmp4', 'ytv'],
  case: ['ytmp4', 'ytv'],
  description: 'Download video from YouTube',
  owner: false
};

export default async function handler(context) {
  const { sock, msg, args } = context;

  if (!args[0]) {
    return sock.sendMessage(msg.key.remoteJid, {
      text: '[!] URL tidak ditemukan\n\nContoh: ytmp4 https://youtube.com/watch?v=...'
    }, { quoted: msg });
  }

  const url = args[0];
  
  const ytRegex = /(youtube\.com|youtu\.be)\/(watch\?v=|embed\/|v\/|shorts\/)?([a-zA-Z0-9_-]{11})/;
  if (!ytRegex.test(url)) {
    return sock.sendMessage(msg.key.remoteJid, {
      text: '[!] URL YouTube tidak valid'
    }, { quoted: msg });
  }

  const downloaders = [
    { name: 'RapidAPI', fn: async (url) => await ytdlRapidAPI(url) },
    { name: 'SaveTube', fn: async (url) => await ytdlSaveTube(url) }
  ];

  const result = await tryWithFallback(downloaders, context, url);

  if (!result.success) {
    return sock.sendMessage(msg.key.remoteJid, {
      text: formatFallbackMessage(result)
    }, { quoted: msg });
  }

  const data = result.data;
  
  try {
    const caption = `[+] YouTube MP4 Download\n\n` +
      `Title: ${data.title || 'Unknown'}\n` +
      `Duration: ${data.duration || 'Unknown'}`;

    await sock.sendMessage(msg.key.remoteJid, {
      video: { url: data.video },
      caption: caption,
      mimetype: 'video/mp4',
      fileName: `${data.title || 'video'}.mp4`
    }, { quoted: msg });

  } catch (error) {
    console.error('[ytmp4] Error:', error);
    await sock.sendMessage(msg.key.remoteJid, {
      text: '[-] Gagal mengirim video: ' + error.message
    }, { quoted: msg });
  }
}
