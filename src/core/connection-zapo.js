const { WaClient, ConsoleLogger, createStore } = require('zapo-js');
const { createSqliteStore } = require('@zapo-js/store-sqlite');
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
        
        // Create Zapo-JS store dengan SQLite
        const store = createStore({
          backends: {
            sqlite: createSqliteStore({ 
              path: path.join(sessionPath, 'state.sqlite')
            })
          },
          providers: {
            auth: 'sqlite',
            signal: 'sqlite',
            preKey: 'sqlite',
            session: 'sqlite',
            identity: 'sqlite',
            senderKey: 'sqlite',
            appState: 'sqlite',
            privacyToken: 'sqlite',
            messages: 'sqlite',
            threads: 'sqlite',
            contacts: 'sqlite'
          }
        });
        
        // Create Zapo-JS client
        const client = new WaClient(
          { store, sessionId: 'default' },
          new ConsoleLogger('error') // Only log errors
        );
        
        log('Menggunakan Zapo-JS');
        
        // Variable untuk track connection state
        let isConnecting = false;
        let connectionResolved = false;
        let pairingRequested = false;
        
        // Check if session exists (cek file SQLite)
        const sqlitePath = path.join(sessionPath, 'state.sqlite');
        const hasSession = fs.existsSync(sqlitePath); // Cukup cek file ada atau tidak
        
        if (hasSession) {
          log('Menggunakan session tersimpan...', 'info');
        } else {
          log('Session tidak ditemukan, butuh pairing...', 'warn');
        }
        
        // Handle QR code
        client.on('auth_qr', async ({ qr }) => {
          if (process.env.USE_QR === 'true') {
            // Print QR code if using QR method
            const QRCode = require('qrcode-terminal');
            QRCode.generate(qr, { small: true });
            log('Scan QR code di atas!', 'info');
          }
        });
        
        // Handle pairing code
        client.on('auth_needs_pairing', async () => {
          if (!pairingRequested && process.env.USE_QR !== 'true') {
            pairingRequested = true;
            log('Session belum terdaftar, memerlukan pairing code', 'warn');
            
            // Minta nomor HP dari user
            const phoneNumber = await question('\nMasukkan nomor WhatsApp (contoh: 628123456789): ');
            
            // Validasi format nomor
            if (!phoneNumber.match(/^[0-9]{10,15}$/)) {
              log('Format nomor tidak valid. Gunakan format: 628123456789 (tanpa +, spasi, atau tanda lain)', 'error');
              process.exit(1);
            }
            
            log('Generating pairing code...', 'info');
            
            try {
              // Generate pairing code
              const code = await client.auth.requestPairingCode(phoneNumber.trim());
              
              // Format pairing code dengan dash untuk readability
              const formattedCode = code.match(/.{1,4}/g)?.join('-') || code;
              
              console.log('\n' + '='.repeat(60));
              console.log('🔐 Kode Pairing: ' + formattedCode);
              console.log('='.repeat(60));
              console.log('\nCara menggunakan:');
              console.log('1. Buka WhatsApp di HP Anda');
              console.log('2. Tap Settings (Pengaturan)');
              console.log('3. Tap Linked Devices (Perangkat Tertaut)');
              console.log('4. Tap "Link a Device"');
              console.log('5. Tap "Link with phone number instead"');
              console.log('6. Masukkan nomor: ' + phoneNumber);
              console.log('7. Masukkan kode: ' + formattedCode);
              console.log('\n⏱️  Kode berlaku 1 menit. Jika expired, restart bot.');
              console.log('⏳ Menunggu pairing dari WhatsApp...\n');
            } catch (error) {
              log('Error generating pairing code: ' + error.message, 'error');
              console.error(error);
              process.exit(1);
            }
          }
        });
        
        // Handle paired
        client.on('auth_paired', ({ credentials }) => {
          log('Bot berhasil terhubung ke WhatsApp!', 'success');
          log(`Nomor: ${credentials.meJid}`, 'success');
          
          // Resolve promise setelah connected
          if (!connectionResolved) {
            connectionResolved = true;
            resolve(client);
          }
        });
        
        // Handle connection errors
        client.on('connection_error', ({ error }) => {
          log(`Koneksi error: ${error.message}`, 'error');
        });
        
        // Handle disconnect
        client.on('connection_close', ({ reason }) => {
          log(`Koneksi terputus. Reason: ${reason}`, 'warn');
          
          if (reason === 'logout') {
            log('Bot telah logout. Hapus folder session/ dan restart bot untuk login ulang.', 'error');
            process.exit(0);
          } else {
            log('Mencoba reconnect dalam 3 detik...', 'info');
            setTimeout(() => client.connect(), 3000);
          }
        });
        
        // Connect to WhatsApp
        log('Menghubungkan ke WhatsApp...', 'info');
        
        // Start connection
        const connectPromise = client.connect();
        
        // Tunggu event atau timeout untuk request pairing manual
        // HANYA jika belum authenticated (SQLite kosong atau kecil)
        if (process.env.USE_QR !== 'true' && !hasSession) {
          setTimeout(async () => {
            if (!pairingRequested && !connectionResolved) {
              pairingRequested = true;
              log('Meminta pairing code...', 'warn');
              
              const phoneNumber = await question('\nMasukkan nomor WhatsApp (contoh: 628123456789): ');
              
              if (!phoneNumber.match(/^[0-9]{10,15}$/)) {
                log('Format nomor tidak valid', 'error');
                process.exit(1);
              }
              
              log('Generating pairing code...', 'info');
              
              try {
                const code = await client.auth.requestPairingCode(phoneNumber.trim());
                const formattedCode = code.match(/.{1,4}/g)?.join('-') || code;
                
                console.log('\n' + '='.repeat(60));
                console.log('🔐 Kode Pairing: ' + formattedCode);
                console.log('='.repeat(60));
                console.log('\nCara menggunakan:');
                console.log('1. Buka WhatsApp di HP Anda');
                console.log('2. Tap Settings > Linked Devices');
                console.log('3. Tap "Link a Device"');
                console.log('4. Tap "Link with phone number instead"');
                console.log('5. Masukkan nomor: ' + phoneNumber);
                console.log('6. Masukkan kode: ' + formattedCode);
                console.log('\n⏱️  Kode berlaku 1 menit.');
                console.log('⏳ Menunggu pairing dari WhatsApp...\n');
              } catch (error) {
                log('Error generating pairing code: ' + error.message, 'error');
                console.error(error);
                process.exit(1);
              }
            }
          }, 2000); // Wait 2 seconds for auth_needs_pairing event
        }
        
        await connectPromise;
        
      } catch (error) {
        log('Error saat menghubungkan bot: ' + error.message, 'error');
        console.error(error);
        reject(error);
      }
    })();
  });
}

module.exports = { connectBot };
