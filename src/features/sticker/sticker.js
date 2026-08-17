/**
 * Sticker Maker
 * Create sticker from image/video
 */

import { downloadMediaMessage } from '@whiskeysockets/baileys';
import { Sticker } from 'wa-sticker-formatter';

export const info = {
  name: 'Sticker',
  menu: ['sticker', 's', 'stiker'],
  case: ['sticker', 's', 'stiker'],
  description: 'Create sticker from image or video',
  owner: false
};

export default async function handler(context) {
  const { sock, msg } = context;

  try {
    // Check for quoted message or current message
    const quotedMsg = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const currentMsg = msg.message;

    let mediaMsg = null;
    let mediaType = null;

    // Check image
    if (quotedMsg?.imageMessage) {
      mediaMsg = quotedMsg.imageMessage;
      mediaType = 'image';
    } else if (currentMsg?.imageMessage) {
      mediaMsg = currentMsg.imageMessage;
      mediaType = 'image';
    }
    // Check video
    else if (quotedMsg?.videoMessage) {
      mediaMsg = quotedMsg.videoMessage;
      mediaType = 'video';
    } else if (currentMsg?.videoMessage) {
      mediaMsg = currentMsg.videoMessage;
      mediaType = 'video';
    }

    if (!mediaMsg) {
      return sock.sendMessage(msg.key.remoteJid, {
        text: '❌ Reply foto/video dengan caption sticker!\n\n⚠️ Video max 5 detik'
      }, { quoted: msg });
    }

    // Check video duration
    if (mediaType === 'video') {
      const seconds = mediaMsg.seconds || 0;
      if (seconds > 5) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: '❌ Durasi video maksimal 5 detik!'
        }, { quoted: msg });
      }
    }

    // Download media
    const buffer = await downloadMediaMessage(
      { message: { [mediaType + 'Message']: mediaMsg } },
      'buffer',
      {}
    );

    // Create sticker
    const sticker = new Sticker(buffer, {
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
    console.error('[sticker] Error:', error);
    await sock.sendMessage(msg.key.remoteJid, {
      text: '❌ Gagal membuat sticker: ' + error.message
    }, { quoted: msg });
  }
}
