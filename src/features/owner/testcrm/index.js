import { generateWAMessageFromContent, proto } from '@whiskeysockets/baileys';
import logger from '../../../utils/logger.js';

/**
 * Test CRM-style Messages
 * Meta AI style: Product cards, Carousels, etc
 */
export default {
  name: 'testcrm',
  aliases: ['testproduct', 'testcarousel'],
  category: 'owner',
  description: 'Test CRM-style messages (Product, Carousel, Template)',
  usage: '.testcrm <type>\n\nTypes:\n- product: Single product card\n- carousel: Multi product cards\n- template: Template message with header image',
  ownerOnly: true,
  
  async execute(sock, msg, args) {
    const chatId = msg.key.remoteJid;
    const type = (args[0] || 'product').toLowerCase();
    
    try {
      logger.info(`[TestCRM] Testing ${type} message`);
      
      if (type === 'product') {
        // Single Product Message
        const productMsg = generateWAMessageFromContent(chatId, {
          productMessage: {
            product: {
              productImage: { url: 'https://picsum.photos/400/400' },
              productId: 'PRODUCT001',
              title: 'Premium T-Shirt',
              description: 'High quality cotton t-shirt with premium design. Available in multiple sizes and colors.',
              currencyCode: 'IDR',
              priceAmount1000: 150000000, // Rp 150.000 (dalam 1000)
              retailerId: 'custom',
              url: 'https://example.com/product/tshirt',
              productImageCount: 1
            },
            businessOwnerJid: sock.user.id.replace(':0', '@s.whatsapp.net')
          }
        }, { userJid: sock.user.id });
        
        await sock.relayMessage(chatId, productMsg.message, {
          messageId: productMsg.key.id
        });
        
        logger.success('[TestCRM] Product message sent');
        
      } else if (type === 'carousel') {
        // Carousel Cards (Multiple Products)
        const carouselMsg = {
          interactiveMessage: {
            header: {
              hasMediaAttachment: false,
              title: '🛍️ Our Products'
            },
            body: {
              text: 'Browse our latest collection. Swipe to see more products!'
            },
            footer: {
              text: 'Premium Quality Guaranteed'
            },
            carouselMessage: {
              cards: [
                {
                  header: {
                    imageMessage: {
                      url: 'https://picsum.photos/id/10/400/300',
                      mimetype: 'image/jpeg'
                    },
                    hasMediaAttachment: true
                  },
                  body: {
                    text: '*Classic T-Shirt*\n\nPremium cotton material, comfortable fit\n\n💰 Rp 150.000'
                  },
                  nativeFlowMessage: {
                    buttons: [
                      {
                        name: 'quick_reply',
                        buttonParamsJson: JSON.stringify({
                          display_text: '🛒 Add to Cart',
                          id: 'add_tshirt'
                        })
                      },
                      {
                        name: 'cta_url',
                        buttonParamsJson: JSON.stringify({
                          display_text: 'View Details',
                          url: 'https://example.com/tshirt',
                          merchant_url: 'https://example.com/tshirt'
                        })
                      }
                    ]
                  }
                },
                {
                  header: {
                    imageMessage: {
                      url: 'https://picsum.photos/id/20/400/300',
                      mimetype: 'image/jpeg'
                    },
                    hasMediaAttachment: true
                  },
                  body: {
                    text: '*Denim Jacket*\n\nClassic denim, perfect for any season\n\n💰 Rp 350.000'
                  },
                  nativeFlowMessage: {
                    buttons: [
                      {
                        name: 'quick_reply',
                        buttonParamsJson: JSON.stringify({
                          display_text: '🛒 Add to Cart',
                          id: 'add_jacket'
                        })
                      },
                      {
                        name: 'cta_url',
                        buttonParamsJson: JSON.stringify({
                          display_text: 'View Details',
                          url: 'https://example.com/jacket',
                          merchant_url: 'https://example.com/jacket'
                        })
                      }
                    ]
                  }
                },
                {
                  header: {
                    imageMessage: {
                      url: 'https://picsum.photos/id/30/400/300',
                      mimetype: 'image/jpeg'
                    },
                    hasMediaAttachment: true
                  },
                  body: {
                    text: '*Sneakers Pro*\n\nComfortable running shoes with modern design\n\n💰 Rp 450.000'
                  },
                  nativeFlowMessage: {
                    buttons: [
                      {
                        name: 'quick_reply',
                        buttonParamsJson: JSON.stringify({
                          display_text: '🛒 Add to Cart',
                          id: 'add_sneakers'
                        })
                      },
                      {
                        name: 'cta_url',
                        buttonParamsJson: JSON.stringify({
                          display_text: 'View Details',
                          url: 'https://example.com/sneakers',
                          merchant_url: 'https://example.com/sneakers'
                        })
                      }
                    ]
                  }
                }
              ],
              messageVersion: 1
            }
          }
        };
        
        const waMsg = generateWAMessageFromContent(chatId, carouselMsg, { userJid: sock.user.id });
        
        await sock.relayMessage(chatId, waMsg.message, {
          messageId: waMsg.key.id
        });
        
        logger.success('[TestCRM] Carousel message sent');
        
      } else if (type === 'template') {
        // Template Message dengan Header Image
        const templateMsg = {
          interactiveMessage: {
            header: {
              title: '✨ Special Offer!',
              subtitle: 'Limited Time Only',
              hasMediaAttachment: true,
              imageMessage: {
                url: 'https://picsum.photos/800/400',
                mimetype: 'image/jpeg'
              }
            },
            body: {
              text: '*🎉 Flash Sale 50% OFF!*\n\n' +
                    'All items on discount until midnight!\n\n' +
                    '⏰ Hurry up, limited stock available!\n' +
                    '🚀 Free shipping for orders above Rp 200.000'
            },
            footer: {
              text: 'Terms and conditions apply'
            },
            nativeFlowMessage: {
              buttons: [
                {
                  name: 'quick_reply',
                  buttonParamsJson: JSON.stringify({
                    display_text: '🛍️ Shop Now',
                    id: 'shop_now'
                  })
                },
                {
                  name: 'cta_url',
                  buttonParamsJson: JSON.stringify({
                    display_text: '🌐 Visit Website',
                    url: 'https://example.com/sale',
                    merchant_url: 'https://example.com/sale'
                  })
                },
                {
                  name: 'cta_copy',
                  buttonParamsJson: JSON.stringify({
                    display_text: '🎟️ Copy Coupon',
                    copy_code: 'FLASH50'
                  })
                }
              ],
              messageVersion: 1
            }
          }
        };
        
        const waMsg = generateWAMessageFromContent(chatId, templateMsg, { userJid: sock.user.id });
        
        await sock.relayMessage(chatId, waMsg.message, {
          messageId: waMsg.key.id
        });
        
        logger.success('[TestCRM] Template message sent');
        
      } else if (type === 'all') {
        // Send all types with delay
        await sock.sendMessage(chatId, {
          text: '🧪 *Testing All CRM Message Types*\n\n' +
                '1️⃣ Product Card\n' +
                '2️⃣ Carousel Cards\n' +
                '3️⃣ Template with Header\n\n' +
                'Sending in 10 seconds...'
        }, { quoted: msg });
        
        setTimeout(() => this.execute(sock, msg, ['product']), 2000);
        setTimeout(() => this.execute(sock, msg, ['carousel']), 5000);
        setTimeout(() => this.execute(sock, msg, ['template']), 8000);
        
      } else {
        await sock.sendMessage(chatId, {
          text: `❌ Unknown CRM message type: ${type}\n\n` +
                `*Available types:*\n` +
                `- product: Single product card\n` +
                `- carousel: Multi product cards (swipeable)\n` +
                `- template: Template with header image\n` +
                `- all: Test all types\n\n` +
                `*Usage:* .testcrm <type>`
        }, { quoted: msg });
        return;
      }
      
    } catch (error) {
      logger.error('[TestCRM] Error:', error);
      await sock.sendMessage(chatId, {
        text: `❌ Error testing CRM message: ${error.message}\n\n` +
              `Stack:\n${error.stack}`
      }, { quoted: msg });
    }
  }
};
