const axios = require('axios');
const { proto, generateWAMessageFromContent, generateWAMessageContent } = require('@teamolduser/baileys');
const config = require('../../../../config/config.json');
const logger = require('../../../utils/logger');

/**
 * Pinterest Search Command with Carousel Display
 * Usage: .pin <query>
 */
module.exports = {
  name: 'pinterest',
  aliases: ['pin', 'pint'],
  category: 'searching',
  description: 'Search images on Pinterest with carousel',
  usage: 'pinterest <query>',
  
  async execute(sock, msg, args) {
    const chatId = msg.key.remoteJid;
    
    try {
      const query = args.join(' ');
      
      if (!query) {
        return await sock.sendMessage(chatId, {
          text: 'Masukkan kata kunci pencarian!\n\nContoh: .pin roronoa zoro'
        }, { quoted: msg });
      }
      
      logger.info(`[Pinterest] Searching: ${query}`);
      
      await sock.sendMessage(chatId, {
        text: `📌 Searching Pinterest for: *${query}*\n\nCreating carousel...`
      }, { quoted: msg });
      
      // Call alyachan API
      const apiKey = config.apiKeys.alyachan;
      const response = await axios.get('https://api.alyachan.dev/api/searching/pinterest', {
        params: { q: query },
        headers: {
          'Authorization': `Bearer ${apiKey}`
        },
        timeout: 30000
      });
      
      if (!response.data.status || !response.data.data || response.data.data.length === 0) {
        throw new Error('No results found');
      }
      
      // Get first 5 results for carousel
      const results = response.data.data.slice(0, 5);
      logger.success(`[Pinterest] Found ${results.length} results, creating carousel...`);
      
      // Create carousel cards
      const cards = [];
      
      for (let i = 0; i < results.length; i++) {
        const item = results[i];
        
        try {
          // Upload image to WA CDN
          const imageMessage = (
            await generateWAMessageContent(
              { image: { url: item.url } },
              { upload: sock.waUploadToServer }
            )
          ).imageMessage;
          
          // Create card
          cards.push({
            body: proto.Message.InteractiveMessage.Body.fromObject({
              text: item.description || item.title || 'No description'
            }),
            footer: proto.Message.InteractiveMessage.Footer.fromObject({
              text: `Pin ID: ${item.id}`
            }),
            header: proto.Message.InteractiveMessage.Header.fromObject({
              title: item.title || `Result ${i + 1}`,
              hasMediaAttachment: true,
              imageMessage
            }),
            nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.fromObject({
              buttons: [
                {
                  name: 'cta_url',
                  buttonParamsJson: JSON.stringify({
                    display_text: 'View on Pinterest',
                    url: item.url_pins
                  })
                },
                {
                  name: 'cta_copy',
                  buttonParamsJson: JSON.stringify({
                    display_text: 'Copy Image URL',
                    copy_code: item.url
                  })
                }
              ]
            })
          });
          
          logger.info(`[Pinterest] Card ${i + 1}/${results.length} created`);
          
        } catch (cardError) {
          logger.error(`[Pinterest] Error creating card ${i + 1}:`, cardError.message);
        }
      }
      
      if (cards.length === 0) {
        throw new Error('Failed to create carousel cards');
      }
      
      // Create carousel message
      const carouselMsg = generateWAMessageFromContent(chatId, {
        viewOnceMessage: {
          message: {
            messageContextInfo: {
              deviceListMetadata: {},
              deviceListMetadataVersion: 2
            },
            interactiveMessage: proto.Message.InteractiveMessage.fromObject({
              body: proto.Message.InteractiveMessage.Body.create({
                text: `📌 *Pinterest Search Results*\n\nQuery: _${query}_\nFound: ${cards.length} images\n\nSwipe to see more →`
              }),
              footer: proto.Message.InteractiveMessage.Footer.create({
                text: 'Powered by Alyachan API'
              }),
              header: proto.Message.InteractiveMessage.Header.create({
                hasMediaAttachment: false
              }),
              carouselMessage: proto.Message.InteractiveMessage.CarouselMessage.fromObject({
                cards
              })
            })
          }
        }
      }, {});
      
      // Send with relayMessage
      await sock.relayMessage(chatId, carouselMsg.message, {
        messageId: carouselMsg.key.id
      });
      
      logger.success(`[Pinterest] Carousel sent with ${cards.length} cards`);
      
    } catch (error) {
      logger.error('[Pinterest] Error:', error);
      
      await sock.sendMessage(chatId, {
        text: `❌ Error searching Pinterest: ${error.message}\n\nTips:\n- Coba kata kunci yang lebih spesifik\n- Gunakan kata kunci dalam bahasa Inggris\n- Coba lagi dalam beberapa saat`
      }, { quoted: msg });
    }
  }
};
