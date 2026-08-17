import express from 'express';
import cookieParser from 'cookie-parser';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import * as logger from '../utils/logger.js';
import { isAuthenticated, login, logout, checkAuth } from './auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class WebDashboard {
  constructor(botSock) {
    this.app = express();
    this.sock = botSock;
    this.port = process.env.WEB_PORT || 3000;
    
    this.setupMiddleware();
    this.setupRoutes();
  }
  
  setupMiddleware() {
    this.app.use(cookieParser());
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));
    this.app.use(express.static(path.join(__dirname, 'public')));
  }
  
  setupRoutes() {
    // ==========================================
    // PUBLIC ROUTES (No Auth Required)
    // ==========================================
    
    // Login page
    this.app.get('/login', (req, res) => {
      res.sendFile(path.join(__dirname, 'public', 'login.html'));
    });
    
    // Auth API endpoints
    this.app.post('/api/auth/login', login);
    this.app.post('/api/auth/logout', logout);
    this.app.get('/api/auth/check', checkAuth);
    
    // ==========================================
    // PROTECTED ROUTES (Auth Required)
    // ==========================================
    
    // Serve React app (protected)
    this.app.get('/', isAuthenticated, (req, res) => {
      res.sendFile(path.join(__dirname, 'public', 'index.html'));
    });
    
    // API: Bot status (protected)
    this.app.get('/api/status', isAuthenticated, async (req, res) => {
      try {
        // Import session manager
        const sessionManagerModule = await import('../core/session-manager.js');
        const sessionManager = sessionManagerModule.default;
        
        const sessions = sessionManager.getAllSessions();
        const connectedSessions = sessions.filter(s => s.connected);
        
        const firstSession = connectedSessions[0] || sessions[0];
        const connected = connectedSessions.length > 0;
        const number = firstSession?.phone || 'N/A';
        
        res.json({
          success: true,
          data: {
            connected,
            number,
            totalSessions: sessions.length,
            connectedSessions: connectedSessions.length,
            uptime: process.uptime(),
            memory: process.memoryUsage()
          }
        });
      } catch (error) {
        console.error('[API] Status error:', error);
        res.json({
          success: true,
          data: {
            connected: false,
            number: 'N/A',
            totalSessions: 0,
            connectedSessions: 0,
            uptime: process.uptime(),
            memory: process.memoryUsage()
          }
        });
      }
    });
    
    // API: Get QR code for pairing
    this.app.get('/api/qr', (req, res) => {
      if (global.currentQR) {
        res.json({ success: true, qr: global.currentQR });
      } else if (this.sock?.user) {
        res.json({ success: false, error: 'Already connected' });
      } else {
        res.json({ success: false, error: 'QR not available yet' });
      }
    });
    
    // API: Request pairing code
    this.app.post('/api/pair', async (req, res) => {
      const { phoneNumber } = req.body;
      
      if (!phoneNumber || !phoneNumber.match(/^[0-9]{10,15}$/)) {
        return res.json({ success: false, error: 'Invalid phone number format' });
      }
      
      if (this.sock?.user) {
        return res.json({ success: false, error: 'Already connected' });
      }
      
      if (!global.botSocket) {
        return res.json({ success: false, error: 'Bot socket not ready' });
      }
      
      try {
        const code = await global.botSocket.requestPairingCode(phoneNumber.trim());
        const formattedCode = code.match(/.{1,4}/g)?.join('-') || code;
        
        res.json({ success: true, code: formattedCode });
      } catch (error) {
        res.json({ success: false, error: error.message });
      }
    });
    
    // API: Disconnect bot
    this.app.post('/api/disconnect', async (req, res) => {
      try {
        if (global.botSocket) {
          await global.botSocket.logout();
        }
        res.json({ success: true, message: 'Bot disconnected' });
      } catch (error) {
        res.json({ success: false, error: error.message });
      }
    });
    
    // API: Stats
    this.app.get('/api/stats', (req, res) => {
      res.json({
        success: true,
        data: this.getStats()
      });
    });
    
    // API: Logs
    this.app.get('/api/logs', (req, res) => {
      const logPath = path.join(process.cwd(), 'logs', 'bot.log');
      
      if (fs.existsSync(logPath)) {
        const logs = fs.readFileSync(logPath, 'utf-8')
          .split('\n')
          .filter(l => l.trim())
          .slice(-50)
          .reverse();
        
        res.json({ success: true, data: logs });
      } else {
        res.json({ success: true, data: [] });
      }
    });
    
    // API: Game leaderboard
    this.app.get('/api/leaderboard', (req, res) => {
      const gameScorePath = path.join(process.cwd(), 'data', 'game-scores.json');
      
      if (fs.existsSync(gameScorePath)) {
        const scores = JSON.parse(fs.readFileSync(gameScorePath, 'utf-8'));
        const leaderboard = Object.entries(scores.players || {})
          .map(([phone, data]) => ({
            phone,
            score: data.score,
            gamesPlayed: data.gamesPlayed,
            correctAnswers: data.correctAnswers
          }))
          .sort((a, b) => b.score - a.score)
          .slice(0, 10);
        
        res.json({ success: true, data: leaderboard });
      } else {
        res.json({ success: true, data: [] });
      }
    });
    
    // API: Get current menu
    this.app.get('/api/menu', async (req, res) => {
      try {
        const { loadCommands } = await import('../core/command-router.js');
        const { getBotName } = await import('../config/settings.js');
        
        const botName = getBotName();
        const commands = await loadCommands(); // FIX: await the promise
        
        // Group commands by category
        const categories = {
          downloader: [],
          general: [],
          sticker: [],
          info: [],
          ai: [],
          games: [],
          owner: [],
          tools: [],
          searching: []
        };
        
        for (const cmd of commands) {
          const category = cmd.category || 'general';
          if (categories[category]) {
            categories[category].push({
              name: cmd.name,
              aliases: cmd.info?.case || [],
              description: cmd.info?.description || 'No description',
              ownerOnly: cmd.ownerOnly || false
            });
          }
        }
        
        // Build menu text dengan format yang diminta
        let menuText = '*' + botName + '*\n\n';
        menuText += 'Halo @tag\n\n';
        menuText += 'Group: @taggrup\n\n';
        
        // Downloader commands
        if (categories.downloader.length > 0) {
          menuText += '╭───❨ Downloader ❩\n';
          for (const cmd of categories.downloader) {
            menuText += '│➤ ' + cmd.name + '\n';
          }
          menuText += '╰─────────❍\n\n';
        }
        
        // Sticker commands
        if (categories.sticker.length > 0) {
          menuText += '╭───❨ Sticker ❩\n';
          for (const cmd of categories.sticker) {
            menuText += '│➤ ' + cmd.name + '\n';
          }
          menuText += '╰─────────❍\n\n';
        }
        
        // Info commands
        if (categories.info.length > 0) {
          menuText += '╭───❨ Info ❩\n';
          for (const cmd of categories.info) {
            menuText += '│➤ ' + cmd.name + '\n';
          }
          menuText += '╰─────────❍\n\n';
        }
        
        // AI commands
        if (categories.ai.length > 0) {
          menuText += '╭───❨ AI ❩\n';
          for (const cmd of categories.ai) {
            menuText += '│➤ ' + cmd.name + '\n';
          }
          menuText += '╰─────────❍\n\n';
        }
        
        // Games commands
        if (categories.games.length > 0) {
          menuText += '╭───❨ Games ❩\n';
          for (const cmd of categories.games) {
            menuText += '│➤ ' + cmd.name + '\n';
          }
          menuText += '╰─────────❍\n\n';
        }
        
        // General commands
        if (categories.general.length > 0) {
          menuText += '╭───❨ General ❩\n';
          for (const cmd of categories.general) {
            menuText += '│➤ ' + cmd.name + '\n';
          }
          menuText += '╰─────────❍\n\n';
        }
        
        // Owner commands
        if (categories.owner.length > 0) {
          menuText += '╭───❨ Owner ❩\n';
          for (const cmd of categories.owner) {
            menuText += '│➤ ' + cmd.name + '\n';
          }
          menuText += '╰─────────❍\n\n';
        }
        
        // Footer
        menuText += '*# Command support prefix dan tanpa prefix*';
        
        // Check if custom template exists (custom-menu.txt)
        const customTemplatePath = path.join(process.cwd(), 'data', 'custom-menu.txt');
        let customTemplate = null;
        
        if (fs.existsSync(customTemplatePath)) {
          customTemplate = fs.readFileSync(customTemplatePath, 'utf-8');
        }
        
        // Check if menu image exists
        const menuImagePath = path.join(process.cwd(), 'data', 'menu-image.jpg');
        const hasImage = fs.existsSync(menuImagePath);
        
        res.json({
          success: true,
          data: {
            menuText,
            customTemplate,
            categories,
            hasImage,
            imagePath: hasImage ? '/api/menu/image' : null
          }
        });
      } catch (error) {
        logger.error('Get menu error:', error);
        res.json({ success: false, error: error.message });
      }
    });
    
    // API: Save custom menu template
    this.app.post('/api/menu', (req, res) => {
      try {
        const { template } = req.body;
        
        if (!template || typeof template !== 'string') {
          return res.json({ success: false, error: 'Invalid template' });
        }
        
        const dataDir = path.join(process.cwd(), 'data');
        if (!fs.existsSync(dataDir)) {
          fs.mkdirSync(dataDir, { recursive: true });
        }
        
        // Save to custom-menu.txt
        const customTemplatePath = path.join(dataDir, 'custom-menu.txt');
        fs.writeFileSync(customTemplatePath, template, 'utf-8');
        
        logger.success('Menu template saved to custom-menu.txt');
        res.json({ success: true, message: 'Menu template saved successfully' });
      } catch (error) {
        logger.error('Save menu error:', error);
        res.json({ success: false, error: error.message });
      }
    });
    
    // API: Get menu image
    this.app.get('/api/menu/image', (req, res) => {
      const menuImagePath = path.join(process.cwd(), 'data', 'menu-image.jpg');
      
      if (fs.existsSync(menuImagePath)) {
        res.sendFile(menuImagePath);
      } else {
        res.status(404).json({ success: false, error: 'Image not found' });
      }
    });
    
    // API: Upload menu image
    this.app.post('/api/menu/upload', express.raw({ type: 'image/*', limit: '2mb' }), (req, res) => {
      try {
        const dataDir = path.join(process.cwd(), 'data');
        if (!fs.existsSync(dataDir)) {
          fs.mkdirSync(dataDir, { recursive: true });
        }
        
        const menuImagePath = path.join(dataDir, 'menu-image.jpg');
        fs.writeFileSync(menuImagePath, req.body);
        
        logger.success('Menu image uploaded');
        res.json({ success: true, message: 'Image uploaded successfully' });
      } catch (error) {
        logger.error('Upload menu image error:', error);
        res.json({ success: false, error: error.message });
      }
    });
    
    // ============================================
    // MULTI-SESSION MANAGEMENT API
    // ============================================
    
    // API: Get all sessions
    this.app.get('/api/sessions', async (req, res) => {
      try {
        const { sessionManager } = await import('../core/connection-multi.js');
        const sessions = sessionManager.getAllSessions();
        
        res.json({
          success: true,
          data: sessions
        });
      } catch (error) {
        logger.error('Get sessions error:', error);
        res.json({ success: false, error: error.message });
      }
    });
    
    // API: Get specific session
    this.app.get('/api/sessions/:sessionId', async (req, res) => {
      try {
        const { sessionManager } = await import('../core/connection-multi.js');
        const { sessionId } = req.params;
        const session = sessionManager.getSession(sessionId);
        
        if (!session) {
          return res.json({ success: false, error: 'Session not found' });
        }
        
        res.json({
          success: true,
          data: {
            id: session.id,
            connected: session.connected,
            phone: session.phone,
            name: session.name,
            connectionState: session.connectionState,
            qrCode: session.qrCode,
            createdAt: session.createdAt
          }
        });
      } catch (error) {
        logger.error('Get session error:', error);
        res.json({ success: false, error: error.message });
      }
    });
    
    // API: Create new session
    this.app.post('/api/sessions/create', async (req, res) => {
      try {
        const { sessionManager } = await import('../core/connection-multi.js');
        const { sessionId, name } = req.body;
        
        if (!sessionId || !sessionId.match(/^[a-zA-Z0-9_\- ]+$/)) {
          return res.json({ success: false, error: 'Invalid session ID. Use letters, numbers, dash, underscore, or space.' });
        }
        
        if (sessionManager.hasSession(sessionId)) {
          return res.json({ success: false, error: 'Session already exists' });
        }
        
        const session = await sessionManager.createSession(sessionId, { name });
        logger.success(`Session ${sessionId} created`);
        
        res.json({
          success: true,
          message: 'Session created successfully',
          data: session
        });
      } catch (error) {
        logger.error('Create session error:', error);
        res.json({ success: false, error: error.message });
      }
    });
    
    // API: Connect session
    this.app.post('/api/sessions/:sessionId/connect', async (req, res) => {
      try {
        const { connectBotMulti } = await import('../core/connection-multi.js');
        const { sessionId } = req.params;
        
        await connectBotMulti(sessionId);
        logger.success(`Session ${sessionId} connecting...`);
        
        res.json({
          success: true,
          message: 'Session connecting...'
        });
      } catch (error) {
        logger.error('Connect session error:', error);
        res.json({ success: false, error: error.message });
      }
    });
    
    // API: Disconnect session
    this.app.post('/api/sessions/:sessionId/disconnect', async (req, res) => {
      try {
        const { sessionManager } = await import('../core/connection-multi.js');
        const { sessionId } = req.params;
        
        await sessionManager.disconnectSession(sessionId);
        logger.success(`Session ${sessionId} disconnected`);
        
        res.json({
          success: true,
          message: 'Session disconnected successfully'
        });
      } catch (error) {
        logger.error('Disconnect session error:', error);
        res.json({ success: false, error: error.message });
      }
    });
    
    // API: Delete session
    this.app.delete('/api/sessions/:sessionId', async (req, res) => {
      try {
        const { sessionManager } = await import('../core/connection-multi.js');
        const { sessionId } = req.params;
        
        if (sessionId === 'default') {
          return res.json({ success: false, error: 'Cannot delete default session' });
        }
        
        await sessionManager.deleteSession(sessionId);
        logger.success(`Session ${sessionId} deleted`);
        
        res.json({
          success: true,
          message: 'Session deleted successfully'
        });
      } catch (error) {
        logger.error('Delete session error:', error);
        res.json({ success: false, error: error.message });
      }
    });
    
    // API: Get QR code for specific session
    this.app.get('/api/sessions/:sessionId/qr', async (req, res) => {
      try {
        const { sessionManager } = await import('../core/connection-multi.js');
        const { sessionId } = req.params;
        const { format } = req.query; // 'json' or 'image'
        const session = sessionManager.getSession(sessionId);
        
        if (!session) {
          return res.json({ success: false, error: 'Session not found' });
        }
        
        if (session.qrCode) {
          // If format=image, generate QR as data URL using terminal-based method
          if (format === 'image') {
            // Simple base64 data URL approach - convert QR string to image
            // For now, return as text in SVG (works without external library)
            const qrSvg = generateQRSvg(session.qrCode);
            res.setHeader('Content-Type', 'image/svg+xml');
            res.send(qrSvg);
          } else {
            res.json({ success: true, qr: session.qrCode });
          }
        } else if (session.connected) {
          res.json({ success: false, error: 'Already connected' });
        } else {
          res.json({ success: false, error: 'QR not available yet' });
        }
      } catch (error) {
        logger.error('Get session QR error:', error);
        res.json({ success: false, error: error.message });
      }
    });
    
    // Helper function to generate QR as SVG (no external library needed)
    function generateQRSvg(qrText) {
      // Return QR text as copyable format - simple fallback
      return `
        <svg width="300" height="300" xmlns="http://www.w3.org/2000/svg">
          <rect width="300" height="300" fill="white"/>
          <text x="150" y="150" font-family="monospace" font-size="10" text-anchor="middle" fill="black">
            ${qrText.substring(0, 50)}...
          </text>
          <text x="150" y="180" font-family="Arial" font-size="14" text-anchor="middle" fill="gray">
            Use Pairing Code for easier connection
          </text>
        </svg>
      `;
    }
    
    // API: Request pairing code for specific session
    this.app.post('/api/sessions/:sessionId/pair', async (req, res) => {
      try {
        const { sessionManager } = await import('../core/connection-multi.js');
        const { sessionId } = req.params;
        const { phoneNumber } = req.body;
        
        if (!phoneNumber || !phoneNumber.match(/^[0-9]{10,15}$/)) {
          return res.json({ success: false, error: 'Invalid phone number format' });
        }
        
        const session = sessionManager.getSession(sessionId);
        if (!session) {
          return res.json({ success: false, error: 'Session not found' });
        }
        
        if (session.connected) {
          return res.json({ success: false, error: 'Already connected' });
        }
        
        if (!session.socket) {
          return res.json({ success: false, error: 'Session socket not ready. Try connecting first.' });
        }
        
        const code = await session.socket.requestPairingCode(phoneNumber.trim());
        const formattedCode = code.match(/.{1,4}/g)?.join('-') || code;
        
        res.json({ success: true, code: formattedCode });
      } catch (error) {
        logger.error('Request pairing code error:', error);
        res.json({ success: false, error: error.message });
      }
    });
    
    // API: Send message from specific session
    this.app.post('/api/sessions/:sessionId/send', async (req, res) => {
      try {
        const { sendMessage } = await import('../core/connection-multi.js');
        const { sessionId } = req.params;
        const { jid, message } = req.body;
        
        if (!jid || !message) {
          return res.json({ success: false, error: 'JID and message are required' });
        }
        
        await sendMessage(sessionId, jid, { text: message });
        logger.success(`Message sent from session ${sessionId} to ${jid}`);
        
        res.json({
          success: true,
          message: 'Message sent successfully'
        });
      } catch (error) {
        logger.error('Send message error:', error);
        res.json({ success: false, error: error.message });
      }
    });

    // API: Read workspace file
    this.app.get('/api/workspace/file', (req, res) => {
      try {
        const filePath = req.query.path;
        if (!filePath) {
          return res.json({ success: false, error: 'File path required' });
        }

        // Security: prevent directory traversal
        const safePath = path.normalize(filePath).replace(/^(\.\.[\/\\])+/, '');
        const fullPath = path.join(process.cwd(), safePath);

        // Check if file exists and is within project
        if (!fullPath.startsWith(process.cwd())) {
          return res.json({ success: false, error: 'Access denied' });
        }

        if (!fs.existsSync(fullPath)) {
          return res.json({ success: false, error: 'File not found' });
        }

        if (fs.statSync(fullPath).isDirectory()) {
          return res.json({ success: false, error: 'Path is a directory' });
        }

        const content = fs.readFileSync(fullPath, 'utf-8');
        res.json({ success: true, content, path: safePath });
      } catch (error) {
        res.json({ success: false, error: error.message });
      }
    });

    // ============================================
    // SETTINGS API
    // ============================================

    // API: Get background settings
    this.app.get('/api/settings/background', (req, res) => {
      try {
        const backgroundPath = path.join(process.cwd(), 'data', 'background-image.jpg');
        const settingsPath = path.join(process.cwd(), 'data', 'background-settings.json');
        
        let settings = { opacity: 20 };
        if (fs.existsSync(settingsPath)) {
          settings = JSON.parse(fs.readFileSync(settingsPath, 'utf-8'));
        }

        res.json({
          success: true,
          hasBackground: fs.existsSync(backgroundPath),
          opacity: settings.opacity || 20
        });
      } catch (error) {
        res.json({ success: false, error: error.message });
      }
    });

    // API: Get background image
    this.app.get('/api/settings/background/image', (req, res) => {
      try {
        const backgroundPath = path.join(process.cwd(), 'data', 'background-image.jpg');
        
        if (fs.existsSync(backgroundPath)) {
          res.sendFile(backgroundPath);
        } else {
          res.status(404).json({ success: false, error: 'Background image not found' });
        }
      } catch (error) {
        res.json({ success: false, error: error.message });
      }
    });

    // API: Upload background image
    this.app.post('/api/settings/background', express.json({ limit: '10mb' }), (req, res) => {
      try {
        const { imageData, opacity } = req.body;
        
        if (!imageData) {
          return res.json({ success: false, error: 'No image data provided' });
        }

        // Decode base64 and save
        const base64Data = imageData.replace(/^data:image\/\w+;base64,/, '');
        const dataDir = path.join(process.cwd(), 'data');
        
        if (!fs.existsSync(dataDir)) {
          fs.mkdirSync(dataDir, { recursive: true });
        }
        
        const backgroundPath = path.join(dataDir, 'background-image.jpg');
        fs.writeFileSync(backgroundPath, Buffer.from(base64Data, 'base64'));
        
        // Save settings
        const opacityValue = parseInt(opacity) || 20;
        const settingsPath = path.join(dataDir, 'background-settings.json');
        fs.writeFileSync(settingsPath, JSON.stringify({ opacity: opacityValue }, null, 2));
        
        logger.success('Background image uploaded');
        res.json({
          success: true,
          message: 'Background uploaded successfully',
          opacity: opacityValue
        });
      } catch (error) {
        logger.error('Upload background error:', error);
        res.json({ success: false, error: error.message });
      }
    });

    // API: Remove background image
    this.app.delete('/api/settings/background', (req, res) => {
      try {
        const backgroundPath = path.join(process.cwd(), 'data', 'background-image.jpg');
        const settingsPath = path.join(process.cwd(), 'data', 'background-settings.json');
        
        if (fs.existsSync(backgroundPath)) {
          fs.unlinkSync(backgroundPath);
        }
        
        if (fs.existsSync(settingsPath)) {
          fs.unlinkSync(settingsPath);
        }
        
        logger.success('Background image removed');
        res.json({ success: true, message: 'Background removed successfully' });
      } catch (error) {
        logger.error('Remove background error:', error);
        res.json({ success: false, error: error.message });
      }
    });
    
    // ============================================
    // CUSTOM RESPONSES API
    // ============================================
    
    // API: Get all custom responses
    this.app.get('/api/custom-responses', async (req, res) => {
      try {
        const { loadCustomResponses } = await import('../utils/custom-response.js');
        const responses = loadCustomResponses();
        
        res.json({ success: true, data: responses });
      } catch (error) {
        logger.error('Get custom responses error:', error);
        res.json({ success: false, error: error.message });
      }
    });
    
    // API: Get custom response for specific command
    this.app.get('/api/custom-responses/:commandName', async (req, res) => {
      try {
        const { commandName } = req.params;
        const { loadCustomResponses } = await import('../utils/custom-response.js');
        const responses = loadCustomResponses();
        
        res.json({
          success: true,
          data: responses[commandName] || { enabled: false, responses: [] }
        });
      } catch (error) {
        logger.error('Get command responses error:', error);
        res.json({ success: false, error: error.message });
      }
    });
    
    // API: Add custom response
    this.app.post('/api/custom-responses/:commandName', async (req, res) => {
      try {
        const { commandName } = req.params;
        const { response } = req.body;
        
        if (!response) {
          return res.json({ success: false, error: 'Response data required' });
        }
        
        const { addCustomResponse } = await import('../utils/custom-response.js');
        const result = addCustomResponse(commandName, response);
        
        if (result) {
          res.json({ success: true, message: 'Response added successfully' });
        } else {
          res.json({ success: false, error: 'Failed to add response' });
        }
      } catch (error) {
        logger.error('Add custom response error:', error);
        res.json({ success: false, error: error.message });
      }
    });
    
    // API: Update custom response
    this.app.put('/api/custom-responses/:commandName/:responseId', async (req, res) => {
      try {
        const { commandName, responseId } = req.params;
        const { response } = req.body;
        
        if (!response) {
          return res.json({ success: false, error: 'Response data required' });
        }
        
        const { updateCustomResponse } = await import('../utils/custom-response.js');
        const result = updateCustomResponse(commandName, responseId, response);
        
        if (result) {
          res.json({ success: true, message: 'Response updated successfully' });
        } else {
          res.json({ success: false, error: 'Failed to update response' });
        }
      } catch (error) {
        logger.error('Update custom response error:', error);
        res.json({ success: false, error: error.message });
      }
    });
    
    // API: Delete custom response
    this.app.delete('/api/custom-responses/:commandName/:responseId', async (req, res) => {
      try {
        const { commandName, responseId } = req.params;
        
        const { removeCustomResponse } = await import('../utils/custom-response.js');
        const result = removeCustomResponse(commandName, responseId);
        
        if (result) {
          res.json({ success: true, message: 'Response deleted successfully' });
        } else {
          res.json({ success: false, error: 'Failed to delete response' });
        }
      } catch (error) {
        logger.error('Delete custom response error:', error);
        res.json({ success: false, error: error.message });
      }
    });
    
    // API: Toggle custom response
    this.app.post('/api/custom-responses/:commandName/toggle', async (req, res) => {
      try {
        const { commandName } = req.params;
        const { enabled } = req.body;
        
        if (typeof enabled !== 'boolean') {
          return res.json({ success: false, error: 'Enabled must be boolean' });
        }
        
        const { toggleCustomResponse } = await import('../utils/custom-response.js');
        const result = toggleCustomResponse(commandName, enabled);
        
        if (result) {
          res.json({ success: true, message: `Custom response ${enabled ? 'enabled' : 'disabled'}` });
        } else {
          res.json({ success: false, error: 'Failed to toggle response' });
        }
      } catch (error) {
        logger.error('Toggle custom response error:', error);
        res.json({ success: false, error: error.message });
      }
    });
    
    // ============================================
    // REAL STATS API
    // ============================================
    
    // API: Get real stats
    this.app.get('/api/stats/real', async (req, res) => {
      try {
        const { getStats } = await import('../utils/stats-tracker.js');
        const stats = getStats();
        
        res.json({ success: true, data: stats });
      } catch (error) {
        logger.error('Get stats error:', error);
        res.json({ success: false, error: error.message });
      }
    });
    
    // API: Get activity chart data
    this.app.get('/api/stats/activity', async (req, res) => {
      try {
        const { getActivityChartData } = await import('../utils/stats-tracker.js');
        const chartData = getActivityChartData();
        
        res.json({ success: true, data: chartData });
      } catch (error) {
        logger.error('Get activity chart error:', error);
        res.json({ success: false, error: error.message });
      }
    });
    
    // API: Reset stats
    this.app.post('/api/stats/reset', async (req, res) => {
      try {
        const { resetStats } = await import('../utils/stats-tracker.js');
        resetStats();
        
        res.json({ success: true, message: 'Stats reset successfully' });
      } catch (error) {
        logger.error('Reset stats error:', error);
        res.json({ success: false, error: error.message });
      }
    });
  }
  
  getStats() {
    const gameScorePath = path.join(process.cwd(), 'data', 'game-scores.json');
    let gameStats = { totalPlayers: 0, totalGames: 0 };
    
    if (fs.existsSync(gameScorePath)) {
      const scores = JSON.parse(fs.readFileSync(gameScorePath, 'utf-8'));
      gameStats.totalPlayers = Object.keys(scores.players || {}).length;
      gameStats.totalGames = Object.values(scores.players || {}).reduce((sum, p) => sum + (p.gamesPlayed || 0), 0);
    }
    
    return {
      memory: Math.round(process.memoryUsage().heapUsed / 1024 / 1024) + ' MB',
      uptime: this.formatUptime(process.uptime()),
      ...gameStats
    };
  }
  
  formatUptime(seconds) {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (days > 0) return `${days}d ${hours}h ${minutes}m`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  }
  
  start() {
    this.app.listen(this.port, () => {
      logger.success(`Web Dashboard running on http://localhost:${this.port}`);
      console.log(`\n🌐 Dashboard: http://localhost:${this.port}\n`);
    });
  }
}

export default WebDashboard;
