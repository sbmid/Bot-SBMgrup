const { isAllowed } = require('../../../config/settings');
const logger = require('../../../utils/logger');
const { resolveLid, getMapping } = require('../../../utils/lid-mapper');

module.exports = {
  name: 'crm',
  aliases: ['customer', 'scan'],
  category: 'general',
  description: 'Ultra deep metadata scanner (reply message untuk scan)',
  usage: 'crm [reply to message]',
  ownerOnly: false,
  
  async execute(sock, msg, args) {
    const chatId = msg.key.remoteJid;
    const isGroup = chatId.endsWith('@g.us');
    
    let sender;
    if (isGroup) {
      sender = msg.key.participant?.split('@')[0] || chatId.split('@')[0];
    } else {
      sender = chatId.split('@')[0];
    }
    
    if (!isAllowed(sender)) {
      logger.warn('CRM: Unauthorized access attempt from ' + sender);
      return;
    }
    
    try {
      logger.info('CRM: Command executed by ' + sender);
      
      const quotedMessage = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      const contextInfo = msg.message?.extendedTextMessage?.contextInfo;
      
      if (!quotedMessage) {
        const usageText = '🏢 *CRM - Ultra Deep Scanner*\n\n' +
                         '📋 *Cara Pakai:*\nReply pesan yang mau di-scan, lalu ketik: crm\n\n' +
                         '✅ Your Access: Granted\n' +
                         '👤 Your Number: ' + sender;
        
        await sock.sendMessage(chatId, { text: usageText }, { quoted: msg });
        return;
      }
      
      // EXTRACT ALL METADATA MENTAH
      const targetJid = isGroup ? (contextInfo?.participant || 'N/A') : msg.key.remoteJid;
      const targetLid = targetJid.split('@')[0];
      const pushName = contextInfo?.pushName || 'N/A';
      const stanzaId = contextInfo?.stanzaId || 'N/A';
      const msgType = Object.keys(quotedMessage || {})[0] || 'unknown';
      const timestamp = contextInfo?.quotedMessage?.messageTimestamp;
      
      logger.info('CRM: Starting ULTRA DEEP scan for ' + targetJid);
      
      // ==== PROFILE PICTURES ====
      let targetProfilePic = null;
      let groupProfilePic = null;
      
      try {
        try {
          targetProfilePic = await sock.profilePictureUrl(targetJid, 'image');
          logger.success('CRM: ✅ Target profile picture found');
        } catch (e) {
          logger.warn('CRM: ❌ No target profile picture');
        }
        
        if (isGroup) {
          try {
            groupProfilePic = await sock.profilePictureUrl(msg.key.remoteJid, 'image');
            logger.success('CRM: ✅ Group profile picture found');
          } catch (e) {
            logger.warn('CRM: ❌ No group profile picture');
          }
        }
      } catch (e) {
        logger.warn('CRM: Error getting profile pictures:', e.message);
      }
      
      // ==== RESOLVE IDENTITAS ====
      let realPhoneNumber = 'N/A';
      let verifiedName = null;
      let isBusiness = false;
      let username = null;
      let status = null;
      let resolveMethod = 'None';
      let onWhatsAppResult = null;
      
      try {
        // 1. Try LID Resolution
        const resolved = await resolveLid(sock, targetLid);
        if (resolved && resolved !== targetLid) {
          realPhoneNumber = resolved;
          resolveMethod = 'Mapping Cache/WA API';
          logger.success('CRM: Resolved LID → ' + realPhoneNumber);
        } else if (targetJid.includes('@s.whatsapp.net')) {
          realPhoneNumber = targetLid;
          resolveMethod = 'Direct (s.whatsapp.net)';
        } else {
          realPhoneNumber = 'Not resolved';
          resolveMethod = 'Failed';
        }
        
        // 2. Check Mapping Data
        const mappingData = getMapping(targetLid);
        
        // 3. Fetch Status (may contain username hint)
        try {
          const statusResult = await sock.fetchStatus(targetJid);
          if (statusResult && statusResult.status) {
            status = statusResult.status;
            logger.success('CRM: ✅ Status fetched');
          }
        } catch (e) {
          logger.warn('CRM: ❌ Status fetch failed');
        }
        
        // 4. OnWhatsApp API (primary source)
        try {
          const waResult = await sock.onWhatsApp(targetLid);
          
          if (waResult && waResult.length > 0) {
            onWhatsAppResult = waResult[0];
            
            if (onWhatsAppResult.verifiedName) {
              verifiedName = onWhatsAppResult.verifiedName;
            }
            
            if (onWhatsAppResult.isBusiness !== undefined) {
              isBusiness = onWhatsAppResult.isBusiness;
            }
            
            // Username bisa ada di field lain
            if (onWhatsAppResult.username) {
              username = onWhatsAppResult.username;
            }
            
            logger.success('CRM: ✅ onWhatsApp data fetched');
          }
        } catch (e) {
          logger.warn('CRM: ❌ onWhatsApp failed:', e.message);
        }
        
        // 5. Try to get contact info from store
        try {
          const contact = sock.store?.contacts?.[targetJid];
          if (contact) {
            logger.info('CRM: ✅ Contact store data found');
            
            if (contact.name && !username) {
              // Bisa jadi contact.name adalah username
              logger.info('CRM: Contact name: ' + contact.name);
            }
          }
        } catch (e) {
          // Silent
        }
        
      } catch (error) {
        logger.error('CRM: Error in identity resolution:', error.message);
      }
      
      // ==== BUILD CLEAN REPORT ====
      let responseText = '╔═══════════════════════════════╗\n';
      responseText += '║  🔍 CRM ULTRA DEEP SCANNER   ║\n';
      responseText += '╚═══════════════════════════════╝\n\n';
      
      // Scanner Info
      responseText += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
      responseText += '👮 *SCANNER INFO*\n';
      responseText += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
      responseText += '📱 Your Number: `' + sender + '`\n';
      responseText += '✅ Access: *Granted*\n';
      responseText += '🕐 Scan Time: ' + new Date().toLocaleString('id-ID', {timeZone: 'Asia/Jakarta'}) + '\n\n';
      
      // Target Identity
      responseText += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
      responseText += '🎯 *TARGET IDENTITY*\n';
      responseText += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
      
      if (username) {
        responseText += '🆔 Username: `@' + username + '`\n';
      } else {
        responseText += '🆔 Username: ❌ *Not Found*\n';
      }
      
      responseText += '👤 Push Name: `' + pushName + '`\n';
      
      if (verifiedName) {
        responseText += '✅ Verified: `' + verifiedName + '`\n';
      }
      
      responseText += '📞 Phone: `' + realPhoneNumber + '`\n';
      responseText += '🔍 Method: `' + resolveMethod + '`\n';
      responseText += '🆔 LID: `' + targetLid + '`\n';
      responseText += '📍 JID: `' + targetJid + '`\n';
      
      if (isBusiness) {
        responseText += '🏢 Business: ✅ *Yes*\n';
      }
      
      if (status) {
        responseText += '💬 Status: "' + status + '"\n';
      }
      
      responseText += '\n';
      
      // Message Info
      responseText += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
      responseText += '📨 *MESSAGE INFO*\n';
      responseText += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
      responseText += '📝 Type: `' + msgType + '`\n';
      responseText += '🔑 Stanza: `' + stanzaId + '`\n';
      
      if (timestamp) {
        const msgDate = new Date(timestamp * 1000);
        responseText += '🕐 Sent: ' + msgDate.toLocaleString('id-ID', {timeZone: 'Asia/Jakarta'}) + '\n';
      }
      
      if (isGroup) {
        responseText += '\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
        responseText += '👥 *GROUP INFO*\n';
        responseText += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
        responseText += '📍 JID: `' + msg.key.remoteJid + '`\n';
        responseText += '🆔 ID: `' + msg.key.remoteJid.split('@')[0] + '`\n';
        responseText += '📸 Profile: ' + (groupProfilePic ? '✅ Available' : '❌ None') + '\n';
      }
      
      responseText += '\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
      responseText += '📸 *PROFILE PICTURES*\n';
      responseText += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
      responseText += '👤 Target: ' + (targetProfilePic ? '✅ Found' : '❌ Not Found') + '\n';
      if (isGroup) {
        responseText += '👥 Group: ' + (groupProfilePic ? '✅ Found' : '❌ Not Found') + '\n';
      }
      
      // Send main report
      await sock.sendMessage(chatId, { text: responseText }, { quoted: msg });
      
      // Send profile pictures
      if (targetProfilePic) {
        try {
          await sock.sendMessage(chatId, {
            image: { url: targetProfilePic },
            caption: '📸 *TARGET PROFILE PICTURE*\n\n' +
                    '👤 ' + pushName + '\n' +
                    (username ? '🆔 @' + username + '\n' : '') +
                    '📞 ' + realPhoneNumber
          }, { quoted: msg });
          logger.success('CRM: Target profile sent');
        } catch (e) {
          logger.error('CRM: Failed to send target profile');
        }
      }
      
      if (groupProfilePic) {
        try {
          await sock.sendMessage(chatId, {
            image: { url: groupProfilePic },
            caption: '👥 *GROUP PROFILE PICTURE*\n\n' +
                    '🆔 ' + msg.key.remoteJid.split('@')[0]
          }, { quoted: msg });
          logger.success('CRM: Group profile sent');
        } catch (e) {
          logger.error('CRM: Failed to send group profile');
        }
      }
      
      // ==== RAW METADATA (UNTUK ANALISA MANUAL) ====
      const rawMetadata = {
        scanner: {
          yourNumber: sender,
          scanTime: new Date().toISOString(),
          timezone: 'Asia/Jakarta'
        },
        target: {
          username: username || null,
          pushName: pushName,
          verifiedName: verifiedName,
          realPhone: realPhoneNumber,
          lid: targetLid,
          jid: targetJid,
          isBusiness: isBusiness,
          status: status,
          resolveMethod: resolveMethod,
          hasProfilePic: !!targetProfilePic
        },
        message: {
          type: msgType,
          stanzaId: stanzaId,
          timestamp: timestamp,
          timestampISO: timestamp ? new Date(timestamp * 1000).toISOString() : null
        },
        context: {
          isGroup: isGroup,
          participant: contextInfo?.participant || null,
          remoteJid: msg.key.remoteJid,
          groupId: isGroup ? msg.key.remoteJid.split('@')[0] : null,
          hasGroupProfilePic: !!groupProfilePic
        },
        rawData: {
          contextInfo: contextInfo ? {
            participant: contextInfo.participant,
            remoteJid: contextInfo.remoteJid,
            quotedMessage: Object.keys(contextInfo.quotedMessage || {}),
            stanzaId: contextInfo.stanzaId,
            quotedParticipant: contextInfo.quotedParticipant,
            quotedRemoteJid: contextInfo.quotedRemoteJid
          } : null,
          onWhatsAppResult: onWhatsAppResult,
          msgKey: {
            remoteJid: msg.key.remoteJid,
            fromMe: msg.key.fromMe,
            id: msg.key.id,
            participant: msg.key.participant
          }
        }
      };
      
      // Send RAW metadata
      const rawText = '╔═══════════════════════════════╗\n' +
                     '║   🔧 RAW METADATA (MANUAL)   ║\n' +
                     '╚═══════════════════════════════╝\n\n' +
                     '```json\n' + 
                     JSON.stringify(rawMetadata, null, 2) + 
                     '\n```\n\n' +
                     '⚠️ *Data mentah untuk analisa manual*\n' +
                     '📝 Cek field `rawData` untuk detail lengkap';
      
      await sock.sendMessage(chatId, { text: rawText }, { quoted: msg });
      
      logger.success('CRM: ✅ ULTRA DEEP scan completed');
      
    } catch (error) {
      logger.error('CRM command error:', error);
      await sock.sendMessage(chatId, { 
        text: '❌ *CRM Error*\n\n' +
              '```\n' + error.message + '\n```\n\n' +
              error.stack 
      }, { quoted: msg });
    }
  }
};
