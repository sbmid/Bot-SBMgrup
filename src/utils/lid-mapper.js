const fs = require('fs');
const path = require('path');
const logger = require('./logger');

// Path ke mapping database
const mappingPath = path.join(process.cwd(), 'temp', 'lid-mapping.json');

// In-memory cache
let mappingCache = null;

/**
 * Load mapping dari file
 */
function loadMapping() {
  try {
    if (mappingCache) {
      return mappingCache;
    }
    
    if (!fs.existsSync(mappingPath)) {
      // Create empty mapping
      const emptyMapping = { mappings: {}, lastUpdate: null };
      saveMapping(emptyMapping);
      return emptyMapping;
    }
    
    const rawData = fs.readFileSync(mappingPath, 'utf-8');
    mappingCache = JSON.parse(rawData);
    
    return mappingCache;
  } catch (error) {
    logger.error('LID Mapper: Error loading mapping:', error.message);
    return { mappings: {}, lastUpdate: null };
  }
}

/**
 * Save mapping ke file
 */
function saveMapping(mapping) {
  try {
    const tempDir = path.join(process.cwd(), 'temp');
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }
    
    fs.writeFileSync(mappingPath, JSON.stringify(mapping, null, 2), 'utf-8');
    mappingCache = mapping;
    
    return true;
  } catch (error) {
    logger.error('LID Mapper: Error saving mapping:', error.message);
    return false;
  }
}

/**
 * Add mapping LID → Real Phone
 * @param {string} lid - Local ID (e.g. 94300352282641)
 * @param {string} realPhone - Real phone number (e.g. 6283809720392)
 * @param {string} pushName - Push name/contact name
 */
function addMapping(lid, realPhone, pushName = null) {
  try {
    const mapping = loadMapping();
    
    // Add or update mapping
    mapping.mappings[lid] = {
      realPhone: realPhone,
      pushName: pushName,
      lastSeen: new Date().toISOString(),
      count: (mapping.mappings[lid]?.count || 0) + 1
    };
    
    mapping.lastUpdate = new Date().toISOString();
    
    saveMapping(mapping);
    
    logger.info('LID Mapper: Added mapping ' + lid + ' → ' + realPhone);
    
    return true;
  } catch (error) {
    logger.error('LID Mapper: Error adding mapping:', error.message);
    return false;
  }
}

/**
 * Get real phone from LID
 * @param {string} lid - Local ID
 * @returns {object|null} - { realPhone, pushName, lastSeen } or null
 */
function getMapping(lid) {
  try {
    const mapping = loadMapping();
    
    if (mapping.mappings[lid]) {
      return mapping.mappings[lid];
    }
    
    return null;
  } catch (error) {
    logger.error('LID Mapper: Error getting mapping:', error.message);
    return null;
  }
}

/**
 * Get all mappings
 */
function getAllMappings() {
  try {
    const mapping = loadMapping();
    return mapping.mappings || {};
  } catch (error) {
    logger.error('LID Mapper: Error getting all mappings:', error.message);
    return {};
  }
}

/**
 * Auto-collect mapping from message
 * Call this di message handler untuk auto-collect
 */
function autoCollect(msg) {
  try {
    const chatId = msg.key.remoteJid;
    const isGroup = chatId.endsWith('@g.us');
    
    // Only collect from private chat
    if (!isGroup) {
      const lid = chatId.split('@')[0];
      
      // Check if it's LID format (contains @lid)
      if (chatId.includes('@lid')) {
        // This is LID, need to find real phone
        // We can't get real phone from private chat directly
        // But we can store the LID
        return false;
      }
      
      // This is real phone (@s.whatsapp.net)
      if (chatId.includes('@s.whatsapp.net')) {
        const realPhone = lid;
        const pushName = msg.pushName || null;
        
        // Store mapping realPhone → realPhone (for consistency)
        addMapping(realPhone, realPhone, pushName);
        
        logger.info('LID Mapper: Auto-collected from private chat - ' + realPhone);
        return true;
      }
    } else {
      // From group - get participant
      const participant = msg.key.participant;
      
      if (participant) {
        const lid = participant.split('@')[0];
        const pushName = msg.pushName || null;
        
        // Check format
        if (participant.includes('@lid')) {
          // This is LID - store it but no real phone yet
          // We'll need to query WhatsApp API or wait for private chat
        } else if (participant.includes('@s.whatsapp.net')) {
          // This is real phone
          const realPhone = lid;
          addMapping(realPhone, realPhone, pushName);
          
          logger.info('LID Mapper: Auto-collected from group - ' + realPhone);
          return true;
        }
      }
    }
    
    return false;
  } catch (error) {
    logger.error('LID Mapper: Error auto-collecting:', error.message);
    return false;
  }
}

/**
 * Resolve LID to Real Phone
 * Try multiple methods: mapping cache, WhatsApp API, etc
 */
async function resolveLid(sock, lid) {
  try {
    // Method 1: Check mapping cache
    const cached = getMapping(lid);
    if (cached && cached.realPhone && cached.realPhone !== lid) {
      logger.info('LID Mapper: Resolved from cache - ' + lid + ' → ' + cached.realPhone);
      return cached.realPhone;
    }
    
    // Method 2: Query WhatsApp API
    try {
      const result = await sock.onWhatsApp(lid);
      
      if (result && result.length > 0) {
        const waInfo = result[0];
        
        if (waInfo.jid) {
          const realPhone = waInfo.jid.split('@')[0];
          
          // Save to mapping
          addMapping(lid, realPhone, null);
          
          logger.success('LID Mapper: Resolved from WhatsApp API - ' + lid + ' → ' + realPhone);
          return realPhone;
        }
      }
    } catch (apiError) {
      logger.warn('LID Mapper: WhatsApp API failed:', apiError.message);
    }
    
    // Method 3: Return LID itself (fallback)
    logger.warn('LID Mapper: Could not resolve LID - ' + lid);
    return lid;
    
  } catch (error) {
    logger.error('LID Mapper: Error resolving LID:', error.message);
    return lid;
  }
}

module.exports = {
  addMapping,
  getMapping,
  getAllMappings,
  autoCollect,
  resolveLid
};
