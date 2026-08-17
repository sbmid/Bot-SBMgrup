/**
 * Emoji Mix
 * Mix two emojis into one sticker
 */

import axios from 'axios';
import { Sticker } from 'wa-sticker-formatter';

export const info = {
  name: 'Emoji Mix',
  menu: ['emojimix', 'mix'],
  case: ['emojimix', 'mix'],
  description: 'Mix two emojis into one sticker',
  owner: false
};

export default async function handler(context) {
  const { sock, msg, args } = context;

  if (!args[0]) {
    return sock.sendMessage(msg.key.remoteJid, {
      text: '❌ Format salah!\n\n*Cara pakai:*\nemojimix 😁😆'
    }, { quoted: msg });
  }

  try {
    // Parse emojis
    const input = args.join('').replace(/\+/g, '').replace(/\s/g, '');
    const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' });
    const emojis = Array.from(segmenter.segment(input)).map((s) => s.segment);

    if (emojis.length < 2) {
      return sock.sendMessage(msg.key.remoteJid, {
        text: '❌ Masukkan minimal 2 emoji!\n\n*Contoh:* emojimix 😁😆'
      }, { quoted: msg });
    }

    const emoji1 = emojis[0];
    const emoji2 = emojis[1];

    // Call API
    const apiUrl = `https://shiny-beta.vercel.app/tools/emojimix?emoji1=${encodeURIComponent(emoji1)}&emoji2=${encodeURIComponent(emoji2)}`;
    
    const response = await axios.get(apiUrl, {
      responseType: 'arraybuffer',
      timeout: 10000
    });

    let imageBuffer = Buffer.from(response.data);

    // If response is JSON, extract image URL
    if (response.headers['content-type']?.includes('application/json')) {
      const json = JSON.parse(imageBuffer.toString());
      const imageUrl = json.result || json.url || json.data;
      
      if (!imageUrl) {
        throw new Error('Kombinasi emoji tidak didukung');
      }

      const imgResponse = await axios.get(imageUrl, {
        responseType: 'arraybuffer'
      });
      imageBuffer = Buffer.from(imgResponse.data);
    }

    // Create sticker
    const sticker = new Sticker(imageBuffer, {
      pack: 'SBMgrup Bot',
      author: 'Bot WhatsApp',
      type: 'full',
      quality: 50,
      categories: [emoji1, emoji2]
    });

    const stickerBuffer = await sticker.toBuffer();

    // Send sticker
    await sock.sendMessage(msg.key.remoteJid, {
      sticker: stickerBuffer
    }, { quoted: msg });

  } catch (error) {
    console.error('[emojimix] Error:', error.message);
    
    if (error.response?.status === 404 || error.message.includes('tidak didukung')) {
      await sock.sendMessage(msg.key.remoteJid, {
        text: `❌ Kombinasi emoji ini belum tersedia. Coba kombinasi lain!`
      }, { quoted: msg });
    } else {
      await sock.sendMessage(msg.key.remoteJid, {
        text: '❌ Gagal membuat emojimix: ' + error.message
      }, { quoted: msg });
    }
  }
}
