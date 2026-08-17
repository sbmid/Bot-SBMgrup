const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = require('@teamolduser/baileys');
const pino = require('pino');
const readline = require('readline');
const fs = require('fs');
const path = require('path');

// Fungsi untuk input nomor dari terminal
function question(query) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  
  return new Promise(resolve => rl.question(query, ans => {
    rl.close();
    resolve(ans.trim());
  }));
}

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

async function connectBot() {
  return new Promise((resolve, reject) => {
    (async () => {
      try {
        // Ensure session directory exists
        const sessionPath = path.join(process.cwd(), 'session');
        if (!fs.existsSync(sessionPath)) {
          fs.mkdirSync(sessionPath, { recursive: true });
        }

        log('Memuat session WhatsApp...');
        const { state, saveCreds } = await useMultiFileAuthState(sessionPath);
        
        // Fetch latest baileys version for compatibility
        const { version } = await fetchLatestBaileysVersion();
        log(`Menggunakan Baileys version ${version.join('.')}`);
        
        // Create WhatsApp socket with anti-ban configuration
        const sock = makeWASocket({
          version,
          auth: state,
          printQRInTerminal: false, // Kita handle manual untuk lebih baik
          browser: ['Bot WA', 'Chrome', '120.0.0'], // Browser identifier
          logger: pino({ level: 'silent' }), // Hapus log verbose
          
          // 🚨 Anti-ban configuration
          syncFullHistory: false,              // Jangan sync full history
          markOnlineOnConnect: false,           // Jangan auto mark online
          generateHighQualityLinkPreview: false, // Kurangi API calls
          getMessage: async () => null,         // Minimal message caching
          
          // Connection configuration
          connectTimeoutMs: 60000,
          defaultQueryTimeoutMs: 0,
          keepAliveIntervalMs: 10000,
          emitOwnEvents: true,                  // IMPORTANT: Enable own events
          fireInitQueries: true,                // IMPORTANT: Fire init queries
        });
        
        // Store socket globally for web dashboard
        global.botSocket = sock;
        
        // Variable untuk track connection state
        let isConnecting = false;
        let connectionResolved = false;
        
        // Listen untuk credentials update (save session)
        sock.ev.on('creds.update', saveCreds);
        
        // Debug: Log all events
        sock.ev.on('messages.upsert', (m) => {
          log(`🔔 Event: messages.upsert - ${m.messages.length} messages`, 'info');
        });
        
        // Handle connection update
        sock.ev.on('connection.update', async (update) => {
          const { connection, lastDisconnect, qr } = update;
          
          if (qr) {
            // Store QR globally for web dashboard
            global.currentQR = qr;
            
            if (process.env.USE_QR === 'true') {
              // Print QR code if using QR method
              const QRCode = require('qrcode-terminal');
              QRCode.generate(qr, { small: true });
              log('Scan QR code di atas atau buka dashboard web!', 'info');
            }
          }
          
          if (connection === 'connecting') {
            if (!isConnecting) {
              log('Menghubungkan ke WhatsApp...', 'info');
              isConnecting = true;
            }
          }
          
          if (connection === 'open') {
            isConnecting = false;
            global.currentQR = null; // Clear QR when connected
            log('Bot berhasil terhubung ke WhatsApp!', 'success');
            log(`Nomor: ${sock.user?.id}`, 'success');
            
            // Store socket globally
            global.botSocket = sock;
            
            // IMPORTANT: Resolve promise dengan socket yang sudah ready
            if (!connectionResolved) {
              connectionResolved = true;
              
              // Tunggu sebentar untuk ensure socket ready
              setTimeout(() => {
                log('Socket ready untuk menerima pesan!', 'success');
                resolve(sock);
              }, 2000);
            }
          }
          
          if (connection === 'close') {
            isConnecting = false;
            const statusCode = lastDisconnect?.error?.output?.statusCode;
            const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
            
            log(`Koneksi terputus. Status: ${statusCode}`, 'warn');
            
            // Status 440 atau 515 biasanya session corrupt/banned
            if (statusCode === 440 || statusCode === 515) {
              log('Session corrupt atau tidak valid!', 'error');
              log('Fix: Hapus folder session/ dan restart bot', 'error');
              log('Command: Remove-Item -Recurse -Force session', 'info');
              process.exit(1); // Stop loop, jangan reconnect
            }
            
            if (shouldReconnect) {
              log('Mencoba reconnect dalam 5 detik...', 'info');
              setTimeout(() => connectBot().catch(console.error), 5000);
            } else {
              log('Bot telah logout. Hapus folder session/ dan restart bot untuk login ulang.', 'error');
              process.exit(0);
            }
          }
        });
        
        // Handle pairing code atau QR code (jika belum ada session atau belum registered)
        if (!state.creds.registered) {
          log('Session belum terdaftar, menunggu koneksi via Web Dashboard...', 'warn');
          console.log('\n╔════════════════════════════════════════════════╗');
          console.log('║     📱 CONNECT WHATSAPP VIA WEB DASHBOARD     ║');
          console.log('╚════════════════════════════════════════════════╝\n');
          console.log('Buka browser dan akses:');
          console.log('\n   👉 http://localhost:3000\n');
          console.log('Pilih metode connect:');
          console.log('  • QR Code - Scan dengan WhatsApp');
          console.log('  • Pairing Code - Masukkan nomor HP\n');
          
          // QR will be handled by web dashboard via global.currentQR
          // No terminal prompt needed
        }
        
      } catch (error) {
        log('Error saat menghubungkan bot: ' + error.message, 'error');
        console.error(error);
        reject(error);
      }
    })();
  });
}

module.exports = { connectBot };
