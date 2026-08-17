/**
 * SBMgrup Bot Command
 * Command: menu
 * Category: general
 */

import { getBotName, getPrefix } from '../../config/settings.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const info = {
  name: 'Menu Command',
  menu: ['menu'],
  case: ['menu', 'help', 'commands'],
  description: 'Show bot command list',
  hidden: false,
  
  owner: false,
  premium: false,
  group: false,
  private: false,
  admin: false,
  botAdmin: false,
  
  allowPrivate: true,
};

export default async function handler(context) {
  const { sock, msg } = context;
  
  const botName = getBotName();
  const prefix = getPrefix();
  
  // Path ke custom menu dan image
  const customMenuPath = path.join(process.cwd(), 'data', 'custom-menu.txt');
  const menuImagePath = path.join(process.cwd(), 'data', 'menu-image.jpg');
  
  let menuText = `${botName}

Commands:
${prefix}ping - Check response time
${prefix}menu - Show this menu
${prefix}testbutton - Test rich messages
${prefix}eval - Execute code (owner)

More commands coming soon...`;
  
  // Coba baca custom menu kalau ada
  if (fs.existsSync(customMenuPath)) {
    try {
      menuText = fs.readFileSync(customMenuPath, 'utf-8');
      
      // Replace @tag dengan mention (kalau ada)
      const sender = msg.key.participant || msg.key.remoteJid;
      const senderNumber = sender.split('@')[0];
      menuText = menuText.replace('@tag', `@${senderNumber}`);
      
    } catch (error) {
      console.log('[menu] Error reading custom-menu.txt:', error.message);
    }
  }
  
  // Kirim dengan gambar kalau ada menu-image.jpg
  if (fs.existsSync(menuImagePath)) {
    try {
      await sock.sendMessage(msg.key.remoteJid, {
        image: fs.readFileSync(menuImagePath),
        caption: menuText,
        mentions: [msg.key.participant || msg.key.remoteJid]
      }, { quoted: msg });
      
      return;
    } catch (error) {
      console.log('[menu] Error sending with image:', error.message);
    }
  }
  
  // Fallback: kirim text only
  await sock.sendMessage(msg.key.remoteJid, {
    text: menuText,
    mentions: [msg.key.participant || msg.key.remoteJid]
  }, { quoted: msg });
}
