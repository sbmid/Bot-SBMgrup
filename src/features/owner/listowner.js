/**
 * List Owner Command
 * Show all bot owners
 */

import { getOwners } from '../../config/settings.js';

export const info = {
  name: 'List Owner',
  menu: ['listowner', 'owners'],
  case: ['listowner', 'owners'],
  description: 'Show all bot owners',
  owner: true
};

export default async function handler(context) {
  const { sock, msg } = context;

  try {
    const owners = getOwners();
    
    if (owners.length === 0) {
      return sock.sendMessage(msg.key.remoteJid, {
        text: '[!] Tidak ada owner terdaftar'
      }, { quoted: msg });
    }
    
    let text = `[+] Bot Owners (${owners.length})\n\n`;
    
    owners.forEach((owner, index) => {
      text += `${index + 1}. @${owner}\n`;
    });
    
    await sock.sendMessage(msg.key.remoteJid, {
      text: text,
      mentions: owners.map(o => o + '@s.whatsapp.net')
    }, { quoted: msg });
    
  } catch (error) {
    console.error('[listowner] Error:', error);
    await sock.sendMessage(msg.key.remoteJid, {
      text: '[-] Terjadi error: ' + error.message
    }, { quoted: msg });
  }
}
