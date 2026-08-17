/**
 * SBMgrup Bot Command
 * Command: ping
 * Category: general
 */

import { getCustomResponse, replaceVariables } from '../../utils/custom-response.js';

// Metadata
export const info = {
  name: 'Ping Command',
  menu: ['ping'],
  case: ['ping', 'p'],
  description: 'Check bot response time',
  hidden: false,
  
  owner: false,
  premium: false,
  group: false,
  private: false,
  admin: false,
  botAdmin: false,
  
  allowPrivate: true,
};

// Handler
export default async function handler(context) {
  const { sock, msg } = context;
  
  // Calculate latency
  const messageTimestamp = msg.messageTimestamp;
  const receivedAt = messageTimestamp ? parseInt(messageTimestamp) * 1000 : Date.now();
  const latency = Date.now() - receivedAt;
  
  // Try to get custom response
  const customResponse = getCustomResponse('ping', { latency });
  
  if (customResponse) {
    // Use custom response
    const content = replaceVariables(customResponse.content, context);
    
    // Check if response has media
    if (customResponse.media && customResponse.media.url) {
      const mediaType = customResponse.type || 'image';
      const messagePayload = {
        caption: content
      };
      
      // Set media based on type
      if (mediaType === 'image') {
        messagePayload.image = { url: customResponse.media.url };
      } else if (mediaType === 'video') {
        messagePayload.video = { url: customResponse.media.url };
      } else if (mediaType === 'audio') {
        messagePayload.audio = { url: customResponse.media.url };
      } else if (mediaType === 'sticker') {
        messagePayload.sticker = { url: customResponse.media.url };
      } else if (mediaType === 'document') {
        messagePayload.document = { url: customResponse.media.url };
        messagePayload.fileName = customResponse.media.fileName || 'document';
      }
      
      await sock.sendMessage(msg.key.remoteJid, messagePayload, { quoted: msg });
    } else {
      // Text only
      await sock.sendMessage(msg.key.remoteJid, {
        text: content
      }, { quoted: msg });
    }
  } else {
    // Default response
    await sock.sendMessage(msg.key.remoteJid, {
      text: `Response time: ${latency}ms`
    }, { quoted: msg });
  }
}
