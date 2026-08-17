const { generateWAMessageFromContent, proto } = require('@teamolduser/baileys');
const logger = require('../../../utils/logger');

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
  const bizNode = buildMixedNativeFlowBizNode();
  const botNode = { tag: 'bot', attrs: { biz_bot: '1' } };
  
  await sock.relayMessage(chatId, waMsg.message, {
    messageId: waMsg.key.id,
    additionalNodes: chatId.endsWith('@g.us') ? [bizNode] : [botNode, bizNode]
  });
}

/**
 * Test Button - Demo semua jenis button
 */
module.exports = {
  name: 'testbutton',
  aliases: ['testbtn'],
  category: 'general',
  description: 'Test all button types',
  usage: 'testbutton',
  ownerOnly: false,
  
  async execute(sock, msg, args) {
    const chatId = msg.key.remoteJid;
    const userJid = sock.user.id;
    
    try {
      logger.info('TestButton: Starting comprehensive test');
      
      // Test 1: Quick Reply Buttons
      await sendInteractiveMessage(
        sock, chatId, userJid,
        [
          {
            name: 'quick_reply',
            buttonParamsJson: JSON.stringify({ display_text: 'Yes', id: 'yes' })
          },
          {
            name: 'quick_reply',
            buttonParamsJson: JSON.stringify({ display_text: 'No', id: 'no' })
          },
          {
            name: 'quick_reply',
            buttonParamsJson: JSON.stringify({ display_text: 'Maybe', id: 'maybe' })
          }
        ],
        '*Test 1: Quick Reply*\n\nTombol reply cepat',
        'Pilih salah satu'
      );
      
      await new Promise(r => setTimeout(r, 2500));
      
      // Test 2: CTA URL Button
      await sendInteractiveMessage(
        sock, chatId, userJid,
        [
          {
            name: 'cta_url',
            buttonParamsJson: JSON.stringify({
              display_text: 'Open GitHub',
              url: 'https://github.com',
              merchant_url: 'https://github.com'
            })
          }
        ],
        '*Test 2: CTA URL*\n\nTombol buka link',
        'Klik untuk buka'
      );
      
      await new Promise(r => setTimeout(r, 2500));
      
      // Test 3: CTA Copy Button
      await sendInteractiveMessage(
        sock, chatId, userJid,
        [
          {
            name: 'cta_copy',
            buttonParamsJson: JSON.stringify({
              display_text: 'Copy Promo',
              copy_code: 'SAVE50'
            })
          }
        ],
        '*Test 3: CTA Copy*\n\nTombol copy text',
        'Klik untuk copy kode'
      );
      
      await new Promise(r => setTimeout(r, 2500));
      
      // Test 4: CTA Call Button
      await sendInteractiveMessage(
        sock, chatId, userJid,
        [
          {
            name: 'cta_call',
            buttonParamsJson: JSON.stringify({
              display_text: 'Call Us',
              phone_number: '+6281234567890'
            })
          }
        ],
        '*Test 4: CTA Call*\n\nTombol telpon',
        'Klik untuk telpon'
      );
      
      await new Promise(r => setTimeout(r, 2500));
      
      // Test 5: Single Select (List)
      await sendInteractiveMessage(
        sock, chatId, userJid,
        [
          {
            name: 'single_select',
            buttonParamsJson: JSON.stringify({
              title: 'Choose Size',
              sections: [
                {
                  title: 'Available Sizes',
                  highlight_label: 'Popular',
                  rows: [
                    {
                      header: 'Small',
                      title: 'Small (S)',
                      description: 'For small body',
                      id: 'size_s'
                    },
                    {
                      header: 'Medium',
                      title: 'Medium (M)',
                      description: 'For medium body',
                      id: 'size_m'
                    },
                    {
                      header: 'Large',
                      title: 'Large (L)',
                      description: 'For large body',
                      id: 'size_l'
                    }
                  ]
                }
              ]
            })
          }
        ],
        '*Test 5: Single Select*\n\nList dropdown',
        'Tap untuk pilih'
      );
      
      await new Promise(r => setTimeout(r, 2500));
      
      // Test 6: Send Location Button
      await sendInteractiveMessage(
        sock, chatId, userJid,
        [
          {
            name: 'send_location',
            buttonParamsJson: JSON.stringify({
              display_text: 'Share Location'
            })
          }
        ],
        '*Test 6: Send Location*\n\nTombol minta lokasi',
        'Share lokasi Anda'
      );
      
      await new Promise(r => setTimeout(r, 2500));
      
      // Test 7: Mixed Buttons
      await sendInteractiveMessage(
        sock, chatId, userJid,
        [
          {
            name: 'quick_reply',
            buttonParamsJson: JSON.stringify({ display_text: 'Info', id: 'info' })
          },
          {
            name: 'cta_url',
            buttonParamsJson: JSON.stringify({
              display_text: 'Website',
              url: 'https://example.com',
              merchant_url: 'https://example.com'
            })
          },
          {
            name: 'cta_copy',
            buttonParamsJson: JSON.stringify({
              display_text: 'Copy Code',
              copy_code: 'MIX2024'
            })
          }
        ],
        '*Test 7: Mixed Buttons*\n\nKombinasi berbagai jenis',
        'Reply + URL + Copy'
      );
      
      await new Promise(r => setTimeout(r, 2500));
      
      // Test 8: Legacy Buttons (deprecated, mungkin tidak muncul)
      try {
        await sock.sendMessage(chatId, {
          text: '*Test 8: Legacy Buttons*\n\nVersi lama (deprecated)',
          footer: 'Mungkin tidak muncul',
          buttons: [
            { buttonId: 'btn1', buttonText: { displayText: 'Button 1' }, type: 1 },
            { buttonId: 'btn2', buttonText: { displayText: 'Button 2' }, type: 1 }
          ],
          headerType: 1
        }, { quoted: msg });
      } catch (e) {
        logger.warn('Legacy buttons failed (expected)');
      }
      
      await new Promise(r => setTimeout(r, 2500));
      
      // Test 9: Link Preview - Landscape
      await sock.sendMessage(chatId, {
        text: '*Test 9: Thumbnail Landscape*\n\nLink preview 2:1',
        contextInfo: {
          externalAdReply: {
            title: 'Landscape Image',
            body: 'Wide aspect ratio',
            thumbnailUrl: 'https://picsum.photos/800/400',
            sourceUrl: 'https://picsum.photos',
            mediaType: 1,
            renderLargerThumbnail: true
          }
        }
      }, { quoted: msg });
      
      await new Promise(r => setTimeout(r, 2500));
      
      // Test 10: Link Preview - Portrait
      await sock.sendMessage(chatId, {
        text: '*Test 10: Thumbnail Portrait*\n\nLink preview 1:2',
        contextInfo: {
          externalAdReply: {
            title: 'Portrait Image',
            body: 'Tall aspect ratio',
            thumbnailUrl: 'https://picsum.photos/400/800',
            sourceUrl: 'https://picsum.photos',
            mediaType: 1,
            renderLargerThumbnail: true
          }
        }
      }, { quoted: msg });
      
      await new Promise(r => setTimeout(r, 2500));
      
      // Test 11: Link Preview - Square
      await sock.sendMessage(chatId, {
        text: '*Test 11: Thumbnail Square*\n\nLink preview 1:1',
        contextInfo: {
          externalAdReply: {
            title: 'Square Image',
            body: 'Equal aspect ratio',
            thumbnailUrl: 'https://picsum.photos/600/600',
            sourceUrl: 'https://picsum.photos',
            mediaType: 1,
            renderLargerThumbnail: true
          }
        }
      }, { quoted: msg });
      
      await new Promise(r => setTimeout(r, 2500));
      
      // Test 12: Small Thumbnail
      await sock.sendMessage(chatId, {
        text: '*Test 12: Thumbnail Small*\n\nLink preview kecil',
        contextInfo: {
          externalAdReply: {
            title: 'Small Preview',
            body: 'Not large render',
            thumbnailUrl: 'https://picsum.photos/200/200',
            sourceUrl: 'https://example.com',
            mediaType: 1,
            renderLargerThumbnail: false
          }
        }
      }, { quoted: msg });
      
      await new Promise(r => setTimeout(r, 2500));
      
      // Summary
      await sock.sendMessage(chatId, {
        text: '*Test Selesai! 12 Tests*\n\n' +
              '1. Quick reply\n' +
              '2. CTA URL\n' +
              '3. CTA Copy\n' +
              '4. CTA Call\n' +
              '5. Single select (list)\n' +
              '6. Send location\n' +
              '7. Mixed buttons\n' +
              '8. Legacy buttons\n' +
              '9. Thumbnail landscape\n' +
              '10. Thumbnail portrait\n' +
              '11. Thumbnail square\n' +
              '12. Thumbnail small'
      }, { quoted: msg });
      
      logger.success('TestButton: All 12 tests completed');
      
    } catch (error) {
      logger.error('TestButton error:', error);
      
      await sock.sendMessage(chatId, {
        text: 'Error: ' + error.message
      }, { quoted: msg });
    }
  }
};
