/**
 * YouTube MP3 Downloader with Fallback
 * Command: ytmp3, yta
 * Auto-reload enabled
 */

import { tryWithFallback, formatFallbackMessage } from '../../utils/downloader-fallback.js';
import { ytdlRapidAPI, ytdlSaveTube } from '../../utils/scrapers/youtube.js';

export const info = {
  name: 'YouTube MP3',
  menu: ['ytmp3', 'yta'],
  case: ['ytmp3', 'yta'],
  description: 'Download audio from YouTube',
  owner: false
};

export default async function handler(context) {
  const { sock, msg, args } = context;

  if (!args[0]) {
    return sock.sendMessage(msg.key.remoteJid, {
      text: '[!] URL tidak ditemukan\n\nContoh: ytmp3 https://youtube.com/watch?v=...'
    }, { quoted: msg });
  }

  const url = args[0];
  
  // Validate YouTube URL
  const ytRegex = /(youtube\.com|youtu\.be)\/(watch\?v=|embed\/|v\/|shorts\/)?([a-zA-Z0-9_-]{11})/;
  if (!ytRegex.test(url)) {
    return sock.sendMessage(msg.key.remoteJid, {
      text: '[!] URL YouTube tidak valid'
    }, { quoted: msg });
  }

  // Define downloaders with fallback
  const downloaders = [
    { 
      name: 'RapidAPI', 
      fn: async (url) => await ytdlRapidAPI(url) 
    },
    { 
      name: 'SaveTube', 
      fn: async (url) => await ytdlSaveTube(url) 
    }
  ];

  // Try with fallback
  const result = await tryWithFallback(downloaders, context, url);

  if (!result.success) {
    return sock.sendMessage(msg.key.remoteJid, {
      text: formatFallbackMessage(result)
    }, { quoted: msg });
  }

  // Success - send audio
  const data = result.data;
  
  try {
    const caption = `[+] YouTube MP3 Download\n\n` +
      `Title: ${data.title || 'Unknown'}\n` +
      `Duration: ${data.duration || 'Unknown'}`;

    await sock.sendMessage(msg.key.remoteJid, {
      audio: { url: data.audio },
      mimetype: 'audio/mpeg',
      fileName: `${data.title || 'audio'}.mp3`,
      contextInfo: {
        externalAdReply: {
          title: data.title || 'YouTube Audio',
          body: 'SBMgrup Bot',
          thumbnailUrl: data.thumbnail,
          mediaType: 1,
          renderLargerThumbnail: true
        }
      }
    }, { quoted: msg });

  } catch (error) {
    console.error('[ytmp3] Send error:', error);
    await sock.sendMessage(msg.key.remoteJid, {
      text: '[-] Gagal mengirim audio: ' + error.message
    }, { quoted: msg });
  }
}
