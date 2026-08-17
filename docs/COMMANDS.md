# Referensi Command Bot WhatsApp

Daftar lengkap semua command yang tersedia di bot.

---

## Format Command

Command bisa digunakan dengan atau tanpa prefix:
- **Dengan prefix**: `.commandname args`
- **Tanpa prefix**: `commandname args`

Default prefix: `.` (bisa diubah di `config/config.json`)

---

## 🔽 Downloader Commands

### TikTok Downloader
**Command**: `tt`, `tiktok`, `ttdl`  
**Usage**: `tt <url>`  
**Deskripsi**: Download video TikTok tanpa watermark  
**Access**: Public (semua user)

**Contoh**:
```
tt https://vt.tiktok.com/ZSjXNEnbC/
.tt https://vt.tiktok.com/ZSjXNEnbC/
tiktok https://vt.tiktok.com/ZSjXNEnbC/
```

**Response**:
1. "⏳ Mengunduh video..."
2. (Jika > 90MB) "🔄 Mengompres video..."
3. Video terkirim dengan caption (author, views, likes)

**Error Messages**:
- "❌ URL tidak valid"
- "❌ Gagal mengunduh video, coba lagi nanti"

---

## 👑 Owner Commands

Commands berikut hanya bisa digunakan oleh owner (nomor yang terdaftar di `config/config.json`).

### Respond On/Off
**Command**: `respond`  
**Usage**: `respond <on|off>`  
**Deskripsi**: Aktifkan atau matikan respons bot  
**Access**: Owner only

**Contoh**:
```
respond on
respond off
.respond on
```

**Response**:
- `respond on`: "✅ Bot sekarang merespons"
- `respond off`: "❌ Bot berhenti merespons"

**Note**: Saat bot dimatikan dengan `respond off`, bot tidak akan merespons command dari user biasa, tapi tetap merespons owner commands.

---

### CRM - Check Message Metadata
**Command**: `crm`  
**Usage**: `crm` (reply ke message yang ingin dicek)  
**Deskripsi**: Tampilkan metadata lengkap dari sebuah pesan  
**Access**: Owner only

**Contoh**:
1. User/Owner kirim pesan
2. Owner reply pesan tersebut dengan: `crm`

**Response**:
```
📊 Message Metadata

Sender: +62812345xxxx
Name: John Doe
JID: 628123456789@s.whatsapp.net
Timestamp: 2026-08-15 15:30:45
Message Type: text
Message ID: 3EB0XXXXX...
Is Group: Yes
Group JID: 123456789@g.us
```

**Metadata yang ditampilkan**:
- Sender info (nomor, nama, JID)
- Timestamp (readable format)
- Message type (text, image, video, dll)
- Message ID
- Group info (jika di grup)
- Quoted message info (jika ada reply)

---

### Clear Temporary Files
**Command**: `clear`  
**Usage**: `clear`  
**Deskripsi**: Bersihkan semua file temporary di folder temp/  
**Access**: Owner only

**Contoh**:
```
clear
.clear
```

**Response**:
```
🔍 Memindai file temporary...
🗑️ Berhasil menghapus 5 files (123.45 MB)
```

**Note**: Command ini akan menghapus semua file di folder `temp/`. File yang sedang digunakan mungkin gagal dihapus (akan di-skip).

---

### Owner Menu
**Command**: `menu owner`  
**Usage**: `menu owner`  
**Deskripsi**: Tampilkan list semua owner commands  
**Access**: Owner only

**Contoh**:
```
menu owner
.menu owner
```

**Response**:
```
👑 Menu Owner

• respond on/off - Kontrol respons bot
• crm - Cek metadata pesan (reply message)
• clear - Bersihkan file temporary
• menu owner - Tampilkan menu ini
```

---

## ℹ️ General Commands

Commands yang bisa digunakan semua user.

### Menu
**Command**: `menu`  
**Usage**: `menu`  
**Deskripsi**: Tampilkan list command yang tersedia  
**Access**: Public (semua user)

**Contoh**:
```
menu
.menu
```

**Response**:
```
📋 Menu Bot WhatsApp

🔽 Downloader:
• tt - Download video TikTok

ℹ️ Umum:
• menu - Tampilkan menu ini
```

---

## Tips Penggunaan

### 1. Flexible Prefix
Bot support command dengan atau tanpa prefix:
- ✅ `.tt url` → Bekerja
- ✅ `tt url` → Bekerja
- ✅ `.menu` → Bekerja
- ✅ `menu` → Bekerja

### 2. Command Aliases
Beberapa command punya alias:
- `tt` = `tiktok` = `ttdl`

### 3. Case Sensitive
Command **case sensitive**:
- ✅ `menu` → Bekerja
- ❌ `MENU` → Tidak bekerja
- ❌ `Menu` → Tidak bekerja

### 4. Rate Limiting
Bot punya delay antar response (default 1 detik) untuk mimic human behavior. Jangan spam command terlalu cepat.

### 5. Error Handling
Jika command error atau tidak bekerja:
1. Cek format command sudah benar
2. Cek URL valid (untuk downloader)
3. Tunggu beberapa detik dan coba lagi
4. Jika masih error, hubungi owner

---

## Command Flow Chart

```
User kirim message
       ↓
Bot cek: botResponding?
       ↓ (Yes)
Bot parse command
       ↓
Command ditemukan?
       ↓ (Yes)
Cek permission (ownerOnly?)
       ↓
Owner? / Public?
       ↓ (Authorized)
Execute command
       ↓
Send response
```

---

## Troubleshooting

### Command tidak direspons
**Kemungkinan**:
1. Bot sedang offline
2. Bot dimatikan dengan `respond off` (owner only)
3. Format command salah
4. Command tidak exist

**Solusi**:
1. Cek bot online di WhatsApp linked devices
2. (Owner) Aktifkan dengan `respond on`
3. Cek format command di dokumentasi ini
4. Ketik `menu` untuk lihat command available

### Download gagal
**Kemungkinan**:
1. URL tidak valid
2. API external down
3. Video private/dihapus
4. Network error

**Solusi**:
1. Cek URL benar dan lengkap
2. Coba lagi beberapa saat
3. Coba video lain
4. Hubungi owner jika masalah berlanjut

### Bot lambat merespons
**Kemungkinan**:
1. File besar sedang di-download/compress
2. Server load tinggi
3. Network lambat

**Solusi**:
1. Tunggu proses selesai (download/compress bisa lama untuk file besar)
2. Jangan kirim command berulang-ulang
3. Tunggu beberapa menit

---

## Future Commands (Planned)

Commands yang akan ditambahkan di update selanjutnya:

### Downloader:
- [ ] Instagram downloader
- [ ] YouTube downloader
- [ ] Twitter/X downloader
- [ ] Facebook downloader

### General:
- [ ] Sticker maker
- [ ] AI Chat (ChatGPT integration)

### Owner:
- [ ] Broadcast message
- [ ] Block/unblock user
- [ ] Bot statistics

---

**Dokumentasi terakhir update**: 2026-08-15
