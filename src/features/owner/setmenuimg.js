/**
 * Set Menu Image Command
 * Set custom menu image (reply to image)
 */

import { downloadMediaMessage } from '@whiskeysockets/baileys';
import fs from 'fs';
import path from 'path';

export const info = {
  name: 'Set Menu Image',
  menu: ['setmenuimg', 'setmenu'],
  case: ['setmenuimg', 'setmenu'],
  description: 'Set custom menu image (reply to image)',
  owner: true
};

export default async function handler(context) {
  const { sock, msg } = context;

  try {
    // Check if replying to image
    const quotedMsg = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const imageMsg = quotedMsg?.imageMessage;
    
    if (!imageMsg) {
      return sock.sendMessage(msg.key.remoteJid, {
        text: '[!] Reply image untuk set menu image'
      }, { quoted: msg });
    }
    
    // Download image
    const buffer = await downloadMediaMessage(
      { message: { imageMessage: imageMsg } },
      'buffer',
      {}
    );
    
    // Save to data folder
    const menuImgPath = path.join(process.cwd(), 'data', 'menu-image.jpg');
    fs.writeFileSync(menuImgPath, buffer);
    
    await sock.sendMessage(msg.key.remoteJid, {
      text: '[+] Menu image updated successfully'
    }, { quoted: msg });
    
  } catch (error) {
    console.error('[setmenuimg] Error:', error);
    await sock.sendMessage(msg.key.remoteJid, {
      text: '[-] Terjadi error: ' + error.message
    }, { quoted: msg });
  }
}
