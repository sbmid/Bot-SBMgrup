import { isOwner, getPrefix } from '../config/settings.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Global state untuk bot responding
let botResponding = true;

// Cache loaded commands
let commandsCache = [];
let commandsLoaded = false;

/**
 * Set bot responding state
 */
export function setBotResponding(value) {
  botResponding = value;
}

/**
 * Get bot responding state
 */
export function isBotResponding() {
  return botResponding;
}

/**
 * Load semua commands dari features folder (with caching)
 */
export async function loadCommands() {
  // Return cache if already loaded
  if (commandsLoaded && commandsCache.length > 0) {
    return commandsCache;
  }
  
  const commands = [];
  const featuresPath = path.join(__dirname, '..', 'features');
  
  // Categories to load
  const categories = ['general', 'owner', 'downloader', 'sticker', 'info', 'ai', 'games', 'tools', 'searching'];
  
  for (const category of categories) {
    const categoryPath = path.join(featuresPath, category);
    
    // Check jika folder exist
    if (!fs.existsSync(categoryPath)) {
      continue;
    }
    
    // Try loading from index.js first (new format - array of commands)
    const indexPath = path.join(categoryPath, 'index.js');
    console.log(`[DEBUG] Checking for ${category}/index.js at ${indexPath}`);
    
    if (fs.existsSync(indexPath)) {
      console.log(`[DEBUG] Found ${category}/index.js, attempting to load...`);
      
      try {
        const module = await import(`file:///${indexPath.replace(/\\/g, '/')}`);
        console.log(`[DEBUG] Module loaded, checking format...`);
        
        const commandArray = module.default;
        
        if (Array.isArray(commandArray)) {
          // New format: index.js exports array of command objects 
          console.log(`[DEBUG] ${category}/index.js exports array with ${commandArray.length} commands`);
          
          for (const cmdObj of commandArray) {
            if (!cmdObj.name || !cmdObj.execute) {
              console.log(`⚠️  Skipping invalid command in ${category}/index.js`);
              continue;
            }
            
            // Register main command
            commands.push({
              name: cmdObj.name.toLowerCase(),
              handler: async (context) => {
                return await cmdObj.execute(context.sock, context.msg, context.args);
              },
              info: {
                name: cmdObj.name,
                case: [cmdObj.name, ...(cmdObj.aliases || [])],
                description: cmdObj.description || '',
                owner: cmdObj.ownerOnly || false,
                hidden: cmdObj.hidden || false
              },
              category: category,
              ownerOnly: cmdObj.ownerOnly || false
            });
            
            // Register aliases
            if (cmdObj.aliases && Array.isArray(cmdObj.aliases)) {
              for (const alias of cmdObj.aliases) {
                commands.push({
                  name: alias.toLowerCase(),
                  handler: async (context) => {
                    return await cmdObj.execute(context.sock, context.msg, context.args);
                  },
                  info: {
                    name: cmdObj.name,
                    case: [cmdObj.name, ...(cmdObj.aliases || [])],
                    description: cmdObj.description || '',
                    owner: cmdObj.ownerOnly || false,
                    hidden: cmdObj.hidden || false
                  },
                  category: category,
                  ownerOnly: cmdObj.ownerOnly || false
                });
              }
            }
          }
          
          console.log(`✅ Loaded: ${category}/index.js (${commandArray.length} commands)`);
          continue; // Skip loading individual files
        }
      } catch (error) {
        console.error(`❌ Error loading ${category}/index.js:`, error.message);
      }
    }
    
    // Load all .js files in category folder (old format - 1 file = 1 command)
    const files = fs.readdirSync(categoryPath);
    
    for (const file of files) {
      if (!file.endsWith('.js') || file === 'index.js') {
        continue;
      }
      
      try {
        const filePath = path.join(categoryPath, file);
        const module = await import(`file:///${filePath.replace(/\\/g, '/')}`);
        
        if (!module.default || !module.info) {
          console.log(`⚠️  Skipping ${category}/${file} - missing default export or info`);
          continue;
        }
        
        const handler = module.default;
        const info = module.info;
        
        // Register all command aliases
        for (const cmdName of info.case || []) {
          commands.push({
            name: cmdName.toLowerCase(),
            handler: handler,
            info: info,
            category: category,
            ownerOnly: info.owner || false
          });
        }
        
        console.log(`✅ Loaded: ${category}/${file}`);
      } catch (error) {
        console.error(`❌ Error loading ${category}/${file}:`, error.message);
      }
    }
  }
  
  // Cache the results
  commandsCache = commands;
  commandsLoaded = true;
  
  console.log(`\n📦 Total commands loaded: ${commands.length}\n`);
  
  return commands;
}

/**
 * Reload commands (clear cache)
 */
export async function reloadCommands() {
  commandsCache = [];
  commandsLoaded = false;
  return await loadCommands();
}

/**
 * Parse command dari text message
 */
export function parseCommand(text) {
  if (!text || typeof text !== 'string') {
    return null;
  }
  
  const prefix = getPrefix();
  
  // Trim whitespace
  text = text.trim();
  
  // Regex untuk parse command
  const withPrefixRegex = new RegExp(`^\\${prefix}([a-zA-Z0-9]+)\\s*(.*)$`);
  const withoutPrefixRegex = /^([a-zA-Z0-9]+)\s*(.*)$/;
  
  let match;
  let hasPrefix = false;
  
  // Try with prefix first
  match = text.match(withPrefixRegex);
  if (match) {
    hasPrefix = true;
  } else {
    // Try without prefix
    match = text.match(withoutPrefixRegex);
  }
  
  if (!match) {
    return null;
  }
  
  const commandName = match[1].toLowerCase();
  const argsString = match[2].trim();
  const args = argsString ? argsString.split(/\s+/) : [];
  
  return {
    commandName,
    args,
    argsString,
    hasPrefix
  };
}

/**
 * Find command by name or alias
 */
export function findCommand(commandName, commands) {
  return commands.find(cmd => {
    if (cmd.name === commandName) return true;
    if (cmd.aliases && cmd.aliases.includes(commandName)) return true;
    return false;
  });
}

/**
 * Route command ke handler yang sesuai
 */
export async function routeCommand(sock, msg, parsed, sessionId = 'default') {
  try {
    // Load all commands
    const commands = await loadCommands();
    
    if (commands.length === 0) {
      console.warn('⚠️  Tidak ada commands yang ter-load');
      return;
    }
    
    // Handle button callbacks
    if (parsed.isCallback) {
      const callbackId = parsed.callbackId;
      
      // Find command that handles this callback
      const commandName = callbackId.split('_')[0];
      const command = commands.find(cmd => cmd.name === commandName);
      
      if (command && typeof command.info.handleCallback === 'function') {
        console.log(`📤 Executing callback: ${callbackId} for ${command.name}`);
        await command.info.handleCallback(sock, msg, callbackId);
        return;
      } else {
        console.log(`⚠️  No callback handler for: ${callbackId}`);
        return;
      }
    }
    
    // Find command
    const command = commands.find(cmd => cmd.name === parsed.commandName);
    
    if (!command) {
      // Command tidak ditemukan, ignore (silent)
      return;
    }
    
    // Get sender info
    const chatId = msg.key.remoteJid;
    const isGroup = chatId.endsWith('@g.us');
    
    // Get actual sender number
    let senderNumber;
    if (isGroup) {
      senderNumber = msg.key.participant?.split('@')[0] || chatId.split('@')[0];
    } else {
      senderNumber = chatId.split('@')[0];
    }
    
    // Check owner permission
    if (command.ownerOnly) {
      if (!isOwner(senderNumber)) {
        console.log(`⚠️  ${senderNumber} mencoba command owner: ${command.name}`);
        return;
      }
    }
    
    // Execute command dengan context
    console.log(`📤 Executing command: ${command.name} from ${senderNumber}`);
    
    const context = {
      sock,
      msg,
      args: parsed.args,
      command: parsed.commandName,
      sender: senderNumber,
      chatId,
      isGroup,
      sessionId
    };
    
    await command.handler(context);
    
  } catch (error) {
    console.error('❌ Error routing command:', error);
    
    // Reply user dengan error message (generic)
    try {
      await sock.sendMessage(msg.key.remoteJid, {
        text: '❌ Terjadi error saat memproses command. Coba lagi nanti.'
      }, { quoted: msg });
    } catch (replyError) {
      console.error('❌ Error sending error message:', replyError);
    }
  }
}
