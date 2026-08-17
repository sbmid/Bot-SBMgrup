import util from 'util';
import logger from '../../utils/logger.js';

/**
 * Eval Command (Owner Only - DANGEROUS!)
 * Execute JavaScript code
 */
export default {
  name: 'eval',
  aliases: ['>'],
  category: 'owner',
  description: 'Execute JavaScript code (owner only)',
  usage: 'eval <code>',
  ownerOnly: true,
  hidden: true,
  
  async execute(sock, msg, args) {
    const chatId = msg.key.remoteJid;
    
    if (!args || args.length === 0) {
      return await sock.sendMessage(chatId, {
        text: '[-] Usage: eval <code>'
      }, { quoted: msg });
    }
    
    const code = args.join(' ');
    
    try {
      logger.warn(`[Eval] Executing: ${code.substring(0, 100)}...`);
      
      let result = await eval(code);
      
      if (typeof result !== 'string') {
        result = util.inspect(result, { depth: 2 });
      }
      
      const output = `[+] *Eval Result*\n\n\`\`\`\n${result}\n\`\`\``;
      
      await sock.sendMessage(chatId, {
        text: output
      }, { quoted: msg });
      
      logger.success('[Eval] Executed successfully');
      
    } catch (error) {
      logger.error('[Eval] Error:', error);
      await sock.sendMessage(chatId, {
        text: `[-] *Eval Error*\n\n\`\`\`\n${error.message}\n\`\`\``
      }, { quoted: msg });
    }
  }
};
