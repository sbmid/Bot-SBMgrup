/**
 * Custom Response Manager
 * Handle custom responses per command
 */

import fs from 'fs';
import path from 'path';

const RESPONSES_FILE = path.join(process.cwd(), 'data', 'custom-responses.json');

/**
 * Load custom responses from file
 */
export function loadCustomResponses() {
  try {
    if (!fs.existsSync(RESPONSES_FILE)) {
      return {};
    }
    
    const data = fs.readFileSync(RESPONSES_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    console.error('[custom-response] Load error:', error.message);
    return {};
  }
}

/**
 * Save custom responses to file
 */
export function saveCustomResponses(responses) {
  try {
    const dataDir = path.dirname(RESPONSES_FILE);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    
    fs.writeFileSync(RESPONSES_FILE, JSON.stringify(responses, null, 2), 'utf-8');
    return true;
  } catch (error) {
    console.error('[custom-response] Save error:', error.message);
    return false;
  }
}

/**
 * Get custom response for a command
 * @param {string} commandName - Command name
 * @param {object} variables - Variables to replace (e.g., {latency: 123})
 * @returns {object|null} Response object or null
 */
export function getCustomResponse(commandName, variables = {}) {
  const responses = loadCustomResponses();
  const commandResponses = responses[commandName];
  
  if (!commandResponses || !commandResponses.enabled) {
    return null;
  }
  
  if (!commandResponses.responses || commandResponses.responses.length === 0) {
    return null;
  }
  
  // Pick random response
  const response = commandResponses.responses[
    Math.floor(Math.random() * commandResponses.responses.length)
  ];
  
  // Replace variables in content
  let content = response.content || '';
  
  for (const [key, value] of Object.entries(variables)) {
    content = content.replace(new RegExp(`\\{${key}\\}`, 'g'), value);
  }
  
  return {
    ...response,
    content
  };
}

/**
 * Replace template variables
 * @param {string} text - Text with variables
 * @param {object} context - Context object with msg, sock, etc
 * @returns {string} - Text with replaced variables
 */
export function replaceVariables(text, context) {
  const { msg, sock } = context;
  
  let result = text;
  
  // @tag - mention sender
  const sender = msg.key.participant || msg.key.remoteJid;
  const senderNumber = sender.split('@')[0];
  result = result.replace(/@tag/g, `@${senderNumber}`);
  
  // @taggrup - mention group (if in group)
  const isGroup = msg.key.remoteJid.endsWith('@g.us');
  if (isGroup) {
    result = result.replace(/@taggrup/g, msg.key.remoteJid);
  } else {
    result = result.replace(/@taggrup/g, '');
  }
  
  // @botname - bot name
  if (sock?.user) {
    const botNumber = sock.user.id.split(':')[0];
    result = result.replace(/@botname/g, `@${botNumber}`);
  }
  
  // {time} - current time
  const now = new Date();
  result = result.replace(/\{time\}/g, now.toLocaleTimeString('id-ID'));
  
  // {date} - current date
  result = result.replace(/\{date\}/g, now.toLocaleDateString('id-ID'));
  
  // {timestamp} - unix timestamp
  result = result.replace(/\{timestamp\}/g, Date.now().toString());
  
  return result;
}

/**
 * Add custom response for a command
 */
export function addCustomResponse(commandName, response) {
  const responses = loadCustomResponses();
  
  if (!responses[commandName]) {
    responses[commandName] = {
      enabled: true,
      responses: []
    };
  }
  
  // Generate ID if not provided
  if (!response.id) {
    response.id = 'custom_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }
  
  responses[commandName].responses.push(response);
  
  return saveCustomResponses(responses);
}

/**
 * Remove custom response
 */
export function removeCustomResponse(commandName, responseId) {
  const responses = loadCustomResponses();
  
  if (!responses[commandName] || !responses[commandName].responses) {
    return false;
  }
  
  responses[commandName].responses = responses[commandName].responses.filter(
    r => r.id !== responseId
  );
  
  return saveCustomResponses(responses);
}

/**
 * Update custom response
 */
export function updateCustomResponse(commandName, responseId, newData) {
  const responses = loadCustomResponses();
  
  if (!responses[commandName] || !responses[commandName].responses) {
    return false;
  }
  
  const index = responses[commandName].responses.findIndex(r => r.id === responseId);
  
  if (index === -1) {
    return false;
  }
  
  responses[commandName].responses[index] = {
    ...responses[commandName].responses[index],
    ...newData
  };
  
  return saveCustomResponses(responses);
}

/**
 * Toggle custom response for command
 */
export function toggleCustomResponse(commandName, enabled) {
  const responses = loadCustomResponses();
  
  if (!responses[commandName]) {
    responses[commandName] = {
      enabled: enabled,
      responses: []
    };
  } else {
    responses[commandName].enabled = enabled;
  }
  
  return saveCustomResponses(responses);
}
