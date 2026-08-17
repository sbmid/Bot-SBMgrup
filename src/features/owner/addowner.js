/**
 * Add Owner Command
 * Add new owner via mention
 */

import { addOwner } from '../../config/settings.js';

export const info = {
  name: 'Add Owner',
  menu: ['addowner', 'addown'],
  case: ['addowner', 'addown'],
  description: 'Add new owner',
  owner: true
};

export default async function handler(context) {
  const { sock, msg, args } = context;

  try {
    let targetNumber;
    
    // Extract mentioned user
    const mentionedJid = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid;
    
    if (mentionedJid && mentionedJid.length > 0) {
      targetNumber = mentionedJid[0].split('@')[0];
    } else if (args[0] && args[0].startsWith('@')) {
      targetNumber = args[0].replace('@', '').replace(/[^0-9]/g, '');
    } else {
      return sock.sendMessage(msg.key.remoteJid, {
        text: '[!] Gunakan: addowner @tag\nTag target untuk menambahkan owner'
      }, { quoted: msg });
    }
    
    if (!targetNumber || targetNumber.length < 10) {
      return sock.sendMessage(msg.key.remoteJid, {
        text: '[!] Nomor tidak valid'
      }, { quoted: msg });
    }
    
    // Add owner
    const result = addOwner(targetNumber);
    
    if (result.success) {
      await sock.sendMessage(msg.key.remoteJid, {
        text: `[+] Owner added successfully\n\nNumber: ${targetNumber}`
      }, { quoted: msg });
    } else {
      await sock.sendMessage(msg.key.remoteJid, {
        text: `[!] ${result.message}`
      }, { quoted: msg });
    }
    
  } catch (error) {
    console.error('[addowner] Error:', error);
    await sock.sendMessage(msg.key.remoteJid, {
      text: '[-] Terjadi error: ' + error.message
    }, { quoted: msg });
  }
}
