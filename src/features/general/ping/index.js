const logger = require('../../../utils/logger');

/**
 * Ping Command
 * Measure bot response speed
 */
module.exports = {
  name: 'ping',
  aliases: ['speed', 'latency'],
  category: 'general',
  description: 'Check bot response speed',
  usage: 'ping',
  ownerOnly: false,
  
  async execute(sock, msg, args) {
    const chatId = msg.key.remoteJid;
    
    try {
      // Get timestamp when command was received
      const messageTimestamp = msg.messageTimestamp;
      const receivedAt = messageTimestamp ? parseInt(messageTimestamp) * 1000 : Date.now();
      
      // Calculate response time
      const startTime = Date.now();
      const responseLatency = startTime - receivedAt;
      
      logger.info(`[Ping] Response latency: ${responseLatency}ms`);
      
      // Send initial response
      const sentMsg = await sock.sendMessage(chatId, {
        text: '⏱️ Calculating speed...'
      }, { quoted: msg });
      
      // Calculate total time including send
      const endTime = Date.now();
      const totalTime = endTime - receivedAt;
      const sendTime = endTime - startTime;
      
      // Format response
      let speedEmoji = '🟢';
      let speedText = 'Excellent';
      
      if (totalTime > 1000) {
        speedEmoji = '🔴';
        speedText = 'Slow';
      } else if (totalTime > 500) {
        speedEmoji = '🟡';
        speedText = 'Good';
      } else if (totalTime > 200) {
        speedEmoji = '🟢';
        speedText = 'Fast';
      } else {
        speedEmoji = '⚡';
        speedText = 'Lightning';
      }
      
      const responseText = `${speedEmoji} *Speed Test*\n\n` +
                          `⚡ Response: *${responseLatency}ms*\n` +
                          `📤 Send: *${sendTime}ms*\n` +
                          `⏱️ Total: *${totalTime}ms*\n\n` +
                          `📊 Status: *${speedText}*`;
      
      // Edit message with result
      await sock.sendMessage(chatId, {
        text: responseText,
        edit: sentMsg.key
      });
      
      logger.success(`[Ping] Total time: ${totalTime}ms (${speedText})`);
      
    } catch (error) {
      logger.error('[Ping] Error:', error);
      await sock.sendMessage(chatId, {
        text: `❌ Error measuring speed: ${error.message}`
      }, { quoted: msg });
    }
  }
};
