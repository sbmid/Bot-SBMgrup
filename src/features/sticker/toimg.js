/**
 * Sticker to Image
 * Convert sticker to image
 */

import { downloadMediaMessage } from '@whiskeysockets/baileys';
import { spawn } from 'child_process';

export const info = {
  name: 'To Image',
  menu: ['toimg', 'toimage'],
  case: ['toimg', 'toimage'],
  description: 'Convert sticker to image',
  owner: false
};

export default async function handler(context) {
  const { sock, msg } = context;

  try {
    // Check for quoted sticker
    const quotedMsg = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;

    if (!quotedMsg?.stickerMessage) {
      return sock.sendMessage(msg.key.remoteJid, {
        text: '❌ Reply sticker dengan command toimg!'
      }, { quoted: msg });
    }

    // Download sticker
    const buffer = await downloadMediaMessage(
      { message: { stickerMessage: quotedMsg.stickerMessage } },
      'buffer',
      {}
    );

    // Convert sticker to PNG using ffmpeg
    const imageBuffer = await new Promise((resolve, reject) => {
      const proc = spawn('ffmpeg', [
        '-i', 'pipe:0',
        '-vcodec', 'png',
        '-f', 'image2pipe',
        '-vframes', '1',
        'pipe:1',
      ]);

      const chunks = [];

      proc.stdout.on('data', (chunk) => {
        chunks.push(chunk);
      });

      proc.stderr.on('data', (data) => {
        console.error('[toimg] FFmpeg:', data.toString());
      });

      proc.on('close', (code) => {
        if (code !== 0) {
          reject(new Error(`FFmpeg exited with code ${code}`));
        } else {
          const result = Buffer.concat(chunks);
          if (result.length === 0) {
            reject(new Error('Conversion failed - empty output'));
          } else {
            resolve(result);
          }
        }
      });

      proc.on('error', (err) => {
        reject(err);
      });

      proc.stdin.write(buffer);
      proc.stdin.end();
    });

    // Send image
    await sock.sendMessage(msg.key.remoteJid, {
      image: imageBuffer,
      caption: '✅ Sticker berhasil diubah menjadi gambar'
    }, { quoted: msg });

  } catch (error) {
    console.error('[toimg] Error:', error);
    await sock.sendMessage(msg.key.remoteJid, {
      text: '❌ Gagal convert sticker: ' + error.message
    }, { quoted: msg });
  }
}
