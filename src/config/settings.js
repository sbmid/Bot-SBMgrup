import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// ESM __dirname equivalent
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Path ke config file
const configPath = path.join(process.cwd(), 'config', 'config.json');

// Cache config di memory
let configCache = null;

/**
 * Load configuration dari file
 */
export function loadConfig() {
  try {
    if (configCache) {
      return configCache;
    }
    
    if (!fs.existsSync(configPath)) {
      console.error('❌ Config file tidak ditemukan:', configPath);
      process.exit(1);
    }
    
    const rawData = fs.readFileSync(configPath, 'utf-8');
    configCache = JSON.parse(rawData);
    
    return configCache;
  } catch (error) {
    console.error('❌ Error loading config:', error.message);
    process.exit(1);
  }
}

/**
 * Check apakah nomor adalah owner
 */
export function isOwner(phoneNumber) {
  const config = loadConfig();
  
  let normalized = phoneNumber;
  if (phoneNumber.includes('@')) {
    normalized = phoneNumber.split('@')[0];
  }
  
  return config.owners.some(owner => {
    if (!owner) return false;
    const ownerNormalized = owner.split('@')[0];
    return ownerNormalized === normalized;
  });
}

/**
 * Check apakah nomor diizinkan (allowed JID)
 */
export function isAllowed(phoneNumber) {
  const config = loadConfig();
  
  if (!config.allowedJids || !Array.isArray(config.allowedJids)) {
    return false;
  }
  
  let normalized = phoneNumber;
  if (phoneNumber.includes('@')) {
    normalized = phoneNumber.split('@')[0];
  }
  
  return config.allowedJids.some(jid => {
    if (!jid) return false;
    const jidNormalized = jid.split('@')[0];
    return jidNormalized === normalized;
  });
}

/**
 * Get prefix dari config
 */
export function getPrefix() {
  const config = loadConfig();
  return config.prefix || '.';
}

/**
 * Get bot name
 */
export function getBotName() {
  const config = loadConfig();
  return config.botName || 'Bot WhatsApp';
}

/**
 * Get settings
 */
export function getSettings() {
  const config = loadConfig();
  return config.settings || {};
}

/**
 * Save config ke file
 */
export function saveConfig(newConfig) {
  try {
    fs.writeFileSync(configPath, JSON.stringify(newConfig, null, 2), 'utf-8');
    configCache = newConfig;
    return true;
  } catch (error) {
    console.error('❌ Error saving config:', error.message);
    return false;
  }
}

/**
 * Get all owners
 */
export function getOwners() {
  const config = loadConfig();
  return config.owners || [];
}

/**
 * Add owner
 */
export function addOwner(phoneNumber) {
  const config = loadConfig();
  
  if (!config.owners) {
    config.owners = [];
  }
  
  const normalized = phoneNumber.split('@')[0];
  const fullJid = normalized + '@s.whatsapp.net';
  
  if (config.owners.some(o => o.split('@')[0] === normalized)) {
    return false;
  }
  
  config.owners.push(fullJid);
  return saveConfig(config);
}

/**
 * Remove owner
 */
export function removeOwner(phoneNumber) {
  const config = loadConfig();
  
  if (!config.owners || !Array.isArray(config.owners)) {
    return false;
  }
  
  const normalized = phoneNumber.split('@')[0];
  
  const initialLength = config.owners.length;
  config.owners = config.owners.filter(o => o.split('@')[0] !== normalized);
  
  if (config.owners.length === initialLength) {
    return false;
  }
  
  return saveConfig(config);
}

/**
 * Reload config dari file (clear cache)
 */
export function reloadConfig() {
  configCache = null;
  return loadConfig();
}
