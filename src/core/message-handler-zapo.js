const { parseCommand, routeCommand, isBotResponding } = require('./command-router');
const { getSettings } = require('../config/settings');

/**
 * Setup message handler untuk Zapo-JS client
 * @param {object} client - Zapo-JS WaClient
 */
function setupMessageHandler(client) {
  
  client.on('message', async (event) => {
    try {
      const msg = event;
      
      // Debug: log setiap message yang masuk
      console.log(`📬 Message received from: ${msg.key.remoteJid}`);
      
      // Skip jika message dari bot sendiri
      if (msg.key.fromMe) {
        console.log(`⏭️  Skipping fromMe message`);
        return;
      }
      
      // Skip jika bukan message object
      if (!msg.message) {
        console.log(`⏭️  No message object`);
        return;
      }
      
      // Extract message type
      const messageType = Object.keys(msg.message)[0];
      console.log(`📝 Message type: ${messageType}`);
      
      if (!messageType) {
        console.log(`⏭️  No message type`);
        return;
      }
      
      // Extract text content
      let textMessage = '';
      
      if (messageType === 'conversation') {
        textMessage = msg.message.conversation;
      } else if (messageType === 'extendedTextMessage') {
        textMessage = msg.message.extendedTextMessage.text;
      } else {
        // Bukan text message, skip
        console.log(`⏭️  Non-text message: ${messageType}`);
        return;
      }
      
      console.log(`💬 Text received: "${textMessage}"`);
      
      // Check bot responding state
      if (!isBotResponding()) {
        // Bot sedang dimatikan, tapi tetap proses owner commands
        const { isOwner } = require('../config/settings');
        const sender = msg.key.remoteJid.split('@')[0];
        
        if (!isOwner(sender)) {
          // Bukan owner dan bot mati, skip
          return;
        }
      }
      
      // Parse command
      const parsed = parseCommand(textMessage);
      
      console.log(`🔍 Parse result:`, parsed);
      
      if (!parsed) {
        // Bukan command format, skip
        console.log(`⏭️  Not a command format`);
        return;
      }
      
      // Log incoming command
      const sender = msg.key.remoteJid;
      const isGroup = sender.endsWith('@g.us');
      const from = isGroup ? 'Group' : 'Private';
      
      console.log(`📩 [${from}] ${sender}: ${parsed.commandName} ${parsed.argsString}`);
      
      // Optional: Add delay untuk mimic human behavior
      const settings = getSettings();
      const delay = settings.responseDelay || 1000;
      
      if (delay > 0) {
        await new Promise(resolve => setTimeout(resolve, delay));
      }
      
      // Create sock-like object untuk compatibility dengan command handler lama
      const sock = {
        sendMessage: async (jid, content, options = {}) => {
          try {
            // Zapo-JS API berbeda dengan Baileys
            // Baileys: sock.sendMessage(jid, { text: '...' }, { quoted: msg })
            // Zapo-JS: client.message.send(jid, { text: '...' })
            
            // Convert content
            let messageContent = content;
            
            if (typeof content === 'string') {
              messageContent = { text: content };
            }
            
            // Zapo-JS tidak pakai `quoted` di options, langsung di content
            if (options.quoted) {
              messageContent.quoted = options.quoted;
              delete options.quoted;
            }
            
            console.log('📤 Sending message to:', jid);
            console.log('📝 Content:', JSON.stringify(messageContent).substring(0, 100));
            
            const result = await client.message.send(jid, messageContent);
            
            console.log('✅ Message sent successfully');
            return result;
            
          } catch (error) {
            console.error('❌ Error sending message:', error);
            console.error('❌ Error details:', error.message);
            throw error;
          }
        },
        user: {
          id: client.meJid || 'unknown'
        }
      };
      
      // Route ke command handler
      await routeCommand(sock, msg, parsed);
      
    } catch (error) {
      console.error('❌ Error in message handler:', error);
      // Jangan crash bot, tetap running
    }
  });
  
  console.log('✅ Message handler setup complete');
}

module.exports = { setupMessageHandler };
