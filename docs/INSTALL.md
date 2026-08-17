# Installation Guide for @teamolduser/baileys

## Issue: Sharp Version Conflict

`@teamolduser/baileys` requires `sharp@^0.32.6` but we had `sharp@0.35.3` installed.

## Solution: Clean Install

Run these commands in order:

```powershell
# 1. Remove old dependencies
Remove-Item -Recurse -Force node_modules
Remove-Item -Force package-lock.json

# 2. Install with legacy peer deps
npm install --legacy-peer-deps

# 3. Verify installation
npm list @teamolduser/baileys
npm list sharp
```

## Alternative: Keep Sharp 0.35.3

If you want to keep the newer Sharp version, install with force:

```powershell
npm install @teamolduser/baileys@^7.4.5 --force
```

**Note:** `--force` may cause compatibility issues. Use `--legacy-peer-deps` for safer installation.

## After Installation

1. Start the bot:
   ```powershell
   npm start
   ```

2. Test rich messages:
   ```
   .testbutton rich
   ```

3. Test all buttons:
   ```
   .testbutton all
   ```

## Troubleshooting

### If installation still fails:

1. **Clear npm cache:**
   ```powershell
   npm cache clean --force
   ```

2. **Try with specific Node version:**
   ```powershell
   # Check your Node version
   node --version
   
   # @teamolduser/baileys works best with Node 18+
   ```

3. **Manual dependency resolution:**
   Edit `package.json` and add:
   ```json
   "overrides": {
     "sharp": "^0.32.6"
   }
   ```

### If Sharp fails to install:

Sharp requires native binaries. On Windows:

1. Install Visual Studio Build Tools
2. Or use prebuilt binaries:
   ```powershell
   npm install --platform=win32 --arch=x64 sharp@0.32.6
   ```

## Package Comparison

| Package | Current | Required | Status |
|---------|---------|----------|--------|
| @teamolduser/baileys | - | ^7.4.5 | ✅ Installing |
| sharp | 0.35.3 | ^0.32.6 | ⬇️ Downgraded |
| axios | 1.7.9 | - | ✅ Keep |
| express | 4.22.2 | - | ✅ Keep |

## Features After Installation

With `@teamolduser/baileys@7.4.5`, you'll get:

✅ Native rich message helpers (sendTable, sendCodeBlock, sendMarkdown)
✅ Interactive buttons with generateCombinedButtons
✅ Carousel messages with proper rendering
✅ Voice call support (sock.initiateCall)
✅ Album messages (multiple media in one message)
✅ Username management (@username support)
✅ Sticker pack sending
✅ Auto-reply system
✅ Message scheduler
✅ Anti-delete handler

See `docs/BUTTONS.md` and `docs/MESSAGE_TYPES.md` for full documentation.
