/**
 * Instagram Downloader with Fallback
 * Command: ig, igdl, instagram
 */

import { tryWithFallback, formatFallbackMessage } from '../../utils/downloader-fallback.js';
import { igdlSnapinsta, igdlSaveInsta } from '../../utils/scrapers/instagram.js';

export const info = {
  name: 'Instagram Downloader',
  menu: ['ig', 'igdl', 'instagram'],
  case: ['ig', 'igdl', 'instagram'],
  description: 'Download foto/video dari Instagram',
  owner: false
};

export default async function handler(context) {
  const { sock, msg, args } = context;

  if (!args[0]) {
    return sock.sendMessage(msg.key.remoteJid, {
      text: '[!] URL Instagram tidak ditemukan\n\nContoh: ig https://instagram.com/p/xxx/'
    }, { quoted: msg });
  }

  const url = args[0];
  
  const igRegex = /(instagram\.com|instagr\.am)\/(p|reel|tv)\/([a-zA-Z0-9_-]+)/;
  if (!igRegex.test(url)) {
    return sock.sendMessage(msg.key.remoteJid, {
      text: '[!] URL Instagram tidak valid'
    }, { quoted: msg });
  }

  const downloaders = [
    { name: 'Snapinsta', fn: async (url) => await igdlSnapinsta(url) },
    { name: 'SaveInsta', fn: async (url) => await igdlSaveInsta(url) }
  ];

  const result = await tryWithFallback(downloaders, context, url);

  if (!result.success) {
    return sock.sendMessage(msg.key.remoteJid, {
      text: formatFallbackMessage(result)
    }, { quoted: msg });
  }

  const data = result.data;
  
  try {
    const caption = `[+] Instagram Download\n\nType: ${data.type}`;

    if (data.type === 'video') {
      await sock.sendMessage(msg.key.remoteJid, {
        video: { url: data.media[0] },
        caption: caption,
        mimetype: 'video/mp4'
      }, { quoted: msg });
    } else {
      if (data.media.length === 1) {
        await sock.sendMessage(msg.key.remoteJid, {
          image: { url: data.media[0] },
          caption: caption
        }, { quoted: msg });
      } else {
        await sock.sendMessage(msg.key.remoteJid, {
          text: caption + `\n\nTotal: ${data.media.length} images`
        }, { quoted: msg });

        for (let i = 0; i < data.media.length; i++) {
          await sock.sendMessage(msg.key.remoteJid, {
            image: { url: data.media[i] },
            caption: `Image ${i + 1}/${data.media.length}`
          }, { quoted: msg });
        }
      }
    }

  } catch (error) {
    console.error('[ig] Error:', error);
    await sock.sendMessage(msg.key.remoteJid, {
      text: '[-] Gagal mengirim media: ' + error.message
    }, { quoted: msg });
  }
}
