# Respond On/Off Command

Command untuk owner mengontrol respons bot (matikan/nyalakan).

## Command

- **Name**: `respond`
- **Aliases**: `resp`, `response`
- **Category**: Owner
- **Access**: Owner only

## Usage

```
respond on
respond off
respond
```

## Examples

### Nyalakan bot
```
respond on
.respond on
```

Response:
```
✅ Bot sekarang merespons semua command
```

### Matikan bot
```
respond off
.respond off
```

Response:
```
❌ Bot berhenti merespons (kecuali owner commands)
```

### Cek status
```
respond
```

Response:
```
📊 Status Bot: ON (merespons)

Gunakan:
• respond on - Nyalakan bot
• respond off - Matikan bot
```

## Behavior

### When Bot is OFF (respond off)
- Bot **TIDAK merespons** command dari user biasa
- Bot **TETAP merespons** owner commands
- Owner tetap bisa:
  - respond on (nyalakan kembali)
  - crm (cek metadata)
  - clear (bersihkan temp)
  - menu owner (lihat owner menu)

### When Bot is ON (respond on)
- Bot merespons semua command (dari semua user)
- Normal operation

## Use Cases

### Maintenance Mode
Owner bisa matikan bot sementara untuk maintenance:
```
respond off
[lakukan maintenance]
respond on
```

### Private Mode
Jika ingin bot hanya untuk owner saja:
```
respond off
[bot hanya respond owner]
```

### Testing
Matikan bot saat testing fitur baru agar user tidak terganggu:
```
respond off
[test features]
respond on
```

## Technical Details

- **State**: Global variable `botResponding` di command-router
- **Default**: `true` (bot ON)
- **Persistence**: State hilang saat bot restart (reset ke ON)
- **Check**: Message handler check state sebelum proses command

## Future Improvements

- [ ] Persist state ke config/database (survive restart)
- [ ] Schedule auto on/off (contoh: mati jam 12 malam)
- [ ] Whitelist users (bot off tapi specific users tetap bisa)
