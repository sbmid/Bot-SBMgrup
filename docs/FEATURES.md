# Mapping Fitur Bot WhatsApp

Dokumentasi lengkap semua fitur bot, struktur folder, dan cara kerja setiap command.

---

## Struktur Fitur

### 1. Downloader (src/features/downloader/)
Kategori untuk semua fitur download media dari platform lain.

#### TikTok Downloader (tiktok/)
- **File**: `src/features/downloader/tiktok/index.js`
- **Command**: `tt`, `tiktok`, `ttdl`
- **Prefix**: Flexible (dengan atau tanpa `.`)
- **Fungsi**: Download video TikTok tanpa watermark
- **API**: siputzx.my.id
- **Fitur khusus**: Auto-compress video > 90MB
- **Dependencies**: axios, fluent-ffmpeg
- **Flow**:
  1. User kirim command + URL TikTok
  2. Bot reply "⏳ Mengunduh video..."
  3. Call API siputzx untuk get video link
  4. Download video ke temp folder
  5. Check file size → jika > 90MB: compress dengan notif "🔄 Mengompres video..."
  6. Kirim video ke user dengan caption (author, views, likes)
  7. Cleanup: hapus file dari temp folder

**Error Handling:**
- Invalid URL → Reply "URL tidak valid"
- API error → Reply "Gagal mengunduh, coba lagi nanti"
- Download failed → Log error, reply user
- Compress failed → Tetap kirim original jika memungkinkan

---

### 2. Owner Commands (src/features/owner/)
Kategori untuk command khusus owner bot.

#### Respond On/Off (respond/)
- **File**: `src/features/owner/respond/index.js`
- **Command**: `respond on` / `respond off`
- **Fungsi**: Matikan/nyalakan respons bot
- **Access**: Owner only (check dari config.json)
- **State**: Global variable `botResponding` (boolean)
- **Flow**:
  1. Owner kirim command `respond on` atau `respond off`
  2. Bot update state `botResponding`
  3. Reply: "✅ Bot sekarang merespons" atau "❌ Bot berhenti merespons"
  4. Message handler check state sebelum proses command

#### CRM - Message Metadata (crm/)
- **File**: `src/features/owner/crm/index.js`
- **Command**: `crm` (reply ke message)
- **Fungsi**: Tampilkan metadata lengkap dari pesan
- **Access**: Owner only
- **Flow**:
  1. Owner reply pesan dengan command `crm`
  2. Bot extract metadata dari quoted message
  3. Format data: remoteJid, participant, timestamp, type, messageID, dll
  4. Kirim formatted metadata ke owner

**Metadata yang ditampilkan:**
- Sender info (JID, pushName)
- Timestamp (readable format)
- Message type (text, image, video, dll)
- Message ID
- Quoted info (jika ada)
- Group info (jika di grup)

#### Clear Temp Files (clear/)
- **File**: `src/features/owner/clear/index.js`
- **Command**: `clear`
- **Fungsi**: Bersihkan semua file temporary
- **Access**: Owner only
- **Flow**:
  1. Owner kirim command `clear`
  2. Bot reply "🔍 Memindai file temporary..."
  3. Scan folder temp/ untuk list files
  4. Delete semua files
  5. Reply statistics: "🗑️ Berhasil menghapus X files (X MB)"

#### Owner Menu (menu/)
- **File**: `src/features/owner/menu/index.js`
- **Command**: `menu owner`
- **Fungsi**: Tampilkan list owner commands
- **Access**: Owner only
- **Output**: List semua command owner dengan deskripsi

---

### 3. General Commands (src/features/general/)
Kategori untuk command umum yang bisa diakses semua user.

#### Menu Publik (menu/)
- **File**: `src/features/general/menu/index.js`
- **Command**: `menu`
- **Fungsi**: Tampilkan list command yang tersedia untuk user
- **Access**: Public
- **Output**: List command berdasarkan kategori (Downloader, Umum)

---

## Core System (src/core/)

### Connection Handler (connection.js)
- **Fungsi**: Handle koneksi Baileys, authentication, reconnection
- **Authentication Method**: Pairing Code
- **Anti-ban Config**:
  - `syncFullHistory: false` - Jangan sync full history
  - `markOnlineOnConnect: false` - Jangan auto mark online
  - `generateHighQualityLinkPreview: false` - Kurangi API calls
  - `getMessage: async () => null` - Minimal message caching
- **Auto-reconnect**: 3 detik delay setelah disconnect
- **Session**: Disimpan di folder `session/` dengan `useMultiFileAuthState`

### Message Handler (message-handler.js)
- **Fungsi**: Listen event `messages.upsert`, filter messages
- **Filter**: Hanya proses text messages dari user (bukan dari bot sendiri)
- **Important**: TIDAK fetch group metadata atau participant info otomatis
- **Flow**:
  1. Terima message event
  2. Check: bukan message dari bot sendiri
  3. Check: `botResponding` state (jika false, skip)
  4. Extract text content
  5. Pass ke command router

### Command Router (command-router.js)
- **Fungsi**: Parse command, route ke fitur yang sesuai
- **Prefix**: Flexible - support dengan prefix (`.tt`) atau tanpa prefix (`tt`)
- **Flow**:
  1. Parse text message untuk extract command & args
  2. Cari command di list (by name atau aliases)
  3. Check owner permission (jika command ownerOnly)
  4. Execute command function
  5. Error handling per command

---

## Utilities (src/utils/)

### logger.js
- **Fungsi**: Console logging dengan timestamp dan level (info, warn, error)
- **Usage**: `logger.info('Bot started')`, `logger.error('Error:', err)`

### download.js
- **Fungsi**: Download file dari URL ke local path
- **Method**: Stream download dengan axios
- **Return**: { filePath, fileSize }
- **Features**: Progress tracking, timeout (60 detik)

### compress.js
- **Fungsi**: Compress video dengan FFmpeg
- **Target**: Max 90MB dengan kualitas reasonable
- **Method**: Reduce bitrate, resolution jika perlu
- **Return**: { compressedPath, finalSize }
- **Features**: Progress callback untuk tracking

### cleanup.js
- **Fungsi**: Manajemen file temporary
- **Methods**:
  - `scanTempFiles()` - List semua files di temp/
  - `deleteOldFiles(maxAgeDays)` - Hapus files lama
  - `clearAllTemp()` - Hapus semua temp files
- **Return**: { deletedCount, freedSize }

---

## Configuration (config/)

### config.json
Konfigurasi utama bot:

```json
{
  "botName": "Bot WhatsApp",
  "prefix": ".",
  "owners": [
    "628123456789@s.whatsapp.net",
    "",
    "",
    "",
    ""
  ],
  "settings": {
    "autoRead": false,
    "autoTyping": false,
    "maxVideoSize": 90,
    "responseDelay": 1000
  }
}
```

**Cara edit:**
- `owners`: Isi dengan nomor WhatsApp owner (format: 628xxx@s.whatsapp.net)
- `prefix`: Default command prefix
- `maxVideoSize`: Batas size (MB) sebelum compress
- `responseDelay`: Delay antar response (ms) untuk mimic human

---

## Menambah Fitur Baru

### Langkah-langkah:

1. **Buat folder fitur di kategori yang sesuai**:
   ```
   src/features/<category>/<feature-name>/
   ```

2. **Buat file index.js dengan struktur**:
   ```javascript
   module.exports = {
     name: 'commandname',
     aliases: ['alias1', 'alias2'],
     category: 'category',
     description: 'Deskripsi fitur',
     usage: 'commandname <args>',
     ownerOnly: false,
     
     async execute(sock, msg, args) {
       // Logic command di sini
     }
   }
   ```

3. **Export command di index.js kategori**:
   ```javascript
   // src/features/<category>/index.js
   const newFeature = require('./feature-name');
   module.exports = [newFeature, ...];
   ```

4. **Update dokumentasi**:
   - Tambahkan entry di `docs/FEATURES.md`
   - Buat `README.md` di folder fitur (optional)
   - Update `docs/COMMANDS.md`

5. **Test fitur**:
   - Restart bot
   - Test command di WhatsApp
   - Check error handling

---

## Best Practices

### Anti-Ban Tips:
- ❌ Jangan fetch group metadata otomatis
- ❌ Jangan broadcast massal dalam waktu singkat
- ❌ Jangan spam command
- ✅ Gunakan delay antar response
- ✅ Mimic human behavior
- ✅ Jangan sync full history

### Performance:
- Cleanup temp files secara berkala
- Monitor memory usage
- Log errors untuk debugging
- Use PM2 untuk production

### Security:
- Jangan commit folder `session/`
- Protect nomor owner di config
- Validate user input
- Handle errors gracefully
