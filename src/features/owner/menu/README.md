# Owner Menu Command

Command untuk owner melihat list semua owner commands.

## Command

- **Name**: `menuowner`
- **Aliases**: `ownermenu`, `omenu`
- **Category**: Owner
- **Access**: Owner only

## Usage

```
menuowner
.menuowner
ownermenu
omenu
```

## Output Example

```
👑 Bot WhatsApp - Owner Menu

• .respond (resp, response)
  Matikan/nyalakan respons bot
  Usage: .respond <on|off>

• .crm (metadata, info)
  Cek metadata pesan secara lengkap (reply message)
  Usage: .crm (reply ke message)

• .clear (cleanup, clean)
  Bersihkan file temporary
  Usage: .clear

• .menuowner (ownermenu, omenu)
  Tampilkan menu owner commands
  Usage: .menuowner

━━━━━━━━━━━━━━━━━━━━
📝 Notes:
• Commands ini hanya bisa digunakan owner
• User biasa tidak bisa akses owner commands

💡 Ketik .menu untuk lihat public menu
```

## Features

### Owner Commands Only
- Filter hanya commands dengan `ownerOnly: true`
- Tidak tampilkan public commands
- Exclusive untuk owner

### Detailed Info
Setiap command menampilkan:
- **Name & Aliases** - Nama command dan alias
- **Description** - Deskripsi lengkap
- **Usage** - Cara pakai command (jika ada)

### Clear Format
- 👑 Icon untuk menandakan owner menu
- Clean structure
- Easy to read
- WhatsApp markdown support

## Command List

Commands yang muncul di owner menu:

### 1. respond
Kontrol respons bot (on/off)
```
respond on   - Nyalakan bot
respond off  - Matikan bot
respond      - Cek status
```

### 2. crm
Check message metadata
```
crm  - Reply message untuk lihat metadata
```

### 3. clear
Bersihkan temp files
```
clear  - Hapus semua file temporary
```

### 4. menuowner
Tampilkan owner menu (command ini)
```
menuowner  - Lihat owner menu
```

## Use Cases

### New Owner
Owner baru yang belum tahu commands:
```
Owner: menuowner
[lihat semua owner commands available]
```

### Forgot Command
Lupa nama command owner:
```
Owner: menuowner
[cari command yang dibutuhkan]
```

### Check Available Features
Cek fitur owner apa saja yang ada:
```
Owner: menuowner
[explore owner features]
```

## Access Control

### Owner Only
- Command ini **hanya bisa digunakan owner**
- Nomor owner di-set di `config/config.json`
- User biasa yang coba akses: **silent** (no response)

### How to Add Owner
Edit `config/config.json`:
```json
{
  "owners": [
    "628123456789@s.whatsapp.net",
    "628987654321@s.whatsapp.net",
    "",
    "",
    ""
  ]
}
```

Format: `62[nomor]@s.whatsapp.net`

## Comparison

### menu (Public)
- Access: All users
- Shows: Public commands only
- Filters out: Owner commands

### menuowner (Owner)
- Access: Owner only
- Shows: Owner commands only
- Filters out: Public commands

## Technical Details

- **Dynamic**: Auto-load dari command-router
- **Filter**: Only `ownerOnly: true` commands
- **Config**: Bot name & prefix dari config.json
- **Security**: Command check isOwner() di router

## Notes

- Owner menu terpisah dari public menu
- User biasa **tidak bisa lihat** owner menu
- Auto-update saat ada owner command baru
- Format consistent dengan public menu

## Future Improvements

- [ ] Command categories dalam owner menu
- [ ] Extended help per command
- [ ] Command usage examples
- [ ] Interactive buttons untuk execute commands
