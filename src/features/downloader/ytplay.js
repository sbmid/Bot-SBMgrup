/**
 * YouTube Play (Search + Download)
 * Command: play, ytplay
 */

import { ytplay } from '../../utils/scrapers/youtube.js';

export const info = {
  name: 'YouTube Play',
  menu: ['play', 'ytplay'],
  case: ['play', 'ytplay'],
  description: 'Search and download audio from YouTube',
  owner: false
};

export default async function handler(context) {
  const { sock, msg, args } = context;

  if (!args[0]) {
    return sock.sendMessage(msg.key.remoteJid, {
      text: '[!] Query tidak ditemukan\n\nContoh: play Alan Walker Faded'
    }, { quoted: msg });
  }

  const query = args.join(' ');

  try {
    const result = await ytplay(query);

    if (!result.success) {
      return sock.sendMessage(msg.key.remoteJid, {
        text: '[-] Pencarian gagal: ' + result.error
      }, { quoted: msg });
    }

    const data = result.data;

    const caption = `[+] YouTube Play\n\n` +
      `Title: ${data.title}\n` +
      `Channel: ${data.channel}\n` +
      `Views: ${data.views}\n` +
      `Duration: ${data.duration || 'Unknown'}\n` +
      `URL: ${data.url}`;

    await sock.sendMessage(msg.key.remoteJid, {
      audio: { url: data.audio },
      mimetype: 'audio/mpeg',
      fileName: `${data.title}.mp3`,
      contextInfo: {
        externalAdReply: {
          title: data.title,
          body: data.channel,
          thumbnailUrl: data.thumbnail,
          mediaType: 1,
          renderLargerThumbnail: true,
          sourceUrl: data.url
        }
      }
    }, { quoted: msg });

  } catch (error) {
    console.error('[ytplay] Error:', error);
    await sock.sendMessage(msg.key.remoteJid, {
      text: '[-] Terjadi kesalahan: ' + error.message
    }, { quoted: msg });
  }
}
