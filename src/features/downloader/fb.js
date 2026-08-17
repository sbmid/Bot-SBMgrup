/**
 * Facebook Downloader with Fallback
 * Command: fb, fbdl, facebook
 */

import { tryWithFallback, formatFallbackMessage } from '../../utils/downloader-fallback.js';
import { fbdlFDownloader, fbdlSaveFrom } from '../../utils/scrapers/facebook.js';

export const info = {
  name: 'Facebook Downloader',
  menu: ['fb', 'fbdl', 'facebook'],
  case: ['fb', 'fbdl', 'facebook'],
  description: 'Download video dari Facebook',
  owner: false
};

export default async function handler(context) {
  const { sock, msg, args } = context;

  if (!args[0]) {
    return sock.sendMessage(msg.key.remoteJid, {
      text: '[!] URL Facebook tidak ditemukan\n\nContoh: fb https://facebook.com/watch?v=xxx'
    }, { quoted: msg });
  }

  const url = args[0];
  
  const fbRegex = /(facebook\.com|fb\.watch)\/(watch|reel|video|story)/;
  if (!fbRegex.test(url) && !url.includes('fb.watch')) {
    return sock.sendMessage(msg.key.remoteJid, {
      text: '[!] URL Facebook tidak valid'
    }, { quoted: msg });
  }

  const downloaders = [
    { name: 'FDownloader', fn: async (url) => await fbdlFDownloader(url) },
    { name: 'SaveFrom', fn: async (url) => await fbdlSaveFrom(url) }
  ];

  const result = await tryWithFallback(downloaders, context, url);

  if (!result.success) {
    return sock.sendMessage(msg.key.remoteJid, {
      text: formatFallbackMessage(result)
    }, { quoted: msg });
  }

  const data = result.data;
  
  try {
    const hdVideo = data.videos.find(v => v.quality === '720p') || data.videos[0];
    const caption = `[+] Facebook Download\n\nQuality: ${hdVideo.quality}`;

    await sock.sendMessage(msg.key.remoteJid, {
      video: { url: hdVideo.url },
      caption: caption,
      mimetype: 'video/mp4'
    }, { quoted: msg });

  } catch (error) {
    console.error('[fb] Error:', error);
    await sock.sendMessage(msg.key.remoteJid, {
      text: '[-] Gagal mengirim video: ' + error.message
    }, { quoted: msg });
  }
}
