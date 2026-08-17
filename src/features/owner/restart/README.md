# Restart Command

Restart bot process - Owner only.

## Usage

```
restart
```

## Aliases

- `reboot`
- `rs`

## How It Works

1. Send confirmation message
2. Wait 1 second
3. Call `process.exit(0)`
4. PM2/nodemon will auto-restart (if configured)

## Requirements

Untuk auto-restart setelah exit, gunakan salah satu:

### Option 1: PM2 (Recommended)
```bash
npm install -g pm2
pm2 start src/index.js --name "whatsapp-bot"
pm2 save
```

### Option 2: Nodemon (Development)
```bash
npm install -g nodemon
nodemon src/index.js
```

### Option 3: Manual Script
Buat script restart otomatis di shell.

## Notes

- ⚠️ Tanpa PM2/nodemon, bot akan **mati** setelah restart (harus manual `npm start` lagi)
- ✅ Dengan PM2, bot akan **otomatis restart** dalam 1-2 detik
- Session tetap tersimpan, tidak perlu pairing ulang

## Example

```
> restart
🔄 Restarting bot...

⏳ Bot akan kembali dalam beberapa detik.

[Bot exits dan auto-restart dengan PM2]
```
