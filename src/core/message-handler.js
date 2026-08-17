import { parseCommand, routeCommand, isBotResponding } from './command-router.js';
import { getSettings, isOwner } from '../config/settings.js';
import { jidNormalizedUser } from '@whiskeysockets/baileys';
import botCoordinator from './bot-coordinator.js';
import { trackMessage, trackCommand } from '../utils/stats-tracker.js';

/**
 * Handle single message (for multi-session support)
 */
export async function handleMessage(sock, msg, sessionId = 'default') {
  try {
    // Normalize JID (handles LID → JID conversion automatically)
    const normalizedJid = jidNormalizedUser(msg.key.remoteJid);
    
    // Debug: log message key
    console.log(`[${sessionId}] Processing message from: ${normalizedJid}, fromMe: ${msg.key.fromMe}`);
    
    // Skip jika message dari bot sendiri
    if (msg.key.fromMe) {
      console.log(`[${sessionId}] Skipping fromMe message`);
      return;
    }
    
    // Track message
    trackMessage();
    
    // Check if in group and if bot should be muted
    const isGroup = normalizedJid.endsWith('@g.us');
    if (isGroup && sock.user) {
      const botPhone = sock.user.id.split(':')[0];
      
      console.log(`[${sessionId}] Bot phone: ${botPhone}, Group: ${normalizedJid}`);
      
      // Check if bot is muted in this group
      if (botCoordinator.isBotMuted(botPhone, normalizedJid)) {
        console.log(`[${sessionId}] Bot is muted in this group (secondary bot detected)`);
        return;
      }
      
      console.log(`[${sessionId}] Bot is active in this group (primary or only bot)`);
    } else if (!isGroup) {
      console.log(`[${sessionId}] Private chat - bot will respond`);
    }
    
    // Get message type
    const messageType = Object.keys(msg.message || {})[0];
    console.log(`[${sessionId}] Message type: ${messageType}`);
    
    // DEBUG: Log full message structure for non-standard types
    if (messageType && !['conversation', 'extendedTextMessage', 'imageMessage', 'videoMessage', 'audioMessage', 'documentMessage', 'stickerMessage'].includes(messageType)) {
      console.log(`[${sessionId}] DEBUG: Full message keys:`, Object.keys(msg.message));
    }
    
    if (!messageType) {
      console.log(`[${sessionId}] No message type`);
      return;
    }
    
    // Check for button response (multiple types)
    if (messageType === 'interactiveResponseMessage') {
      const response = msg.message.interactiveResponseMessage;
      const nativeFlowResponse = response?.nativeFlowResponseMessage;
      
      if (nativeFlowResponse) {
        const paramsJson = nativeFlowResponse.paramsJson;
        if (paramsJson) {
          try {
            const params = JSON.parse(paramsJson);
            const callbackId = params.id;
            
            console.log(`[${sessionId}] Button callback: ${callbackId}`);
            
            // Route to callback handler
            await routeCommand(sock, msg, { isCallback: true, callbackId }, sessionId);
            console.log(`[${sessionId}] Callback executed\n`);
          } catch (e) {
            console.error(`[${sessionId}] Error parsing button params:`, e);
          }
        }
      }
      return;
    }
    
    // Also check for templateButtonReplyMessage (legacy/alternative)
    if (messageType === 'templateButtonReplyMessage') {
      const buttonReply = msg.message.templateButtonReplyMessage;
      const callbackId = buttonReply?.selectedId;
      
      console.log(`[${sessionId}] Template button reply detected, selectedId: ${callbackId}`);
      
      if (callbackId) {
        console.log(`[${sessionId}] Template button callback: ${callbackId}`);
        
        await routeCommand(sock, msg, { isCallback: true, callbackId }, sessionId);
        console.log(`[${sessionId}] Callback executed\n`);
        return;
      } else {
        console.log(`[${sessionId}] No selectedId in templateButtonReplyMessage`);
      }
    }
    
    // Check for listResponseMessage (single_select response)
    if (messageType === 'listResponseMessage') {
      const listResponse = msg.message.listResponseMessage;
      const callbackId = listResponse?.singleSelectReply?.selectedRowId;
      
      console.log(`[${sessionId}] 📋 List response detected, selectedRowId: ${callbackId}`);
      
      if (callbackId) {
        console.log(`[${sessionId}] 📋 List callback: ${callbackId}`);
        
        await routeCommand(sock, msg, { isCallback: true, callbackId }, sessionId);
        console.log(`[${sessionId}] Callback executed\n`);
        return;
      } else {
        console.log(`[${sessionId}] No selectedRowId in listResponseMessage`);
      }
    }
    
    // Extract text content
    let textMessage = '';
    
    if (messageType === 'conversation') {
      textMessage = msg.message.conversation;
    } else if (messageType === 'extendedTextMessage') {
      textMessage = msg.message.extendedTextMessage.text;
    } else {
      // Bukan text message, skip
      console.log(`[${sessionId}] Non-text message: ${messageType}`);
      return;
    }
    
    console.log(`[${sessionId}] Text received: "${textMessage}"`);
    
    // Check bot responding state
    if (!isBotResponding()) {
      // Bot sedang dimatikan, tapi tetap proses owner commands
      const chatId = msg.key.remoteJid;
      const isGroupChat = chatId.endsWith('@g.us');
      let sender;
      
      if (isGroupChat) {
        sender = msg.key.participant?.split('@')[0] || chatId.split('@')[0];
      } else {
        sender = chatId.split('@')[0];
      }
      
      if (!isOwner(sender)) {
        // Bukan owner dan bot mati, skip
        return;
      }
    }
    
    // Parse command
    const parsed = parseCommand(textMessage);
    
    console.log(`[${sessionId}] Parse result:`, parsed);
    
    if (!parsed) {
      // Bukan command format, skip
      console.log(`[${sessionId}] Not a command format`);
      return;
    }
    
    // Log incoming command
    const sender = msg.key.remoteJid;
    const isGroupChat = sender.endsWith('@g.us');
    const from = isGroupChat ? 'Group' : 'Private';
    
    console.log(`[${sessionId}] 📩 [${from}] ${sender}: ${parsed.commandName} ${parsed.argsString}`);
    
    // Optional: Add delay untuk mimic human behavior
    const settings = getSettings();
    const delay = settings.responseDelay || 1000;
    
    if (delay > 0) {
      await new Promise(resolve => setTimeout(resolve, delay));
    }
    
    // Route ke command handler
    console.log(`[${sessionId}] Routing to command handler...`);
    
    // Track command usage
    trackCommand(parsed.commandName);
    
    await routeCommand(sock, msg, parsed, sessionId);
    console.log(`[${sessionId}] Command executed\n`);
    
  } catch (error) {
    console.error(`[${sessionId}] ❌ Error in message handler:`, error);
    console.error(error.stack);
    // Jangan crash bot, tetap running
  }
}

/**
 * Setup message handler untuk bot (backward compatibility - single session)
 */
export function setupMessageHandler(sock, sessionId = 'default') {
  
  // Test if sock.ev is available
  if (!sock || !sock.ev) {
    console.error(`[${sessionId}] ❌ Socket atau socket.ev tidak tersedia!`);
    return;
  }
  
  console.log(`[${sessionId}] 🔧 Registering message handler...`);
  
  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    try {
      // Debug: log setiap message yang masuk
      console.log(`\n[${sessionId}] 📬 Message received - Type: ${type}, Count: ${messages.length}`);
      
      // Hanya proses message type 'notify' (message baru dari user)
      if (type !== 'notify') {
        console.log(`[${sessionId}] Skipping type: ${type}`);
        return;
      }
      
      for (const msg of messages) {
        await handleMessage(sock, msg, sessionId);
      }
      
    } catch (error) {
      console.error(`[${sessionId}] ❌ Error in message handler:`, error);
      console.error(error.stack);
      // Jangan crash bot, tetap running
    }
  });
  
  console.log(`[${sessionId}] Message handler registered successfully`);
}
