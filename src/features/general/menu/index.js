const { getBotName, getPrefix, getOwners } = require('../../../config/settings');
const { loadCommands } = require('../../../core/command-router');
const logger = require('../../../utils/logger');
const fs = require('fs');
const path = require('path');

const MENU_IMG_PATH = path.join(__dirname, '..', '..', '..', '..', 'data', 'menu-image.jpg');
const CUSTOM_MENU_PATH = path.join(__dirname, '..', '..', '..', '..', 'data', 'custom-menu.txt');

/**
 * Replace tags in menu text
 * @param {string} text - Menu text with tags
 * @param {object} sock - Baileys socket
 * @param {object} msg - Message object
 * @returns {object} - { text: string, mentions: array }
 */
async function replaceTags(text, sock, msg) {
  const chatId = msg.key.remoteJid;
  const isGroup = chatId.endsWith('@g.us');
  const mentions = [];
  
  // Get sender
  let senderJid;
  if (isGroup) {
    senderJid = msg.key.participant;
  } else {
    senderJid = chatId;
  }
  
  // Replace @tag with sender MENTION (not just name)
  if (text.includes('@tag') && senderJid) {
    text = text.replace(/@tag/g, `@${senderJid.split('@')[0]}`);
    mentions.push(senderJid);
  }
  
  // Replace @taggrup with group NAME (text only, not mention - groups can't be mentioned)
  if (text.includes('@taggrup') && isGroup) {
    try {
      const groupMetadata = await sock.groupMetadata(chatId);
      text = text.replace(/@taggrup/g, groupMetadata.subject || 'Group');
      // No mention for group name, just text replacement
    } catch (error) {
      text = text.replace(/@taggrup/g, 'Group');
    }
  }
  
  // Replace @tagadmin with all admin MENTIONS
  if (text.includes('@tagadmin') && isGroup) {
    try {
      const groupMetadata = await sock.groupMetadata(chatId);
      const admins = groupMetadata.participants
        .filter(p => p.admin === 'admin' || p.admin === 'superadmin')
        .map(p => p.id);
      
      if (admins.length > 0) {
        const adminMentions = admins.map(jid => `@${jid.split('@')[0]}`).join(' ');
        text = text.replace(/@tagadmin/g, adminMentions);
        mentions.push(...admins);
      } else {
        text = text.replace(/@tagadmin/g, 'No admins');
      }
    } catch (error) {
      text = text.replace(/@tagadmin/g, 'No admins');
    }
  }
  
  // Replace @tagowner with all owner MENTIONS
  if (text.includes('@tagowner')) {
    const owners = getOwners();
    if (owners && owners.length > 0) {
      const ownerJids = owners.map(num => `${num}@s.whatsapp.net`);
      const ownerMentions = owners.map(num => `@${num}`).join(' ');
      
      text = text.replace(/@tagowner/g, ownerMentions);
      mentions.push(...ownerJids);
    } else {
      text = text.replace(/@tagowner/g, 'No owners configured');
    }
  }
  
  return { text, mentions };
}

/**
 * Menu Command (Public)
 * Tampilkan list command yang tersedia untuk user
 */
module.exports = {
  name: 'menu',
  aliases: ['help', 'commands'],
  category: 'general',
  description: 'Tampilkan menu command bot',
  usage: 'menu',
  ownerOnly: false,
  
  async execute(sock, msg, args) {
    const chatId = msg.key.remoteJid;
    
    try {
      logger.info('Menu: Generating public menu');
      
      const botName = getBotName();
      const commands = loadCommands();
      
      // Check if custom menu exists
      let menuText;
      let useCustomMenu = false;
      
      if (fs.existsSync(CUSTOM_MENU_PATH)) {
        // Use custom menu template
        menuText = fs.readFileSync(CUSTOM_MENU_PATH, 'utf-8');
        useCustomMenu = true;
        logger.info('Menu: Using custom menu template');
      } else {
        // Generate default menu
        // Group commands by category
        const categories = {
          downloader: [],
          general: [],
          sticker: [],
          info: [],
          ai: [],
          games: [],
          owner: []
        };
        
        // Check if sender is owner
        const isGroup = chatId.endsWith('@g.us');
        
        // Get actual sender number
        let sender;
        if (isGroup) {
          sender = msg.key.participant?.split('@')[0] || chatId.split('@')[0];
        } else {
          sender = chatId.split('@')[0];
        }
        
        const { isOwner } = require('../../../config/settings');
        const userIsOwner = isOwner(sender);
        
        for (const cmd of commands) {
          const category = cmd.category || 'general';
          
          // Skip owner commands if not owner
          if (cmd.ownerOnly === true && !userIsOwner) {
            continue;
          }
          
          if (categories[category]) {
            categories[category].push(cmd);
          }
        }
        
        // Build menu text dengan format yang diminta
        menuText = '*' + botName + '*\n\n';
        menuText += 'Halo @tag\n\n';
        menuText += 'Group: @taggrup\n\n';
        
        // Downloader commands
        if (categories.downloader.length > 0) {
          menuText += '╭───❨ Downloader ❩\n';
          for (const cmd of categories.downloader) {
            menuText += '│➤ ' + cmd.name + '\n';
          }
          menuText += '╰─────────❍\n\n';
        }
        
        // Sticker commands
        if (categories.sticker.length > 0) {
          menuText += '╭───❨ Sticker ❩\n';
          for (const cmd of categories.sticker) {
            menuText += '│➤ ' + cmd.name + '\n';
          }
          menuText += '╰─────────❍\n\n';
        }
        
        // Info commands
        if (categories.info.length > 0) {
          menuText += '╭───❨ Info ❩\n';
          for (const cmd of categories.info) {
            menuText += '│➤ ' + cmd.name + '\n';
          }
          menuText += '╰─────────❍\n\n';
        }
        
        // AI commands
        if (categories.ai.length > 0) {
          menuText += '╭───❨ AI ❩\n';
          for (const cmd of categories.ai) {
            menuText += '│➤ ' + cmd.name + '\n';
          }
          menuText += '╰─────────❍\n\n';
        }
        
        // Games commands
        if (categories.games.length > 0) {
          menuText += '╭───❨ Games ❩\n';
          for (const cmd of categories.games) {
            menuText += '│➤ ' + cmd.name + '\n';
          }
          menuText += '╰─────────❍\n\n';
        }
        
        // General commands
        if (categories.general.length > 0) {
          menuText += '╭───❨ General ❩\n';
          for (const cmd of categories.general) {
            menuText += '│➤ ' + cmd.name + '\n';
          }
          menuText += '╰─────────❍\n\n';
        }
        
        // Owner commands (only if user is owner)
        if (userIsOwner && categories.owner.length > 0) {
          menuText += '╭───❨ Owner ❩\n';
          for (const cmd of categories.owner) {
            menuText += '│➤ ' + cmd.name + '\n';
          }
          menuText += '╰─────────❍\n\n';
        }
        
        // Footer
        menuText += '*# Command support prefix dan tanpa prefix*';
      }
      
      // Replace tags (@tag, @tagadmin, @tagowner, @taggrup)
      const { text: finalText, mentions } = await replaceTags(menuText, sock, msg);
      
      // Check if menu image exists
      if (fs.existsSync(MENU_IMG_PATH)) {
        const imageBuffer = fs.readFileSync(MENU_IMG_PATH);
        
        await sock.sendMessage(chatId, {
          image: imageBuffer,
          caption: finalText,
          mentions: mentions
        }, { quoted: msg });
      } else {
        // Send as text only
        await sock.sendMessage(chatId, {
          text: finalText,
          mentions: mentions
        }, { quoted: msg });
      }
      
      logger.success('Menu sent to user');
      
    } catch (error) {
      logger.error('Menu command error:', error);
      await sock.sendMessage(chatId, {
        text: '❌ Error: ' + error.message
      }, { quoted: msg });
    }
  }
};
