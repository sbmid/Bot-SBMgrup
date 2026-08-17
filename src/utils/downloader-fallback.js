/**
 * Downloader Fallback System
 * Try multiple scrapers/APIs until one succeeds
 */

/**
 * Try downloaders with fallback
 * @param {Array} downloaders - Array of {name, fn} objects
 * @param {object} context - Message context with sock, msg
 * @param {any} input - URL or query
 * @returns {Promise<object>} - {success, data, method}
 */
export async function tryWithFallback(downloaders, context, input) {
  const { sock, msg } = context;
  const results = [];
  
  for (let i = 0; i < downloaders.length; i++) {
    const downloader = downloaders[i];
    const isLast = i === downloaders.length - 1;
    const isPrimary = i === 0;
    
    try {
      console.log(`[Fallback] Trying method ${i + 1}/${downloaders.length}: ${downloader.name}`);
      
      // Notify user (except for primary on first try)
      if (!isPrimary) {
        await sock.sendMessage(msg.key.remoteJid, {
          text: 'Trying backup method...'
        }, { quoted: msg });
      }
      
      // Try downloader
      const result = await downloader.fn(input);
      
      if (result && result.success) {
        console.log(`[Fallback] Success with: ${downloader.name}`);
        return {
          success: true,
          data: result.data,
          method: downloader.name,
          attempt: i + 1
        };
      }
      
      // Failed, store error
      results.push({
        method: downloader.name,
        success: false,
        error: result?.error || 'Unknown error'
      });
      
    } catch (error) {
      console.error(`[Fallback] ${downloader.name} error:`, error.message);
      
      results.push({
        method: downloader.name,
        success: false,
        error: error.message
      });
      
      // Notify if not last
      if (!isLast) {
        // Continue to next
        continue;
      }
    }
  }
  
  // All methods failed
  console.error('[Fallback] All methods failed');
  return {
    success: false,
    error: 'All download methods failed',
    attempts: results
  };
}

/**
 * Format fallback result message
 */
export function formatFallbackMessage(result) {
  if (result.success) {
    return `[+] Download success`;
  }
  
  // Failed
  let msg = '[-] Download failed\n\n';
  msg += 'Tried methods:\n';
  
  result.attempts.forEach((attempt, idx) => {
    msg += `${idx + 1}. ${attempt.error}\n`;
  });
  
  return msg;
}
