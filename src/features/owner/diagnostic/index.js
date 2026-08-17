import logger from '../../../utils/logger.js';

/**
 * Diagnostic Command
 * Check what features are available in baileys-mbuilder
 */
export default {
  name: 'diagnostic',
  aliases: ['diag', 'check'],
  category: 'owner',
  description: 'Check baileys features availability',
  usage: 'diagnostic',
  ownerOnly: true,
  
  async execute(sock, msg, args) {
    const chatId = msg.key.remoteJid;
    
    try {
      logger.info('[Diagnostic] Checking baileys features...');
      
      // Check available functions on sock
      const features = {
        // Rich message helpers
        sendTable: typeof sock.sendTable === 'function',
        sendCodeBlock: typeof sock.sendCodeBlock === 'function',
        sendMarkdown: typeof sock.sendMarkdown === 'function',
        sendList: typeof sock.sendList === 'function',
        sendLatex: typeof sock.sendLatex === 'function',
        sendLatexImage: typeof sock.sendLatexImage === 'function',
        sendRichMessage: typeof sock.sendRichMessage === 'function',
        
        // Interactive helpers
        generateCombinedButtons: typeof sock.generateCombinedButtons === 'function',
        
        // Voice call
        initiateCall: typeof sock.initiateCall === 'function',
        
        // Username
        checkUsername: typeof sock.checkUsername === 'function',
        setUsername: typeof sock.setUsername === 'function',
        
        // Newsletter
        newsletterSubscribed: typeof sock.newsletterSubscribed === 'function',
        
        // Core functions
        sendMessage: typeof sock.sendMessage === 'function',
        generateWAMessageFromContent: typeof sock.generateWAMessageFromContent === 'function'
      };
      
      // Count available vs missing
      const available = Object.values(features).filter(v => v === true).length;
      const missing = Object.values(features).filter(v => v === false).length;
      const total = Object.keys(features).length;
      
      // Build report
      let report = `*Baileys Features Diagnostic*\n\n`;
      report += `Package: @teamolduser/baileys\n`;
      report += `Available: ${available}/${total}\n`;
      report += `Missing: ${missing}/${total}\n\n`;
      
      report += `*Rich Message Helpers:*\n`;
      report += `${features.sendTable ? '✅' : '❌'} sendTable\n`;
      report += `${features.sendCodeBlock ? '✅' : '❌'} sendCodeBlock\n`;
      report += `${features.sendMarkdown ? '✅' : '❌'} sendMarkdown\n`;
      report += `${features.sendList ? '✅' : '❌'} sendList\n`;
      report += `${features.sendLatex ? '✅' : '❌'} sendLatex\n`;
      report += `${features.sendLatexImage ? '✅' : '❌'} sendLatexImage\n`;
      report += `${features.sendRichMessage ? '✅' : '❌'} sendRichMessage\n\n`;
      
      report += `*Interactive Helpers:*\n`;
      report += `${features.generateCombinedButtons ? '✅' : '❌'} generateCombinedButtons\n\n`;
      
      report += `*Advanced Features:*\n`;
      report += `${features.initiateCall ? '✅' : '❌'} initiateCall (voice call)\n`;
      report += `${features.checkUsername ? '✅' : '❌'} checkUsername\n`;
      report += `${features.setUsername ? '✅' : '❌'} setUsername\n`;
      report += `${features.newsletterSubscribed ? '✅' : '❌'} newsletterSubscribed\n\n`;
      
      report += `*Core Functions:*\n`;
      report += `${features.sendMessage ? '✅' : '❌'} sendMessage\n`;
      report += `${features.generateWAMessageFromContent ? '✅' : '❌'} generateWAMessageFromContent\n\n`;
      
      // Check package info
      try {
        const { readFileSync } = await import('fs');
        const packageJson = JSON.parse(readFileSync('./node_modules/@teamolduser/baileys/package.json', 'utf8'));
        report += `*Package Info:*\n`;
        report += `Version: ${packageJson.version}\n`;
        report += `Name: ${packageJson.name}\n`;
      } catch (e) {
        report += `*Package Info:* Not available\n`;
      }
      
      // Additional checks
      report += `\n*Environment:*\n`;
      report += `Node: ${process.version}\n`;
      report += `Platform: ${process.platform}\n`;
      
      await sock.sendMessage(chatId, { text: report }, { quoted: msg });
      
      logger.success('[Diagnostic] Report sent');
      logger.info(`[Diagnostic] Available: ${available}/${total}, Missing: ${missing}/${total}`);
      
      // Log missing features
      if (missing > 0) {
        const missingList = Object.entries(features)
          .filter(([k, v]) => !v)
          .map(([k]) => k);
        logger.warn('[Diagnostic] Missing features:', missingList.join(', '));
      }
      
    } catch (error) {
      logger.error('[Diagnostic] Error:', error);
      await sock.sendMessage(chatId, {
        text: `Error running diagnostic: ${error.message}`
      }, { quoted: msg });
    }
  }
};
