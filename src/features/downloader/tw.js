/**
 * Twitter/X Downloader with Fallback
 * Command: tw, twdl, twitter, x
 */

import { tryWithFallback, formatFallbackMessage } from '../../utils/downloader-fallback.js';
import { twitterX2Twitter, twitterVid } from '../../utils/scrapers/twitter.js';

export const info = {
  name: 'Twitter/X Downloader',
  menu: ['tw', 'twdl', 'twitter', 'x'],
  case: ['tw', 'twdl', 'twitter', 'x'],
  description: 'Download video dari Twitter/X',
  owner: false
};

export default async function handler(context) {
  const { sock, msg, args } = context;

  if (!args[0]) {
    return sock.sendMessage(msg.key.remoteJid, {
      text: '[!] URL Twitter/X tidak ditemukan\n\nContoh: tw https://twitter.com/user/status/xxx'
    }, { quoted: msg });
  }

  const url = args[0];
  
  const twRegex = /(twitter\.com|x\.com)\/[^\/]+\/status\/\d+/;
  if (!twRegex.test(url)) {
    return sock.sendMessage(msg.key.remoteJid, {
      text: '[!] URL Twitter/X tidak valid'
    }, { quoted: msg });
  }

  const downloaders = [
    { name: 'X2Twitter', fn: async (url) => await twitterX2Twitter(url) },
    { name: 'TwitterVid', fn: async (url) => await twitterVid(url) }
  ];

  const result = await tryWithFallback(downloaders, context, url);

  if (!result.success) {
    return sock.sendMessage(msg.key.remoteJid, {
      text: formatFallbackMessage(result)
    }, { quoted: msg });
  }

  const data = result.data;
  
  try {
    const bestVideo = data.videos[0];
    const caption = `[+] Twitter/X Download\n\nQuality: ${bestVideo.quality || bestVideo.label}`;

    await sock.sendMessage(msg.key.remoteJid, {
      video: { url: bestVideo.url },
      caption: caption,
      mimetype: 'video/mp4'
    }, { quoted: msg });

  } catch (error) {
    console.error('[tw] Error:', error);
    await sock.sendMessage(msg.key.remoteJid, {
      text: '[-] Gagal mengirim video: ' + error.message
    }, { quoted: msg });
  }
}
