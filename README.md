# Bot WhatsApp Multi-Session

Bot WhatsApp dengan fitur multi-session, dashboard web, dan berbagai command.

## Features

- ✅ Multi-session support (multiple WhatsApp accounts)
- ✅ Web dashboard dengan QR code scanner
- ✅ Interactive buttons (15+ types)
- ✅ Carousel/Cards messages
- ✅ Auto-reply system
- ✅ Downloader (TikTok, YouTube, etc)
- ✅ Sticker maker with watermark
- ✅ Image enhancement (HD, Remini, Upscale)
- ✅ Search (Google, Pinterest with carousel)
- ✅ Games & leaderboard
- ✅ Owner commands
- ✅ Custom menu editor

## Quick Start

```bash
# 1. Install dependencies
npm install --legacy-peer-deps

# 2. Start bot
npm start

# 3. Scan QR code or use pairing code
```

**Important:** Use `--legacy-peer-deps` flag to avoid Sharp version conflict.

## Troubleshooting

**If installation fails:**
```bash
# Just run again - npm will resume from where it stopped
npm install --legacy-peer-deps
```

**If permission error:**
```bash
taskkill /F /IM node.exe
npm install --legacy-peer-deps
```

See [docs/TROUBLESHOOT.md](docs/TROUBLESHOOT.md) for complete guide.

## Documentation

📚 **Guides:**
- [Installation](docs/INSTALL.md) - Installation guide
- [Troubleshooting](docs/TROUBLESHOOT.md) - Common issues & fixes
- [Architecture](docs/ARCHITECTURE.md) - Project structure
- [Features](docs/FEATURES.md) - Feature list
- [Commands](docs/COMMANDS.md) - Command reference

📖 **API Reference:**
- [Buttons](docs/BUTTONS.md) - 10+ button types with examples
- [Message Types](docs/MESSAGE_TYPES.md) - 30+ message types with examples
- [Tools](docs/TOOLS.md) - Image enhancement tools
- [Searching](docs/SEARCHING.md) - Google & Pinterest search

## Tech Stack

- [@teamolduser/baileys](https://www.npmjs.com/package/@teamolduser/baileys) - WhatsApp Web API (latest)
- Express - Web dashboard
- Sharp - Image processing
- FFmpeg - Video/audio processing
- Pino - Logging

## Commands

### General
```
.menu          - Show menu
.ping          - Check response time
.help          - Show help
```

### Downloader
```
.tt <url>      - Download TikTok video
.yt <url>      - Download YouTube video
.gdrive <url>  - Download Google Drive file
```

### Tools
```
.hd            - Enhance image to HD (reply to image)
.remini        - AI image enhancement (reply to image)
.upscale       - Upscale image resolution (reply to image)
```

### Searching
```
.google <query>     - Search Google (top 10 results)
.pin <query>        - Search Pinterest with carousel (5 cards)
```

### Sticker
```
s              - Convert image/video to sticker (reply to media)
wm <pack>|<author> - Add watermark to sticker
```

### Owner
```
.update             - Auto-update from GitHub
.update --install   - Update + install dependencies
.testbutton <type>  - Test button types (pix, quick, url, etc)
.testbutton all     - Test all 15 button types
.diagnostic         - Check baileys features
.reload             - Reload commands
.restart            - Restart bot
.clear              - Clear temp files
.respond <on/off>   - Toggle auto-reply
.eval <code>        - Execute JavaScript (dangerous!)
```

See [docs/COMMANDS.md](docs/COMMANDS.md) for complete list.

## Configuration

Edit `config/config.json`:

```json
{
  "botName": "Bot WhatsApp",
  "ownerNumber": "628xxx",
  "prefix": ".",
  "port": 3000
}
```

## Dashboard

Access web dashboard at `http://localhost:3000`

**Features:**
- 📱 QR code scanner
- 🔐 Session management
- ✏️ Menu editor with live preview
- 📊 Statistics & analytics
- 📁 File explorer with syntax highlighting
- 🎨 Background image upload
- 🏷️ Tag system documentation

## Development

```bash
# Start with PM2 (production)
npm run pm2

# Stop
npm run pm2:stop

# Restart  
npm run pm2:restart

# View logs
npm run pm2:logs

# Delete from PM2
npm run pm2:delete
```

## Button Types Supported

1. **Quick Reply** - Simple button responses
2. **URL Button** - Open links
3. **Copy Button** - Copy text to clipboard
4. **Call Button** - Dial phone number
5. **List/Dropdown** - Multi-section menu
6. **Location** - Request location
7. **Catalog** - Show business catalog
8. **Reminder** - Set reminder
9. **Address** - Request shipping address
10. **WebView** - In-app browser
11. **PIX Payment** - Payment button (Brazil)
12. **Carousel** - Cards with images
13. **Poll** - Create polls
14. **Product** - Product catalog
15. **Rich Message** - Tables, code, markdown

See [docs/BUTTONS.md](docs/BUTTONS.md) for code examples.

## Message Types Supported

- Text (markdown, mentions, links)
- Media (image, video, audio, document, sticker)
- Rich (table, code, list, LaTeX, markdown)
- Interactive (buttons, lists, polls, carousel)
- Special (contact, location, reaction, pin)
- Business (sticker pack, album, template)

See [docs/MESSAGE_TYPES.md](docs/MESSAGE_TYPES.md) for code examples.

## Project Structure

```
bot baru wa/
├── config/           # Configuration files
├── docs/             # Documentation
├── logs/             # Log files
├── session/          # WhatsApp sessions
├── src/
│   ├── core/         # Core bot logic
│   ├── features/     # Command modules
│   ├── utils/        # Utility functions
│   └── web/          # Web dashboard
├── temp/             # Temporary files
└── data/             # User data (menu, images)
```

## License

MIT

## Credits

Built with [@teamolduser/baileys](https://www.npmjs.com/package/@teamolduser/baileys) - Enhanced Baileys fork with native rich message support, interactive buttons, and advanced features.
