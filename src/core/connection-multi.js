/**
 * Multi-Session Connection Manager
 * Wrapper untuk SessionManager dengan backward compatibility
 */

import sessionManager from './session-manager.js';
import { handleMessage } from './message-handler.js';

// Fungsi untuk logging dengan timestamp
function log(message, level = 'info') {
  const timestamp = new Date().toISOString().replace('T', ' ').substr(0, 19);
  const prefix = {
    'info': '📘',
    'success': '✅',
    'error': '❌',
    'warn': '⚠️'
  }[level] || '📘';
  
  console.log(`[${timestamp}] ${prefix} ${message}`);
}

/**
 * Connect bot dengan multi-session support
 * Jika sessionId tidak diberikan, gunakan 'default'
 */
export async function connectBotMulti(sessionId = 'default', options = {}) {
  try {
    // Create session if not exists
    if (!sessionManager.hasSession(sessionId)) {
      await sessionManager.createSession(sessionId, {
        name: options.name || `Session ${sessionId}`
      });
      log(`Session ${sessionId} created`);
    }

    // Message handler wrapper
    const messageHandler = async (socket, msg, sid) => {
      // Handle message dengan session context
      await handleMessage(socket, msg, sid);
    };

    // Connect session
    await sessionManager.connectSession(sessionId, messageHandler);
    
    const session = sessionManager.getSession(sessionId);
    log(`Session ${sessionId} connecting...`);

    // Return socket (untuk backward compatibility)
    return session.socket;
  } catch (error) {
    log(`Error connecting session ${sessionId}: ${error.message}`, 'error');
    throw error;
  }
}

/**
 * Load semua existing sessions dan reconnect
 */
export async function loadAllSessions() {
  try {
    const sessionIds = await sessionManager.loadExistingSessions();
    
    if (sessionIds.length === 0) {
      // No existing sessions, create default
      log('No existing sessions found, creating default session');
      await connectBotMulti('default');
    } else {
      log(`Found ${sessionIds.length} existing session(s): ${sessionIds.join(', ')}`);
      
      // Auto-connect all existing sessions
      for (const sessionId of sessionIds) {
        try {
          await connectBotMulti(sessionId);
        } catch (error) {
          log(`Failed to connect session ${sessionId}: ${error.message}`, 'error');
        }
      }
    }
  } catch (error) {
    log(`Error loading sessions: ${error.message}`, 'error');
    throw error;
  }
}

/**
 * Get socket untuk session tertentu (untuk backward compatibility)
 */
export function getSocket(sessionId = 'default') {
  return sessionManager.getSocket(sessionId);
}

/**
 * Send message dari session tertentu
 */
export async function sendMessage(sessionId = 'default', jid, content, options = {}) {
  return await sessionManager.sendMessage(sessionId, jid, content, options);
}

export { sessionManager };
