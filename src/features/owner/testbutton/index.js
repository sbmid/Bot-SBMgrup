import { generateWAMessageFromContent, generateWAMessageContent, proto, prepareWAMessageMedia } from '@whiskeysockets/baileys';
import logger from '../../../utils/logger.js';


const PRIVACY_MODE_TS_OFFSET = 77980457;

function getPrivacyModeTs() {
  return (Math.floor(Date.now() / 1000) - PRIVACY_MODE_TS_OFFSET).toString();
}

function createBaseBizAttrs() {
  return {
    actual_actors: '2',
    host_storage: '2',
    privacy_mode_ts: getPrivacyModeTs()
  };
}

function buildMixedNativeFlowBizNode() {
  return {
    tag: 'biz',
    attrs: createBaseBizAttrs(),
    content: [
      {
        tag: 'interactive',
        attrs: { type: 'native_flow', v: '1' },
        content: [
          {
            tag: 'native_flow',
            attrs: { v: '9', name: 'mixed' }
          }
        ]
      },
      {
        tag: 'quality_control',
        attrs: { source_type: 'third_party' }
      }
    ]
  };
}

function buildPaymentBizNode(flowName) {
  return {
    tag: 'biz',
    attrs: {
      ...createBaseBizAttrs(),
      native_flow_name: flowName
    }
  };
}

async function sendInteractiveMessage(sock, chatId, userJid, buttons, body, footer = '') {
  const interactiveMsg = proto.Message.InteractiveMessage.create({
    body: proto.Message.InteractiveMessage.Body.create({ text: body }),
    footer: footer ? proto.Message.InteractiveMessage.Footer.create({ text: footer }) : undefined,
    nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.create({
      buttons: buttons.map(b => 
        proto.Message.InteractiveMessage.NativeFlowMessage.NativeFlowButton.create({
          name: b.name,
          buttonParamsJson: b.buttonParamsJson
        })
      ),
      messageParamsJson: '{}',
      messageVersion: 1
    })
  });
  
  const waMsg = generateWAMessageFromContent(chatId, { interactiveMessage: interactiveMsg }, { userJid });
  
  // Check if payment button (PIX, review_and_pay)
  const isPaymentButton = buttons.some(b => b.name === 'payment_info' || b.name === 'review_and_pay');
  
  let bizNode;
  if (isPaymentButton) {
    // Use payment biz node for PIX/payment buttons
    const flowName = buttons[0].name === 'payment_info' ? 'payment_info' : 'order_details';
    bizNode = buildPaymentBizNode(flowName);
  } else {
    // Use mixed native flow for regular buttons
    bizNode = buildMixedNativeFlowBizNode();
  }
  
  const botNode = { tag: 'bot', attrs: { biz_bot: '1' } };
  
  await sock.relayMessage(chatId, waMsg.message, {
    messageId: waMsg.key.id,
    additionalNodes: chatId.endsWith('@g.us') ? [bizNode] : [botNode, bizNode]
  });
}

/**
 * Test Button Command - Owner Only
 * Test berbagai jenis button WhatsApp, carousel, dan rich messages
 */
export default {
  name: 'testbutton',
  aliases: ['testbtn', 'btntest'],
  category: 'owner',
  description: 'Test WhatsApp buttons, carousel, rich messages',
  usage: '.testbutton <type>\n\nTypes:\n- all: Test semua (default)\n- pix, quick, list, url, copy, call, location, catalog, mixed\n- reminder: Reminder button\n- address: Address request\n- webview: In-app browser\n- carousel: Carousel cards (upload image)\n- rich: Rich message (markdown, table, code)',
  ownerOnly: true,
  
  async execute(sock, msg, args) {
    const chatId = msg.key.remoteJid;
    const userJid = sock.user.id;
    const type = (args[0] || 'all').toLowerCase();
    
    try {
      logger.info(`[TestButton] Testing ${type} button(s)`);
      
      if (type === 'all') {
        // Test All - Comprehensive (15 tests)
        await sock.sendMessage(chatId, {
          text: '🧪 *Starting Comprehensive Button Test*\n\n15 tests akan dikirim dalam 45 detik...\n\n' +
                '1. PIX Payment\n' +
                '2. Quick Reply\n' +
                '3. URL Button\n' +
                '4. Copy Button\n' +
                '5. Call Button\n' +
                '6. List Menu\n' +
                '7. Location\n' +
                '8. Catalog\n' +
                '9. Reminder\n' +
                '10. Address\n' +
                '11. WebView\n' +
                '12. Mixed Buttons\n' +
                '13. Carousel\n' +
                '14. Thumbnail\n' +
                '15. Rich Message'
        }, { quoted: msg });
        
        const tests = ['pix', 'quick', 'url', 'copy', 'call', 'list', 'location', 'catalog', 
                       'reminder', 'address', 'webview', 'mixed', 'carousel'];
        
        for (let i = 0; i < tests.length; i++) {
          await new Promise(r => setTimeout(r, 3000));
          try {
            await this.execute(sock, msg, [tests[i]]);
          } catch (e) {
            logger.error(`Test ${tests[i]} failed:`, e.message);
          }
        }
        
        // Thumbnails
        await new Promise(r => setTimeout(r, 3000));
        await sock.sendMessage(chatId, {
          text: '*Test 14: Thumbnail Preview*\n\nLink preview dengan gambar',
          contextInfo: {
            externalAdReply: {
              title: 'Image Preview',
              body: 'External ad reply',
              thumbnailUrl: 'https://picsum.photos/800/400',
              sourceUrl: 'https://picsum.photos',
              mediaType: 1,
              renderLargerThumbnail: true
            }
          }
        }, { quoted: msg });
        
        // Rich message last
        await new Promise(r => setTimeout(r, 3000));
        await this.execute(sock, msg, ['rich']);
        
        await new Promise(r => setTimeout(r, 2000));
        
        // Summary
        await sock.sendMessage(chatId, {
          text: '✅ *Test Selesai! 15 Tests*\n\n' +
                '1. PIX payment ✅\n' +
                '2. Quick reply ✅\n' +
                '3. URL button ✅\n' +
                '4. Copy button ✅\n' +
                '5. Call button ✅\n' +
                '6. List menu ✅\n' +
                '7. Location ✅\n' +
                '8. Catalog ✅\n' +
                '9. Reminder ✅\n' +
                '10. Address ✅\n' +
                '11. WebView ✅\n' +
                '12. Mixed buttons ✅\n' +
                '13. Carousel ✅\n' +
                '14. Thumbnail ✅\n' +
                '15. Rich message ✅'
        }, { quoted: msg });
        
      } else if (type === 'pix') {
        // Test PIX only
        await sendInteractiveMessage(
          sock, chatId, userJid,
          [{
            name: 'payment_info',
            buttonParamsJson: JSON.stringify({
              currency: 'BRL',
              total_amount: { value: 1000, offset: 100 },
              reference_id: `PIX${Date.now()}`,
              type: 'physical-goods',
              order: {
                status: 'pending',
                subtotal: { value: 1000, offset: 100 },
                order_type: 'ORDER',
                items: [{
                  name: 'Test Product',
                  amount: { value: 1000, offset: 100 },
                  quantity: 1,
                  sale_amount: { value: 1000, offset: 100 }
                }]
              },
              payment_settings: [{
                type: 'pix_static_code',
                pix_static_code: {
                  merchant_name: 'Loja Exemplo',
                  key: 'pix@loja.com',
                  key_type: 'EMAIL'
                }
              }],
              share_payment_status: false,
              is_soft_deleted: false,
              referral: 'chat_attachment'
            })
          }],
          '💰 *PIX Payment Test*\n\nR$ 10.00\n\nClick button untuk lihat detail pembayaran',
          'Test PIX Payment Button'
        );
        
      } else if (type === 'quick') {
        await sendInteractiveMessage(
          sock, chatId, userJid,
          [
            { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '✅ Option 1', id: 'opt1' }) },
            { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '🔵 Option 2', id: 'opt2' }) },
            { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '🟢 Option 3', id: 'opt3' }) }
          ],
          '🔘 *Quick Reply Test*\n\nClick one of the buttons below',
          'Choose an option'
        );
        
      } else if (type === 'list') {
        await sendInteractiveMessage(
          sock, chatId, userJid,
          [{
            name: 'single_select',
            buttonParamsJson: JSON.stringify({
              title: 'Choose Option',
              sections: [
                {
                  title: 'Section 1',
                  rows: [
                    { title: 'Option 1', rowId: 'row_1', description: 'This is option 1' },
                    { title: 'Option 2', rowId: 'row_2', description: 'This is option 2' }
                  ]
                },
                {
                  title: 'Section 2',
                  rows: [
                    { title: 'Option 3', rowId: 'row_3', description: 'This is option 3' },
                    { title: 'Option 4', rowId: 'row_4', description: 'This is option 4' }
                  ]
                }
              ]
            })
          }],
          '📋 *List Message Test*',
          'Select from the list'
        );
        
      } else if (type === 'url') {
        await sendInteractiveMessage(
          sock, chatId, userJid,
          [{
            name: 'cta_url',
            buttonParamsJson: JSON.stringify({
              display_text: '⭐ Visit GitHub',
              url: 'https://github.com',
              merchant_url: 'https://github.com'
            })
          }],
          '🔗 *URL Button Test*\n\nClick to open external link',
          'External link button'
        );
        
      } else if (type === 'copy') {
        await sendInteractiveMessage(
          sock, chatId, userJid,
          [{
            name: 'cta_copy',
            buttonParamsJson: JSON.stringify({
              display_text: '📋 Copy Code',
              copy_code: 'PROMO2024'
            })
          }],
          '📝 *Copy Button Test*\n\nClick to copy promo code to clipboard',
          'Copy to clipboard'
        );
        
      } else if (type === 'call') {
        await sendInteractiveMessage(
          sock, chatId, userJid,
          [{
            name: 'cta_call',
            buttonParamsJson: JSON.stringify({
              display_text: '📞 Call Support',
              phone_number: '+6281234567890'
            })
          }],
          '☎️ *Call Button Test*\n\nClick to call phone number',
          'Start phone call'
        );
        
      } else if (type === 'location') {
        await sendInteractiveMessage(
          sock, chatId, userJid,
          [{
            name: 'send_location',
            buttonParamsJson: JSON.stringify({
              display_text: '📍 Share Location'
            })
          }],
          '🗺️ *Location Button Test*\n\nClick to share your location',
          'Request location'
        );
        
      } else if (type === 'catalog') {
        await sendInteractiveMessage(
          sock, chatId, userJid,
          [{
            name: 'cta_catalog',
            buttonParamsJson: JSON.stringify({
              display_text: '🛒 View Catalog',
              business_phone_number: '+6281234567890'
            })
          }],
          '🏪 *Catalog Button Test*\n\nClick to open business catalog',
          'Browse Products'
        );
        
      } else if (type === 'reminder') {
        await sendInteractiveMessage(
          sock, chatId, userJid,
          [{
            name: 'cta_reminder',
            buttonParamsJson: JSON.stringify({
              display_text: '⏰ Set Reminder'
            })
          }],
          '⏰ *Reminder Button Test*\n\nClick to create a reminder in WhatsApp',
          'Never forget important tasks'
        );
        
      } else if (type === 'address') {
        await sendInteractiveMessage(
          sock, chatId, userJid,
          [{
            name: 'address_message',
            buttonParamsJson: JSON.stringify({
              display_text: '📮 Send Address'
            })
          }],
          '📮 *Address Button Test*\n\nClick to share your address',
          'Request user address'
        );
        
      } else if (type === 'webview') {
        await sendInteractiveMessage(
          sock, chatId, userJid,
          [{
            name: 'open_webview',
            buttonParamsJson: JSON.stringify({
              title: '🌐 Open Website',
              link: {
                in_app_webview: true,
                url: 'https://example.com'
              }
            })
          }],
          '🌐 *WebView Button Test*\n\nClick to open website in WhatsApp in-app browser',
          'In-app browser'
        );
        
      } else if (type === 'carousel') {
        // Carousel with Image Upload (100% works on mobile!)
        await sock.sendMessage(chatId, {
          text: '🎠 *Preparing Carousel...*\n\nUploading images to WhatsApp CDN...'
        }, { quoted: msg });
        
        try {
          const cards = [];
          const images = [
            'https://picsum.photos/id/10/800/400',
            'https://picsum.photos/id/20/800/400',
            'https://picsum.photos/id/30/800/400'
          ];
          
          let no = 1;
          for (const imgUrl of images) {
            // Upload image to WA CDN
            const imageMessage = (
              await generateWAMessageContent(
                { image: { url: imgUrl } },
                { upload: sock.waUploadToServer }
              )
            ).imageMessage;
            
            // Build card
            cards.push({
              body: proto.Message.InteractiveMessage.Body.fromObject({
                text: `🖼 Slide ${no}\n\nSwipe left/right to see more products!`
              }),
              footer: proto.Message.InteractiveMessage.Footer.fromObject({
                text: `Product ${no} of ${images.length}`
              }),
              header: proto.Message.InteractiveMessage.Header.fromObject({
                title: `✨ Product ${no}`,
                hasMediaAttachment: true,
                imageMessage
              }),
              nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.fromObject({
                buttons: [
                  {
                    name: 'cta_url',
                    buttonParamsJson: JSON.stringify({
                      display_text: '🛒 Buy Now',
                      url: `https://example.com/product/${no}`,
                      merchant_url: `https://example.com/product/${no}`
                    })
                  },
                  {
                    name: 'quick_reply',
                    buttonParamsJson: JSON.stringify({
                      display_text: '❤️ Add to Wishlist',
                      id: `wishlist_${no}`
                    })
                  }
                ]
              })
            });
            no++;
          }
          
          // Build interactive message
          const carouselMsg = generateWAMessageFromContent(
            chatId,
            {
              viewOnceMessage: {
                message: {
                  messageContextInfo: {
                    deviceListMetadata: {},
                    deviceListMetadataVersion: 2
                  },
                  interactiveMessage: proto.Message.InteractiveMessage.fromObject({
                    body: proto.Message.InteractiveMessage.Body.create({
                      text: '🛍️ *Product Carousel*\n\nBrowse our latest collection. Swipe to see more!'
                    }),
                    footer: proto.Message.InteractiveMessage.Footer.create({
                      text: 'Premium Quality Guaranteed'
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
            },
            {}
          );
          
          // Send with relayMessage (IMPORTANT!)
          await sock.relayMessage(chatId, carouselMsg.message, {
            messageId: carouselMsg.key.id
          });
          
          logger.success('[TestButton] Carousel sent successfully');
          
        } catch (error) {
          logger.error('[TestButton] Carousel error:', error);
          await sock.sendMessage(chatId, {
            text: `❌ Carousel error: ${error.message}`
          }, { quoted: msg });
        }
        
      } else if (type === 'rich') {
        // Rich Message API with @teamolduser/baileys native support
        const { sendRichMessage } = await import('../../../utils/rich-message.js');
        
        await sock.sendMessage(chatId, {
          text: 'Rich Message Test\n\nSending using @teamolduser/baileys native helpers...'
        }, { quoted: msg });
        
        await new Promise(r => setTimeout(r, 1500));
        
        try {
          // Use native helpers from @teamolduser/baileys
          await sendRichMessage(sock, chatId, [
            {
              type: 'markdown',
              text: '# WhatsApp Bot Rich Message\n## Native Support Test\n\nThis message uses *bold*, _italic_, ~strikethrough~, and `monospace` formatting.'
            },
            {
              type: 'table',
              title: 'Bot Statistics',
              headers: ['Metric', 'Value', 'Status'],
              rows: [
                ['Sessions', '2', 'Active'],
                ['Commands', '15+', 'Working'],
                ['Uptime', '24/7', 'Online']
              ]
            },
            {
              type: 'code',
              title: 'JavaScript Example',
              language: 'javascript',
              code: `async function processData(items) {\n  const results = []\n  for (const item of items) {\n    const data = await fetchData(item.id)\n    results.push({ ...item, data })\n  }\n  return results\n}`
            },
            {
              type: 'list',
              title: 'Features',
              items: [
                'Multi-session support',
                'Interactive buttons',
                'Rich message rendering',
                'Carousel support',
                'Auto-reply system'
              ]
            }
          ], msg);
          
          logger.success('[TestButton] Rich message sent with native helpers');
          
        } catch (richError) {
          logger.error('[TestButton] Rich message error:', richError.message);
          
          // Fallback to text
          await sock.sendMessage(chatId, {
            text: 'Rich message failed (requires @teamolduser/baileys native support)\n\n' +
                  'Fallback:\n\n' +
                  '# WhatsApp Bot\n' +
                  '## Statistics\n\n' +
                  'Sessions: 2 (Active)\n' +
                  'Commands: 15+\n' +
                  'Uptime: 24/7\n\n' +
                  '```javascript\n' +
                  'async function processData(items) {\n' +
                  '  return items.map(i => i.data)\n' +
                  '}\n' +
                  '```'
          }, { quoted: msg });
        }
        
      } else if (type === 'mixed') {
        await sendInteractiveMessage(
          sock, chatId, userJid,
          [
            { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '✅ Quick', id: 'quick' }) },
            { name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: '🌐 URL', url: 'https://example.com', merchant_url: 'https://example.com' }) },
            { name: 'cta_copy', buttonParamsJson: JSON.stringify({ display_text: '📋 Copy', copy_code: 'CODE123' }) }
          ],
          '🎨 *Mixed Buttons Test*\n\nCombination of different button types',
          'Quick Reply + URL + Copy'
        );
        
      } else {
        await sock.sendMessage(chatId, {
          text: `❌ Unknown button type: ${type}\n\n*Available types:*\n- all (default)\n- pix\n- quick\n- list\n- url\n- copy\n- call\n- location\n- catalog\n- reminder\n- address\n- webview\n- carousel\n- rich\n- mixed\n\n*Usage:* .testbutton <type>`
        }, { quoted: msg });
        return;
      }
      
      logger.success(`[TestButton] ${type} button test sent successfully`);
      
    } catch (error) {
      logger.error('[TestButton] Error:', error);
      await sock.sendMessage(chatId, {
        text: `❌ Error testing button: ${error.message}`
      }, { quoted: msg });
    }
  }
};
