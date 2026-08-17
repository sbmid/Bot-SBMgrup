/**
 * Session Manager - Mengelola multiple WhatsApp sessions
 * Setiap session punya connection, auth, dan message handler sendiri
 */

import { makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } from '@whiskeysockets/baileys';
import pino from 'pino';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class SessionManager {
  constructor() {
    this.sessions = new Map(); // sessionId -> session object
    this.messageHandlers = new Map(); // sessionId -> message handler
    this.qrCodeCallbacks = new Map(); // sessionId -> QR code callback
    this.statusCallbacks = new Map(); // sessionId -> status callback
  }

  /**
   * Get all sessions
   */
  getAllSessions() {
    const sessionsArray = [];
    this.sessions.forEach((session, sessionId) => {
      sessionsArray.push({
        id: sessionId,
        connected: session.connected,
        phone: session.phone,
        name: session.name,
        connectionState: session.connectionState,
        qrCode: session.qrCode,
        createdAt: session.createdAt
      });
    });
    return sessionsArray;
  }

  /**
   * Get specific session
   */
  getSession(sessionId) {
    return this.sessions.get(sessionId);
  }

  /**
   * Check if session exists
   */
  hasSession(sessionId) {
    return this.sessions.has(sessionId);
  }

  /**
   * Create new session
   */
  async createSession(sessionId, options = {}) {
    if (this.sessions.has(sessionId)) {
      throw new Error(`Session ${sessionId} already exists`);
    }

    // Create session folder
    const sessionPath = path.join(process.cwd(), 'session', sessionId);
    if (!fs.existsSync(sessionPath)) {
      fs.mkdirSync(sessionPath, { recursive: true });
    }

    // Initialize session object
    const session = {
      id: sessionId,
      connected: false,
      phone: null,
      name: options.name || `Session ${sessionId}`,
      connectionState: 'disconnected',
      qrCode: null,
      socket: null,
      createdAt: new Date().toISOString(),
      ...options
    };

    this.sessions.set(sessionId, session);
    return session;
  }

  /**
   * Connect session to WhatsApp
   */
  async connectSession(sessionId, messageHandler) {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`Session ${sessionId} not found`);
    }

    if (session.connected) {
      throw new Error(`Session ${sessionId} is already connected`);
    }

    const sessionPath = path.join(process.cwd(), 'session', sessionId);
    
    try {
      // Load auth state
      const { state, saveCreds } = await useMultiFileAuthState(sessionPath);
      const { version } = await fetchLatestBaileysVersion();

      // Create socket
      const socket = makeWASocket({
        version,
        auth: state,
        printQRInTerminal: false,
        logger: pino({ level: 'silent' }),
        browser: ['Bot WhatsApp', 'Chrome', '1.0.0'],
        generateHighQualityLinkPreview: true
      });

      session.socket = socket;
      session.connectionState = 'connecting';

      // Handle connection updates
      socket.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect, qr } = update;

        // QR Code
        if (qr) {
          session.qrCode = qr;
          session.connectionState = 'qr';
          
          // Call QR callback if registered
          const qrCallback = this.qrCodeCallbacks.get(sessionId);
          if (qrCallback) {
            qrCallback(qr);
          }
        }

        // Connection state
        if (connection === 'close') {
          const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
          
          session.connected = false;
          session.connectionState = 'disconnected';
          session.socket = null;

          // Call status callback
          const statusCallback = this.statusCallbacks.get(sessionId);
          if (statusCallback) {
            statusCallback({
              connected: false,
              reason: lastDisconnect?.error?.message,
              shouldReconnect
            });
          }

          // Auto reconnect
          if (shouldReconnect) {
            console.log(`[${sessionId}] Connection closed, reconnecting...`);
            setTimeout(() => {
              this.connectSession(sessionId, messageHandler).catch(console.error);
            }, 3000);
          }
        } else if (connection === 'open') {
          session.connected = true;
          session.connectionState = 'connected';
          session.qrCode = null;
          session.phone = socket.user?.id;

          console.log(`[${sessionId}] ✅ Connected to WhatsApp: ${session.phone}`);

          // Auto-rename session if it's a temp session
          if (sessionId.startsWith('temp_') && session.phone) {
            const phoneNumber = session.phone.split('@')[0].split(':')[0];
            const newSessionId = phoneNumber;
            
            console.log(`[${sessionId}] 🔄 Renaming session to: ${newSessionId}`);
            
            // Rename session
            try {
              await this.renameSession(sessionId, newSessionId);
              console.log(`[${newSessionId}] ✅ Session renamed successfully`);
            } catch (error) {
              console.error(`[${sessionId}] ❌ Failed to rename session:`, error.message);
            }
          }

          // Call status callback
          const statusCallback = this.statusCallbacks.get(sessionId);
          if (statusCallback) {
            statusCallback({
              connected: true,
              phone: session.phone
            });
          }
        }
      });

      // Save credentials
      socket.ev.on('creds.update', saveCreds);

      // Handle messages
      if (messageHandler) {
        this.messageHandlers.set(sessionId, messageHandler);
        socket.ev.on('messages.upsert', async ({ messages }) => {
          for (const msg of messages) {
            if (!msg.message) continue;
            await messageHandler(socket, msg, sessionId);
          }
        });
      }

      return session;
    } catch (error) {
      session.connectionState = 'error';
      console.error(`[${sessionId}] Connection error:`, error);
      throw error;
    }
  }

  /**
   * Disconnect session
   */
  async disconnectSession(sessionId) {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`Session ${sessionId} not found`);
    }

    if (session.socket) {
      await session.socket.logout();
      session.socket = null;
    }

    session.connected = false;
    session.connectionState = 'disconnected';
    session.qrCode = null;

    console.log(`[${sessionId}] Disconnected from WhatsApp`);
  }

  /**
   * Delete session (disconnect + remove files)
   */
  async deleteSession(sessionId) {
    // Disconnect first
    if (this.sessions.has(sessionId)) {
      try {
        await this.disconnectSession(sessionId);
      } catch (error) {
        console.error(`Error disconnecting session ${sessionId}:`, error);
      }
    }

    // Remove session folder
    const sessionPath = path.join(process.cwd(), 'session', sessionId);
    if (fs.existsSync(sessionPath)) {
      fs.rmSync(sessionPath, { recursive: true, force: true });
    }

    // Remove from maps
    this.sessions.delete(sessionId);
    this.messageHandlers.delete(sessionId);
    this.qrCodeCallbacks.delete(sessionId);
    this.statusCallbacks.delete(sessionId);

    console.log(`[${sessionId}] Session deleted`);
  }

  /**
   * Register QR code callback
   */
  onQRCode(sessionId, callback) {
    this.qrCodeCallbacks.set(sessionId, callback);
  }

  /**
   * Register status callback
   */
  onStatus(sessionId, callback) {
    this.statusCallbacks.set(sessionId, callback);
  }

  /**
   * Send message from specific session
   */
  async sendMessage(sessionId, jid, content, options = {}) {
    const session = this.sessions.get(sessionId);
    if (!session || !session.socket || !session.connected) {
      throw new Error(`Session ${sessionId} is not connected`);
    }

    return await session.socket.sendMessage(jid, content, options);
  }

  /**
   * Get socket for specific session
   */
  getSocket(sessionId) {
    const session = this.sessions.get(sessionId);
    return session?.socket;
  }

  /**
   * Load existing sessions from filesystem
   */
  async loadExistingSessions() {
    const sessionBaseDir = path.join(process.cwd(), 'session');
    
    if (!fs.existsSync(sessionBaseDir)) {
      fs.mkdirSync(sessionBaseDir, { recursive: true });
      return [];
    }

    const sessionDirs = fs.readdirSync(sessionBaseDir)
      .filter(dir => {
        const fullPath = path.join(sessionBaseDir, dir);
        return fs.statSync(fullPath).isDirectory();
      });

    const loadedSessions = [];
    for (const sessionId of sessionDirs) {
      try {
        await this.createSession(sessionId, { name: `Session ${sessionId}` });
        loadedSessions.push(sessionId);
        console.log(`[SessionManager] Loaded existing session: ${sessionId}`);
      } catch (error) {
        console.error(`[SessionManager] Error loading session ${sessionId}:`, error.message);
      }
    }

    return loadedSessions;
  }

  /**
   * Rename session (move folder and update internal state)
   */
  async renameSession(oldSessionId, newSessionId) {
    const oldSession = this.sessions.get(oldSessionId);
    if (!oldSession) {
      throw new Error(`Session ${oldSessionId} not found`);
    }

    // Check if new session ID already exists
    if (this.sessions.has(newSessionId)) {
      throw new Error(`Session ${newSessionId} already exists`);
    }

    const oldPath = path.join(process.cwd(), 'session', oldSessionId);
    const newPath = path.join(process.cwd(), 'session', newSessionId);

    // Rename folder
    if (fs.existsSync(oldPath)) {
      fs.renameSync(oldPath, newPath);
    }

    // Update internal state
    oldSession.id = newSessionId;
    oldSession.name = `Session ${newSessionId}`;
    
    this.sessions.delete(oldSessionId);
    this.sessions.set(newSessionId, oldSession);

    // Move callbacks
    const statusCallback = this.statusCallbacks.get(oldSessionId);
    if (statusCallback) {
      this.statusCallbacks.delete(oldSessionId);
      this.statusCallbacks.set(newSessionId, statusCallback);
    }

    const messageHandler = this.messageHandlers.get(oldSessionId);
    if (messageHandler) {
      this.messageHandlers.delete(oldSessionId);
      this.messageHandlers.set(newSessionId, messageHandler);
    }

    return newSessionId;
  }
}

// Singleton instance
const sessionManager = new SessionManager();

export default sessionManager;
