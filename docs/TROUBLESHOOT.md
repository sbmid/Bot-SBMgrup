# Troubleshooting Guide

## Issue 1: "Remove-Item not recognized"

**Problem:** Using CMD instead of PowerShell

**Solution:**
- Use `install.bat` instead of `install.ps1`
- Or open PowerShell: `powershell` then run commands

**CMD vs PowerShell Commands:**
| PowerShell | CMD |
|------------|-----|
| `Remove-Item -Recurse node_modules` | `rmdir /s /q node_modules` |
| `Remove-Item package-lock.json` | `del /f /q package-lock.json` |

---

## Issue 2: EPERM - Permission Denied

**Error:** `EPERM: operation not permitted, rmdir`

**Cause:** File/folder is locked by another process

**Solutions:**

### A. Close Programs
1. Close VSCode
2. Close all Node/npm processes
3. Close File Explorer in that folder

### B. Use Task Manager
```
Ctrl+Shift+Esc → Processes → End:
- node.exe
- npm.exe
- Code.exe (VSCode)
```

### C. Force Kill Node
```cmd
taskkill /F /IM node.exe
taskkill /F /IM npm.exe
```

### D. Manual Delete
```cmd
cd "c:\Users\HP\Downloads\PROJEK\bot baru wa"
rmdir /s /q node_modules
del /f /q package-lock.json
```

If still fails, restart computer.

---

## Issue 3: Network Error (ECONNRESET)

**Error:** `network aborted`, `ECONNRESET`

**Causes:**
- Slow/unstable internet
- Firewall/antivirus blocking
- Proxy issues
- npm registry timeout

**Solutions:**

### A. Retry Installation
```cmd
npm install --legacy-peer-deps
```

### B. Change npm Registry
```cmd
# Use official registry
npm config set registry https://registry.npmjs.org/

# Or use Taobao mirror (faster in Asia)
npm config set registry https://registry.npmmirror.com

# Verify
npm config get registry
```

### C. Increase Timeout
```cmd
npm config set fetch-timeout 60000
npm config set fetch-retry-maxtimeout 120000
npm install --legacy-peer-deps
```

### D. Disable Proxy
```cmd
npm config delete proxy
npm config delete https-proxy
```

### E. Use Offline Cache
If you have `node_modules` from another project:
```cmd
# Copy from working project
xcopy /E /I "C:\path\to\working\node_modules" "node_modules"

# Then install missing packages
npm install --legacy-peer-deps
```

---

## Issue 4: Sharp Installation Fails

**Error:** `sharp@0.32.6 install failed`

**Causes:**
- Missing build tools
- Architecture mismatch
- Prebuilt binaries not available

**Solutions:**

### A. Use Prebuilt Binary
```cmd
npm install --platform=win32 --arch=x64 sharp@0.32.6
```

### B. Skip Sharp (Optional)
```cmd
npm install --legacy-peer-deps --omit=optional
```

**Note:** Rich message will still work, but image processing may be limited.

### C. Downgrade Node
Sharp 0.32.6 works best with Node 16-18.

```cmd
node --version
# If Node 20+, consider downgrading to 18 LTS
```

### D. Install Build Tools (Last Resort)
```powershell
# Requires admin PowerShell
npm install --global windows-build-tools
```

---

## Issue 5: Outdated Version Warning

**Warning:** `@teamolduser/baileys@7.5.11 is outdated`

**Solution:** Already fixed in package.json with `"latest"`

**Verify version after install:**
```cmd
npm list @teamolduser/baileys
```

Should show latest version (7.6.x or higher as of 2026).

---

## Issue 6: Module Not Found After Install

**Error:** `Cannot find module '@teamolduser/baileys'`

**Solutions:**

### A. Verify Installation
```cmd
npm list @teamolduser/baileys
```

### B. Reinstall
```cmd
npm uninstall @teamolduser/baileys
npm install @teamolduser/baileys@latest --legacy-peer-deps
```

### C. Check node_modules
```cmd
dir node_modules\@teamolduser\baileys
```

Should show files. If empty, reinstall.

---

## Issue 7: Bot Won't Start

**Error:** Various startup errors

**Solutions:**

### A. Check Dependencies
```cmd
npm install --legacy-peer-deps
```

### B. Clear Cache
```cmd
npm cache clean --force
rmdir /s /q node_modules
del /f /q package-lock.json
npm install --legacy-peer-deps
```

### C. Check Node Version
```cmd
node --version
# Should be 16.x, 18.x, or 20.x
```

### D. Test Syntax
```cmd
node -c src/index.js
```

If no output, syntax is OK.

---

## Complete Clean Install Steps

**When all else fails:**

```cmd
# 1. Kill all processes
taskkill /F /IM node.exe
taskkill /F /IM npm.exe

# 2. Close VSCode and File Explorer

# 3. Delete dependencies
rmdir /s /q node_modules
del /f /q package-lock.json

# 4. Clear cache
npm cache clean --force

# 5. Set registry (optional, if network issues)
npm config set registry https://registry.npmmirror.com

# 6. Install
npm install --legacy-peer-deps

# 7. Verify
npm list @teamolduser/baileys
npm list sharp

# 8. Start bot
npm start
```

---

## Quick Command Reference

### Check Installations
```cmd
node --version
npm --version
npm list --depth=0
```

### Clear Everything
```cmd
rmdir /s /q node_modules
del /f /q package-lock.json
npm cache clean --force
```

### Install Variants
```cmd
# Standard
npm install --legacy-peer-deps

# Force (ignore conflicts)
npm install --force

# Skip optional deps
npm install --legacy-peer-deps --omit=optional

# Specific package
npm install @teamolduser/baileys@latest --legacy-peer-deps
```

### Network Configs
```cmd
# Show config
npm config list

# Set timeout
npm config set fetch-timeout 60000

# Change registry
npm config set registry https://registry.npmjs.org/

# Reset config
npm config delete proxy
npm config delete https-proxy
```

---

## Getting Help

If issues persist:

1. **Check logs:**
   ```cmd
   type "C:\Users\HP\AppData\Local\npm-cache\_logs\*-debug-0.log"
   ```

2. **Provide info:**
   - Node version: `node --version`
   - npm version: `npm --version`
   - OS: Windows version
   - Error message: Full text from terminal

3. **Alternative:** Use Docker
   ```dockerfile
   FROM node:18-alpine
   WORKDIR /app
   COPY package*.json ./
   RUN npm install --legacy-peer-deps
   COPY . .
   CMD ["npm", "start"]
   ```

---

## Success Checklist

After installation, verify:

- [ ] `node_modules/@teamolduser/baileys/` exists
- [ ] `npm list @teamolduser/baileys` shows version
- [ ] `npm list sharp` shows 0.32.6
- [ ] `npm start` runs without errors
- [ ] `.testbutton rich` works in WhatsApp
- [ ] No "module not found" errors

If all checked ✅, installation successful!
