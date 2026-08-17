import { loadAllSessions } from './core/connection-multi.js';
import { loadConfig } from './config/settings.js';
import { loadCommands } from './core/command-router.js';
import { initStatsTracker } from './utils/stats-tracker.js';
import { startWatcher } from './utils/file-watcher.js';
import WebDashboard from './web/server.js';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

// ESM __dirname equivalent
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ASCII art banner
const banner = `
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║        🤖 BOT WHATSAPP MULTI-SESSION v2.0.0              ║
║                                                           ║
║        Built with Zapo-JS                                ║
║        Features: Multi-Session, Dashboard, Games         ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
`;

console.log(banner);
console.log('📅 Started:', new Date().toLocaleString('id-ID'));
console.log('📂 Working directory:', process.cwd());
console.log('');

// Startup cleanup - hapus old temp files
async function startupCleanup() {
  const tempDir = path.join(process.cwd(), 'temp');
  
  if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
    return;
  }
  
  try {
    const files = fs.readdirSync(tempDir);
    const now = Date.now();
    const maxAge = 24 * 60 * 60 * 1000; // 24 hours
    
    let deletedCount = 0;
    let deletedSize = 0;
    
    for (const file of files) {
      if (file === '.gitkeep') continue;
      
      const filePath = path.join(tempDir, file);
      const stats = fs.statSync(filePath);
      const age = now - stats.mtimeMs;
      
      // Hapus file yang lebih lama dari 24 jam
      if (age > maxAge) {
        deletedSize += stats.size;
        fs.unlinkSync(filePath);
        deletedCount++;
      }
    }
    
    if (deletedCount > 0) {
      const sizeMB = (deletedSize / (1024 * 1024)).toFixed(2);
      console.log(`🗑️  Startup cleanup: ${deletedCount} files dihapus (${sizeMB} MB)`);
    }
  } catch (error) {
    console.error('⚠️  Startup cleanup error:', error.message);
  }
}

// Main function
async function main() {
  try {
    // Load config
    console.log('📝 Loading configuration...');
    const config = loadConfig();
    console.log('✅ Config loaded:', config.botName);
    console.log('');
    
    // Cleanup old temp files
    await startupCleanup();
    
    // Initialize stats tracker
    initStatsTracker();
    
    // START WEB DASHBOARD FIRST (before bot connection)
    console.log('🌐 Starting web dashboard...');
    const dashboard = new WebDashboard(null);
    dashboard.start();
    
    // Check jika ada session folders
    const sessionPath = path.join(process.cwd(), 'session');
    const hasSession = fs.existsSync(sessionPath) && fs.readdirSync(sessionPath).filter(f => {
      const fullPath = path.join(sessionPath, f);
      return fs.statSync(fullPath).isDirectory();
    }).length > 0;
    
    if (!hasSession) {
      console.log('⚠️  No sessions found');
      console.log('');
      console.log('╔════════════════════════════════════════════════╗');
      console.log('║         🌐 WEB DASHBOARD MODE                 ║');
      console.log('╚════════════════════════════════════════════════╝\n');
      console.log('🚀 Bot started in Web Dashboard mode');
      console.log('📱 Create and connect WhatsApp sessions via:');
      console.log('');
      console.log('   👉 http://localhost:3000');
      console.log('');
      console.log('   Go to: Features → Sessions Manager');
      console.log('   • Create new session');
      console.log('   • Connect with QR Code or Pairing Code');
      console.log('');
    } else {
      console.log('📦 Session folders found. Loading all sessions...\n');
    }
    
    // Load commands ONCE at startup
    console.log('⚙️  Loading commands...\n');
    await loadCommands();
    
    // Start file watcher for auto-reload
    startWatcher();
    
    // Load all existing sessions (will auto-connect)
    console.log('🚀 Loading sessions...\n');
    await loadAllSessions();
    
    console.log('\n✅ Multi-session bot ready!');
    console.log('📲 Manage sessions at: http://localhost:3000\n');
    
  } catch (error) {
    console.error('❌ Fatal error:', error);
    console.log('\n⚠️  Bot gagal connect, dashboard tetap running...\n');
  }
}

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n\n⚠️  Bot dihentikan oleh user (SIGINT)');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n\n⚠️  Bot dihentikan oleh system (SIGTERM)');
  process.exit(0);
});

process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  // Jangan exit, biar bot tetap running
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
  // Jangan exit, biar bot tetap running
});

// Start bot
main();
