/**
 * Brat Sticker Generator
 * Generate brat-style text sticker
 */

import axios from 'axios';
import { Sticker } from 'wa-sticker-formatter';

export const info = {
  name: 'Brat',
  menu: ['brat'],
  case: ['brat'],
  description: 'Generate brat-style text sticker',
  owner: false
};

export default async function handler(context) {
  const { sock, msg, args } = context;

  if (!args[0]) {
    return sock.sendMessage(msg.key.remoteJid, {
      text: '❌ Text tidak ditemukan!\n\nContoh: brat Hello World'
    }, { quoted: msg });
  }

  const text = args.join(' ');

  try {
    // Call Brat API
    const encodedText = encodeURIComponent(text.trim());
    const apiUrl = `https://api.fromscratch.web.id/v1/api/generate/brat?text=${encodedText}`;

    const { data: response } = await axios.get(apiUrl);

    if (response.status !== 200 || !response.data?.imageUrl) {
      return sock.sendMessage(msg.key.remoteJid, {
        text: '❌ Gagal membuat brat sticker'
      }, { quoted: msg });
    }

    const imageUrl = response.data.imageUrl;

    // Download image
    const { data: imageBuffer } = await axios.get(imageUrl, {
      responseType: 'arraybuffer'
    });

    if (!imageBuffer || imageBuffer.length === 0) {
      return sock.sendMessage(msg.key.remoteJid, {
        text: '❌ Gagal mengunduh gambar'
      }, { quoted: msg });
    }

    // Create sticker
    const sticker = new Sticker(Buffer.from(imageBuffer), {
      pack: 'SBMgrup Bot',
      author: 'Bot WhatsApp',
      type: 'full',
      quality: 50
    });

    const stickerBuffer = await sticker.toBuffer();

    // Send sticker
    await sock.sendMessage(msg.key.remoteJid, {
      sticker: stickerBuffer
    }, { quoted: msg });

  } catch (error) {
    console.error('[brat] Error:', error.message);
    await sock.sendMessage(msg.key.remoteJid, {
      text: '❌ Terjadi error: ' + error.message
    }, { quoted: msg });
  }
}
