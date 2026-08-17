# Searching Category

Search commands with Google and Pinterest integration.

## Commands

### 1. Google Search
**Usage:** `.google <query>`

**Aliases:** `g`, `search`

**Description:** Search on Google and get top 10 results.

**Example:**
```
.google one piece
.g roronoa zoro
.search artificial intelligence
```

**Features:**
- Top 10 search results
- Title, snippet, and URL
- Fast text-based results
- No carousel (simple text)

**Output Format:**
```
🔍 Google Search Results
Query: one piece
Found: 10 results

1. One Piece - Wikipedia
The official wiki for One Piece manga and anime series...
🔗 https://en.wikipedia.org/wiki/One_Piece

2. One Piece Official Website
Watch One Piece episodes online...
🔗 https://www.onepiece.com
...
```

---

### 2. Pinterest Search
**Usage:** `.pin <query>`

**Aliases:** `pinterest`, `pint`

**Description:** Search images on Pinterest with **carousel display** (5 cards).

**Example:**
```
.pin roronoa zoro
.pinterest naruto
.pint aesthetic wallpaper
```

**Features:**
- ✅ **Carousel with 5 image cards**
- ✅ **Swipeable** (geser kiri/kanan)
- ✅ **2 buttons per card:**
  - `View on Pinterest` - Open original pin
  - `Copy Image URL` - Copy image link
- High-quality images
- Title and description

**Carousel Display:**
```
📌 Pinterest Search Results

Query: roronoa zoro
Found: 5 images

Swipe to see more →

[Card 1 - Image with buttons]
[Card 2 - Image with buttons]
[Card 3 - Image with buttons]
[Card 4 - Image with buttons]
[Card 5 - Image with buttons]
```

**Each Card Contains:**
- 🖼️ High-res image
- 📝 Title
- 📄 Description
- 🔘 View on Pinterest button
- 🔘 Copy Image URL button

---

## How It Works

### Google Search
1. User types: `.google <query>`
2. Bot calls Alyachan API
3. Returns top 10 text results
4. Shows title, snippet, URL

### Pinterest Search
1. User types: `.pin <query>`
2. Bot calls Alyachan API
3. Gets first 5 results
4. Uploads images to WA CDN
5. Creates carousel with 5 cards
6. Sends with native buttons
7. User can swipe and interact

---

## Technical Details

### Google API
**Endpoint:**
```
GET https://api.alyachan.dev/api/searching/google?q=<query>
```

**Response:**
```json
{
  "status": true,
  "data": [
    {
      "title": "Result Title",
      "url": "https://example.com",
      "snippet": "Result description..."
    }
  ]
}
```

### Pinterest API
**Endpoint:**
```
GET https://api.alyachan.dev/api/searching/pinterest?q=<query>
```

**Response:**
```json
{
  "status": true,
  "data": [
    {
      "title": "Pin Title",
      "description": "Pin description",
      "id": "1900024839427758",
      "types": "pin",
      "created_at": "Thu, 02 Oct 2025 01:46:18 +0000",
      "url_pins": "https://id.pinterest.com/pin/...",
      "url": "https://i.pinimg.com/originals/..."
    }
  ]
}
```

### Authentication
```
Authorization: Bearer sk_prod_37caea32c2b62e2c2fd8cde980d74e00
```

---

## Carousel Implementation

Pinterest uses **Raw Protobuf** for carousel:

```javascript
const { proto, generateWAMessageFromContent, generateWAMessageContent } = require('@whiskeysockets/baileys');

// Upload image to WA CDN
const imageMessage = (
  await generateWAMessageContent(
    { image: { url: item.url } },
    { upload: sock.waUploadToServer }
  )
).imageMessage;

// Create card
const card = {
  body: proto.Message.InteractiveMessage.Body.fromObject({
    text: 'Description'
  }),
  header: proto.Message.InteractiveMessage.Header.fromObject({
    title: 'Title',
    hasMediaAttachment: true,
    imageMessage
  }),
  nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.fromObject({
    buttons: [
      {
        name: 'cta_url',
        buttonParamsJson: JSON.stringify({
          display_text: 'View on Pinterest',
          url: item.url_pins
        })
      },
      {
        name: 'cta_copy',
        buttonParamsJson: JSON.stringify({
          display_text: 'Copy Image URL',
          copy_code: item.url
        })
      }
    ]
  })
};

// Send carousel
const msg = generateWAMessageFromContent(chatId, {
  viewOnceMessage: {
    message: {
      messageContextInfo: { /* ... */ },
      interactiveMessage: proto.Message.InteractiveMessage.fromObject({
        carouselMessage: proto.Message.InteractiveMessage.CarouselMessage.fromObject({
          cards
        })
      })
    }
  }
}, {});

await sock.relayMessage(chatId, msg.message, { messageId: msg.key.id });
```

---

## Button Types

### 1. cta_url (URL Button)
Opens link in browser:
```javascript
{
  name: 'cta_url',
  buttonParamsJson: JSON.stringify({
    display_text: 'View on Pinterest',
    url: 'https://pinterest.com/pin/...'
  })
}
```

### 2. cta_copy (Copy Button)
Copies text to clipboard:
```javascript
{
  name: 'cta_copy',
  buttonParamsJson: JSON.stringify({
    display_text: 'Copy Image URL',
    copy_code: 'https://i.pinimg.com/...'
  })
}
```

---

## Tips

### Google Search
- Use specific keywords
- English keywords work best
- Results are text-only (fast)
- Max 10 results displayed

### Pinterest Search
- Use English keywords for best results
- 5 images max (carousel limit)
- High-quality images only
- Interactive buttons work on all devices

### Common Issues

1. **"No results found"**
   - Try different keywords
   - Use English keywords
   - Check spelling

2. **"Failed to create carousel"**
   - Check internet connection
   - Images may be unavailable
   - Try different search query

3. **"API error"**
   - Wait a few seconds
   - Check API key validity
   - Try again later

---

## Limitations

- **Google:** Text results only (no images)
- **Pinterest:** Max 5 cards per carousel
- **Both:** Require active internet
- **Both:** API rate limits may apply
- **Pinterest:** Carousel requires baileys raw protobuf

---

## Related Commands

- `.hd` - Enhance image quality
- `.remini` - AI image enhancement
- `.upscale` - Upscale resolution
- All button commands work!

---

## Why Carousel Works?

Pinterest carousel uses **raw protobuf** which:
- ✅ Bypasses WhatsApp client verification
- ✅ Works on **all accounts** (regular + business)
- ✅ Sends with `relayMessage` (force send)
- ✅ Wraps in `viewOnceMessage` wrapper
- ✅ Native buttons work perfectly

Unlike Rich Message API (Type 2-6) which only works for AI Meta accounts, carousel works for everyone!
