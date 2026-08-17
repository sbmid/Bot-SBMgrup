# Clear Command

Command untuk owner membersihkan semua file temporary.

## Command

- **Name**: `clear`
- **Aliases**: `cleanup`, `clean`
- **Category**: Owner
- **Access**: Owner only

## Usage

```
clear
.clear
cleanup
```

## Flow

1. Owner kirim command `clear`
2. Bot reply "🔍 Memindai file temporary..."
3. Bot scan folder `temp/`
4. Bot delete semua files (kecuali .gitkeep)
5. Bot update message dengan statistics

## Output Examples

### Ada Files yang Dihapus

```
🗑️ Berhasil membersihkan temp files

📊 Statistics:
• Files dihapus: 15
• Space freed: 234.56 MB
```

### Folder Sudah Bersih

```
✨ Folder temp sudah bersih

📊 Statistics:
• Files: 0
• Size: 0 MB
```

### Ada Errors

```
🗑️ Berhasil membersihkan temp files

📊 Statistics:
• Files dihapus: 12
• Space freed: 123.45 MB
• Errors: 3 files gagal dihapus
```

## What Gets Deleted

Bot akan menghapus semua files di folder `temp/` KECUALI:
- `.gitkeep` - File marker untuk git (tidak dihapus)

Files yang dihapus:
- Video downloads (TikTok, dll)
- Compressed videos
- Temporary processing files
- Orphan files dari error processing

## Safety

### Files yang Sedang Digunakan
Jika ada file sedang digunakan (contoh: video sedang di-upload), file tersebut akan:
- Skip (tidak dihapus)
- Counted sebagai error
- Error di-log ke console

### Automatic Cleanup
Bot juga punya automatic cleanup:
- **Startup cleanup**: Saat bot start, hapus files > 24 jam
- **Post-processing cleanup**: Setelah kirim file, auto-delete (5 detik delay)

Manual `clear` command untuk:
- Cleanup immediate (tidak tunggu 24 jam)
- Clear semua files sekarang juga
- Free up disk space

## Use Cases

### Disk Space Full
```
Owner: clear
[free up space immediately]
```

### After Heavy Usage
```
[bot dipakai download banyak video]
Owner: clear
[bersihkan semua temp files]
```

### Regular Maintenance
```
[setiap minggu]
Owner: clear
[maintenance rutin]
```

### Before Backup
```
[sebelum backup bot]
Owner: clear
[bersihkan temp agar backup kecil]
```

## Technical Details

- **Target Directory**: `./temp/`
- **Method**: `fs.unlinkSync()` per file
- **Error Handling**: Try-catch per file (jika 1 file error, lanjut ke file berikutnya)
- **Statistics**: Track deleted count & freed size
- **Logging**: Log semua activity ke console

## Performance

- **Speed**: Fast (~1-2 detik untuk 20 files)
- **Safe**: Tidak crash jika file sedang digunakan
- **Efficient**: Delete per file (tidak recursive)

## Errors yang Mungkin Terjadi

### Permission Denied
```
Failed to delete video.mp4: EACCES
```
**Cause**: File tidak punya permission untuk dihapus  
**Solution**: Check file permissions

### File in Use
```
Failed to delete temp.mp4: EBUSY
```
**Cause**: File sedang digunakan process lain  
**Solution**: Tunggu proses selesai, clear lagi

### Directory Not Found
```
Temp directory tidak ditemukan
```
**Cause**: Folder temp/ tidak exist  
**Solution**: Bot akan create folder otomatis di startup

## Best Practices

1. **Regular Cleanup**: Jalankan `clear` secara berkala (misal: setiap hari/minggu)
2. **Before Deploy**: Clear temp files sebelum push/deploy
3. **Monitor Disk**: Jika disk space low, clear immediately
4. **After Testing**: Clear setelah testing download features

## Notes

- Command ini **aman** - hanya delete files di temp/
- **Tidak delete** files di folder lain (session/, logs/, dll)
- **Tidak recursive** - hanya delete files di root temp/, bukan subfolder
- **Fast operation** - biasanya selesai dalam 1-2 detik

## Future Improvements

- [ ] Selective clear (by file age, type, size)
- [ ] Schedule auto-clear (contoh: daily at midnight)
- [ ] Clear other folders (logs/, session backups, dll)
- [ ] Confirmation prompt untuk clear besar (>1GB)
