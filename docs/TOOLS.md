# Tools Category

Image enhancement tools using Alyachan API.

## Commands

### 1. HD - Enhance Image Quality
**Usage:** `.hd` (reply to image)

**Aliases:** `enhance`, `hq`

**Description:** Enhance image quality to HD resolution using AI.

**Example:**
```
[Reply to image]
.hd
```

**Features:**
- AI-powered enhancement
- Increases resolution
- Improves clarity and sharpness
- Shows before/after dimensions
- Returns enhanced image with stats

---

### 2. Remini - AI Enhancement
**Usage:** `.remini` (reply to image)

**Aliases:** `rem`, `ai-enhance`

**Description:** Enhance image quality using AI Remini technology.

**Example:**
```
[Reply to image]
.remini
```

**Features:**
- Advanced AI enhancement
- Face restoration
- Detail recovery
- Noise reduction
- High-quality upscaling

---

### 3. Upscale - Increase Resolution
**Usage:** `.upscale` (reply to image)

**Aliases:** `ups`, `scale`

**Description:** Upscale image resolution with AI.

**Example:**
```
[Reply to image]
.upscale
```

**Features:**
- Smart upscaling
- Maintains quality
- Shows upscale ratio
- Before/after comparison
- Preserves details

---

## How It Works

1. **Reply to image** in WhatsApp
2. **Type command** (`.hd`, `.remini`, or `.upscale`)
3. **Bot downloads** the image
4. **Uploads to CDN** (catbox.moe)
5. **Processes with API** (Alyachan)
6. **Returns enhanced** image

---

## Technical Details

### API Endpoint
```
GET https://api.alyachan.dev/api/tools/remini
```

### Parameters
- `image_url` - URL of the image to enhance

### Authentication
```
Authorization: Bearer sk_prod_37caea32c2b62e2c2fd8cde980d74e00
```

### Response Format
```json
{
  "status": true,
  "data": {
    "url": "https://v3b.fal.media/files/...",
    "content_type": "image/png",
    "file_name": "enhanced.png",
    "file_size": 2048000,
    "width": 1472,
    "height": 1968
  }
}
```

---

## Tips

### Best Results
- Use clear source images
- JPG, PNG, WEBP formats supported
- Recommended size: < 10MB
- Higher source quality = better results

### Common Issues
1. **"Error enhancing image"**
   - Check image format
   - Try smaller file size
   - Ensure image is not corrupted

2. **"Timeout"**
   - Large images may take longer
   - Wait for processing to complete
   - Try again if it fails

3. **"Upload failed"**
   - Check internet connection
   - Image may be too large
   - Try different image format

---

## Limitations

- Max file size: ~10MB (recommended)
- Processing time: 5-30 seconds
- Supported formats: JPG, PNG, WEBP
- Requires active internet connection
- API rate limits may apply

---

## Example Output

```
✅ HD Enhancement Complete

Original: 800x600
Enhanced: 1600x1200

Size: 2.45 MB
Format: image/png

_Powered by Alyachan API_
```

---

## Related Commands

- `.pin <query>` - Search Pinterest images
- `.google <query>` - Search Google
- All button commands work!
