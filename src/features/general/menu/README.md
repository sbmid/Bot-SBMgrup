# Menu Command (Public)

Command untuk menampilkan list semua command yang tersedia untuk user biasa.

## Command

- **Name**: `menu`
- **Aliases**: `help`, `commands`
- **Category**: General
- **Access**: Public (semua user)

## Usage

```
menu
.menu
help
```

## Output Example

```
📋 Bot WhatsApp - Menu

🔽 Downloader
• .tt (tiktok, ttdl)
  Download video TikTok tanpa watermark

ℹ️ Umum
• .menu (help, commands)
  Tampilkan menu command bot

━━━━━━━━━━━━━━━━━━━━
💡 Tips:
• Command bisa pakai prefix (.) atau tanpa prefix
• Contoh: .tt <url> atau tt <url>

📝 Ketik .menu untuk lihat menu ini lagi
```

## Features

### Dynamic Command List
- Auto-load commands dari semua kategori
- Filter out owner commands (tidak ditampilkan ke public)
- Group by category untuk organized view

### Category Icons
- 🔽 Downloader - Download commands
- ℹ️ Umum - General commands
- 👑 Owner - Owner commands (tidak tampil di public menu)

### Command Info
Setiap command menampilkan:
- **Name** - Nama command utama
- **Aliases** - Alias commands (dalam kurung)
- **Description** - Deskripsi singkat fitur

### Tips Section
Tips penggunaan:
- Flexible prefix info
- Contoh penggunaan
- Cara lihat menu lagi

## Behavior

### Public Menu
- Hanya tampilkan commands dengan `ownerOnly: false`
- Owner commands di-filter (tidak tampil)
- Accessible oleh semua user

### Format
- Clean dan readable
- Grouped by category
- With icons untuk visual appeal
- Formatted dengan WhatsApp markdown (*bold*, _italic_)

## Use Cases

### New User
```
User: menu
[lihat semua command yang available]
```

### Forgot Command
```
User: Gimana cara download TikTok?
User: menu
[cari command TikTok di menu]
```

### Explore Features
```
User: menu
[explore semua fitur bot]
```

## Technical Details

- **Dynamic**: Auto-load dari command-router
- **Filter**: Skip commands dengan `ownerOnly: true`
- **Grouping**: Group by `cmd.category`
- **Config**: Bot name & prefix dari config.json

## Customization

### Bot Name
Edit `config/config.json`:
```json
{
  "botName": "Your Bot Name"
}
```

### Prefix
Edit `config/config.json`:
```json
{
  "prefix": "!"
}
```

### Add New Commands
New commands otomatis muncul di menu jika:
1. Command exported di category index.js
2. Command punya property: name, category, description
3. Command `ownerOnly: false` (untuk public menu)

## Related Commands

- **menu owner** - Menu untuk owner (list owner commands)

## Notes

- Menu ini **public** - semua user bisa akses
- Owner commands **tidak tampil** di menu ini
- Owner commands ada di `menu owner` (owner only)
- Auto-update saat ada command baru ditambahkan

## Future Improvements

- [ ] Command search (search command by keyword)
- [ ] Command detail (info lengkap per command)
- [ ] Category filter (tampilkan specific category)
- [ ] Interactive menu (button-based)
