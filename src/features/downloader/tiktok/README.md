# TikTok Downloader Feature

Fitur untuk download video TikTok tanpa watermark.

## Command

- **Name**: `tt`
- **Aliases**: `tiktok`, `ttdl`
- **Category**: Downloader
- **Access**: Public (semua user)

## Usage

```
tt <url>
.tt <url>
tiktok <url>
```

## Examples

```
tt https://vt.tiktok.com/ZSjXNEnbC/
.tt https://vm.tiktok.com/abcd123/
tiktok https://www.tiktok.com/@user/video/1234567890
```

## Flow

1. User kirim command dengan URL TikTok
2. Bot validasi URL
3. Bot reply "⏳ Mengunduh video TikTok..."
4. Bot call API siputzx untuk get video data
5. Bot download video tanpa watermark
6. Jika size > 90MB:
   - Bot update status "🔄 Mengompres video..."
   - Bot compress video dengan FFmpeg
7. Bot kirim video dengan caption (author, views, likes, comments, shares)
8. Bot delete loading message
9. Bot cleanup temp file

## API

- **Endpoint**: `https://api.siputzx.my.id/api/d/tiktok/v2`
- **Method**: GET
- **Query**: `url` (encoded TikTok URL)

### Response Structure

```json
{
  "status": true,
  "data": {
    "no_watermark_link_hd": "https://...",
    "no_watermark_link": "https://...",
    "author_nickname": "Username",
    "play_count": "10900000",
    "like_count": "183000",
    "comment_count": "1800",
    "share_count": "1900",
    "text": "Video description"
  }
}
```

## Features

### Auto-Compress
- Video > 90MB otomatis di-compress
- Target: max 90MB (configurable di `config/config.json`)
- User diberi notifikasi saat compressing
- Jika compress gagal, tetap kirim original video

### Caption Natural
Format caption:
```
📹 TikTok Video

👤 Author: [Author Name]
📝 [Video description]

👁️ [Views] views
❤️ [Likes] likes
💬 [Comments] comments
🔄 [Shares] shares
```

Number formatting: 1000 → 1.0K, 1000000 → 1.0M

### Error Handling

**Invalid URL**:
```
❌ URL tidak valid. Gunakan URL TikTok yang benar.
```

**API Error**:
```
❌ Gagal mengambil data video. API tidak tersedia atau URL tidak valid.
```

**Download Failed**:
```
❌ Gagal mengunduh video: [error message]
```

**Video Not Found**:
```
❌ URL video tidak ditemukan. Video mungkin private atau dihapus.
```

### Cleanup
- Temp file otomatis dihapus 5 detik setelah video terkirim
- Jika error, temp file juga dibersihkan

## Configuration

Edit `config/config.json`:

```json
{
  "settings": {
    "maxVideoSize": 90
  }
}
```

- `maxVideoSize`: Batas size video (MB) sebelum compress

## Dependencies

- `axios` - HTTP client untuk API call
- `fluent-ffmpeg` - Video compression
- FFmpeg harus terinstall di system

## Notes

- Support URL: tiktok.com, vt.tiktok.com, vm.tiktok.com
- Prioritas download: HD watermark-free > standard watermark-free
- Timeout API: 30 detik
- Timeout download: 60 detik
- Compression bisa memakan waktu (tergantung size video)

## Future Improvements

- [ ] Support download slides (carousel)
- [ ] Support audio only download
- [ ] Multiple quality options (user pilih)
- [ ] Batch download (multiple URLs)
