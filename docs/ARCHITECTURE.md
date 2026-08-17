# Arsitektur Bot WhatsApp

Dokumentasi arsitektur dan flow sistem bot WhatsApp multi-device.

---

## Overview

Bot ini dibangun dengan arsitektur modular event-driven menggunakan Baileys library untuk komunikasi dengan WhatsApp Web API. Setiap fitur dipisahkan dalam folder terpisah untuk kemudahan maintenance dan scalability.

---

## High-Level Architecture

```
┌─────────────────────────────────────────────────────┐
│                   WhatsApp Server                   │
└───────────────────┬─────────────────────────────────┘
                    │ WebSocket
                    │
┌───────────────────▼─────────────────────────────────┐
│              Baileys Library                        │
│  (Connection, Authentication, Message Handling)     │
└───────────────────┬─────────────────────────────────┘
                    │
┌───────────────────▼─────────────────────────────────┐
│                Core System                          │
│  ┌─────────────────────────────────────────────┐    │
│  │  Connection Handler                         │    │
│  │  - Auth (Pairing Code)                      │    │
│  │  - Auto-reconnect                           │    │
│  │  - Session management                       │    │
│  └─────────────────────────────────────────────┘    │
│                    │                                │
│  ┌─────────────────▼─────────────────────────┐      │
│  │  Message Handler                          │      │
│  │  - Listen messages.upsert                 │      │
│  │  - Filter messages                        │      │
│  │  - Check botResponding state              │      │
│  └─────────────────┬─────────────────────────┘      │
│                    │                                │
│  ┌─────────────────▼─────────────────────────┐      │
│  │  Command Router                           │      │
│  │  - Parse command & args                   │      │
│  │  - Check owner permission                 │      │
│  │  - Route to feature handler               │      │
│  └─────────────────┬─────────────────────────┘      │
└────────────────────┼────────────────────────────────┘
                     │
        ┌────────────┼────────────┐
        │            │            │
┌───────▼────┐ ┌─────▼────┐ ┌─────▼────┐
│ Downloader │ │  Owner   │ │ General  │
│  Features  │ │ Features │ │ Features │
└────────────┘ └──────────┘ └──────────┘
        │            │            │
        └────────────┼────────────┘
                     │
           ┌─────────▼──────────┐
           │  Utilities         │
           │  - Download        │
           │  - Compress        │
           │  - Cleanup         │
           │  - Logger          │
           └────────────────────┘
```

---

## Component Details

### 1. Connection Handler (src/core/connection.js)

**Responsibility**: Mengelola koneksi ke WhatsApp server dan authentication.

**Key Features**:
- **Pairing Code Authentication**: 
  - Prompt user untuk input nomor HP
  - Generate pairing code dengan `sock.requestPairingCode()`
  - Display code di terminal
- **Session Management**: 
  - Gunakan `useMultiFileAuthState('./session')`
  - Save credentials setiap update
- **Auto-Reconnect**:
  - Detect connection close
  - Check disconnect reason
  - Reconnect jika bukan logout (delay 3 detik)
- **Anti-Ban Configuration**:
  ```javascript
  {
    syncFullHistory: false,
    markOnlineOnConnect: false,
    generateHighQualityLinkPreview: false,
    getMessage: async () => null
  }
  ```

**Events Handled**:
- `connection.update` - Status koneksi (connecting, open, close)
- `creds.update` - Simpan credentials

---

### 2. Message Handler (src/core/message-handler.js)

**Responsibility**: Menerima dan memproses incoming messages.

**Flow**:
1. Listen event `messages.upsert`
2. Extract messages dari update
3. Filter:
   - Skip jika message dari bot sendiri
   - Skip jika bukan text message
   - Skip jika `botResponding` = false (untuk owner control)
4. Extract text content dan message info (remoteJid, sender, dll)
5. Pass ke Command Router

**Important**: 
- ❌ TIDAK fetch group metadata
- ❌ TIDAK fetch participant info secara otomatis
- ✅ Hanya ambil info yang ada di message object

---

### 3. Command Router (src/core/command-router.js)

**Responsibility**: Parse dan route command ke feature handler yang sesuai.

**Flow**:
1. **Parse Command**:
   ```javascript
   // Support flexible prefix
   // ".tt url" atau "tt url"
   const regex = /^\.?(\w+)\s*(.*)/;
   const [_, commandName, argsString] = text.match(regex);
   const args = argsString.split(' ').filter(Boolean);
   ```

2. **Find Command**:
   - Load semua commands dari features/
   - Cari by name atau aliases
   - Return command object

3. **Verify Permission**:
   - Jika `command.ownerOnly === true`
   - Check sender nomor dengan `isOwner()`
   - Jika bukan owner: skip (silent) atau reply unauthorized

4. **Execute Command**:
   ```javascript
   try {
     await command.execute(sock, msg, args);
   } catch (error) {
     logger.error('Command error:', error);
     // Reply user dengan error message
   }
   ```

5. **Rate Limiting** (optional):
   - Delay sebelum execute command
   - Mimic human behavior

---

### 4. Feature Structure

Setiap feature adalah module yang export object dengan struktur:

```javascript
module.exports = {
  name: 'commandname',           // Nama command utama
  aliases: ['alias1'],            // Alias command (optional)
  category: 'category',           // Kategori: downloader, owner, general
  description: 'Deskripsi',       // Deskripsi fitur
  usage: 'commandname <args>',    // Cara pakai
  ownerOnly: false,               // Apakah command khusus owner
  
  async execute(sock, msg, args) {
    // sock: Baileys socket object
    // msg: Message object dari WhatsApp
    // args: Array of command arguments
    
    // Logic command di sini
    // Reply dengan: sock.sendMessage(msg.key.remoteJid, {...})
  }
}
```

**Feature Categories**:
- **downloader/**: Fitur download media (TikTok, Instagram, YouTube, dll)
- **owner/**: Command khusus owner (respond, crm, clear, dll)
- **general/**: Command umum untuk semua user (menu, help, dll)

---

### 5. Utilities

**download.js**:
```javascript
async function downloadFile(url, outputPath) {
  // Download dengan axios stream
  // Return: { filePath, fileSize }
}
```

**compress.js**:
```javascript
async function compressVideo(inputPath, outputPath, targetSizeMB) {
  // Compress dengan FFmpeg
  // Reduce bitrate/resolution untuk target size
  // Return: { compressedPath, finalSize }
}
```

**cleanup.js**:
```javascript
function scanTempFiles() { /* List files */ }
function deleteOldFiles(maxAgeDays) { /* Delete by age */ }
function clearAllTemp() { /* Delete all */ }
```

**logger.js**:
```javascript
function info(message) { /* Log info */ }
function warn(message) { /* Log warning */ }
function error(message, err) { /* Log error */ }
```

---

## Data Flow Examples

### Example 1: User kirim command TikTok download

```
1. User di WhatsApp: "tt https://vt.tiktok.com/..."
                │
2. WhatsApp Server ──WebSocket──> Baileys Library
                │
3. Baileys emit event: messages.upsert
                │
4. Message Handler:
   - Extract message text
   - Check: bukan dari bot ✓
   - Check: botResponding = true ✓
   - Pass ke Command Router
                │
5. Command Router:
   - Parse: command = "tt", args = ["https://..."]
   - Find command: tiktok downloader
   - Check owner: tidak perlu (public command)
   - Execute command
                │
6. TikTok Downloader Feature:
   - Reply: "⏳ Mengunduh video..."
   - Call API siputzx
   - Download video (utility download.js)
   - Check size: 120MB > 90MB ✓
   - Reply: "🔄 Mengompres video..."
   - Compress video (utility compress.js)
   - Send video dengan caption
   - Cleanup temp file (utility cleanup.js)
                │
7. Baileys send message ke WhatsApp Server
                │
8. User terima video di WhatsApp
```

### Example 2: Owner kirim command "respond off"

```
1. Owner di WhatsApp: "respond off"
                │
2. Message Handler → Command Router
                │
3. Command Router:
   - Parse: command = "respond", args = ["off"]
   - Find command: respond (owner command)
   - Check owner: isOwner(sender) = true ✓
   - Execute command
                │
4. Respond Feature:
   - Update global state: botResponding = false
   - Reply: "❌ Bot berhenti merespons"
                │
5. Next messages dari user biasa:
   - Message Handler check: botResponding = false
   - Skip processing ✗
   - Bot tidak merespons
```

---

## Error Handling Strategy

### 1. Connection Errors
```javascript
// Auto-reconnect dengan delay
if (connection === 'close' && shouldReconnect) {
  setTimeout(() => connectBot(), 3000);
}
```

### 2. Command Errors
```javascript
try {
  await command.execute(sock, msg, args);
} catch (error) {
  logger.error('Command error:', error);
  await sock.sendMessage(msg.key.remoteJid, {
    text: '❌ Terjadi error, coba lagi nanti'
  });
}
```

### 3. API Errors
```javascript
// Di setiap fitur yang call external API
try {
  const response = await axios.get(apiUrl);
  // Process response
} catch (error) {
  logger.error('API error:', error);
  return { success: false, error: 'API tidak tersedia' };
}
```

### 4. File Operation Errors
```javascript
// Cleanup temp files meskipun error
try {
  // Download, compress, send
} finally {
  await cleanupFile(tempPath);
}
```

---

## Anti-Ban Strategy

### ❌ Yang HARUS DIHINDARI:
1. **Jangan fetch group metadata otomatis**:
   ```javascript
   // ❌ JANGAN
   const groupMetadata = await sock.groupMetadata(groupId);
   
   // ✅ BOLEH (hanya jika benar-benar perlu)
   // Dan hanya saat user request, bukan otomatis
   ```

2. **Jangan sync full history**:
   ```javascript
   // Config di socket
   syncFullHistory: false  // ✅
   ```

3. **Jangan mark online otomatis**:
   ```javascript
   markOnlineOnConnect: false  // ✅
   ```

4. **Jangan spam/broadcast massal**:
   - Add delay antar message
   - Rate limit commands
   - Mimic human behavior

### ✅ Best Practices:
1. Minimal metadata fetching
2. Use delay/rate limiting
3. Handle errors gracefully (jangan retry berlebihan)
4. Monitor bot activity
5. Rotate session (logout/login) sesekali

---

## Performance Considerations

### Memory Management:
- Cleanup temp files setelah processing
- Startup cleanup untuk orphan files
- Stream download untuk file besar
- Limit concurrent operations

### Scalability:
- Modular feature structure
- Easy to add/remove features
- Independent feature modules
- Shared utilities

### Monitoring:
- Log semua errors
- Track command usage (optional)
- Monitor memory/CPU dengan PM2
- Alert untuk connection issues

---

## Development Guidelines

### Adding New Features:
1. Buat folder di kategori yang sesuai
2. Follow feature structure standard
3. Use shared utilities
4. Handle errors properly
5. Update documentation

### Testing:
1. Test di development (local)
2. Test semua error scenarios
3. Test dengan different message types
4. Load testing untuk high traffic

### Deployment:
1. Use PM2 untuk production
2. Setup auto-restart
3. Monitor logs
4. Backup session regularly
