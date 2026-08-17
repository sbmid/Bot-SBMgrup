# Message Types Documentation
**Package:** @teamolduser/baileys v7.4.5

## Table of Contents
1. [Text Messages](#text-messages)
2. [Media Messages](#media-messages)
3. [Rich Messages](#rich-messages)
4. [Interactive Messages](#interactive-messages)
5. [Special Messages](#special-messages)
6. [Business Messages](#business-messages)

---

## Text Messages

### 1. Simple Text

```javascript
await sock.sendMessage(jid, { 
  text: 'Hello World!' 
})
```

### 2. Text with Mention

```javascript
await sock.sendMessage(jid, {
  text: 'Hello @12345678901',
  mentions: ['12345678901@s.whatsapp.net']
})
```

### 3. Text with Link Preview

```javascript
await sock.sendMessage(jid, {
  text: 'Check this out: https://github.com'
})
// Auto-generates link preview (requires link-preview-js)
```

### 4. Quoted/Reply Message

```javascript
await sock.sendMessage(jid, { 
  text: 'This is a reply' 
}, { 
  quoted: originalMessage 
})
```

---

## Media Messages

### 1. Image

```javascript
// From URL
await sock.sendMessage(jid, {
  image: { url: 'https://example.com/image.jpg' },
  caption: 'Image caption'
})

// From Buffer
await sock.sendMessage(jid, {
  image: fs.readFileSync('./image.jpg'),
  caption: 'Image caption'
})

// From Stream
await sock.sendMessage(jid, {
  image: { stream: fs.createReadStream('./image.jpg') },
  caption: 'Image caption'
})
```

**Supported formats:** JPG, PNG, WebP
**Max size:** 16MB (WhatsApp limit)

---

### 2. Video

```javascript
await sock.sendMessage(jid, {
  video: { url: './video.mp4' },
  caption: 'Video caption',
  ptv: false  // true = video note (circular)
})
```

**Options:**
- `ptv: true` - Send as video note (PTV - rounded video)
- `ptv: false` - Send as regular video (default)

**Supported formats:** MP4, MKV, AVI
**Max size:** 64MB (WhatsApp limit)

---

### 3. GIF (Animated Video)

```javascript
await sock.sendMessage(jid, {
  video: fs.readFileSync('./animation.mp4'),
  caption: 'Animated!',
  gifPlayback: true  // Mark as GIF
})
```

**Note:** WhatsApp doesn't support `.gif` files directly. Convert to `.mp4` with GIF flag.

---

### 4. Audio

```javascript
await sock.sendMessage(jid, {
  audio: { url: './audio.mp3' },
  mimetype: 'audio/mp4'  // or 'audio/mpeg'
})
```

**For Voice Note (PTT):**
```javascript
await sock.sendMessage(jid, {
  audio: { url: './voice.ogg' },
  mimetype: 'audio/ogg; codecs=opus',
  ptt: true  // Push-to-talk (voice note)
})
```

**Audio Requirements for Voice Notes:**
- Codec: `libopus` (OGG file)
- Channels: `1` (mono)
- Use `ffmpeg` with flags: `-avoid_negative_ts make_zero -ac 1`

**Example FFmpeg conversion:**
```bash
ffmpeg -i input.mp4 -avoid_negative_ts make_zero -ac 1 output.ogg
```

---

### 5. Document

```javascript
await sock.sendMessage(jid, {
  document: { url: './file.pdf' },
  mimetype: 'application/pdf',
  fileName: 'Document.pdf'
})
```

**Common MIME types:**
- PDF: `application/pdf`
- DOCX: `application/vnd.openxmlformats-officedocument.wordprocessingml.document`
- XLSX: `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
- ZIP: `application/zip`
- TXT: `text/plain`

---

### 6. Sticker

```javascript
await sock.sendMessage(jid, {
  sticker: fs.readFileSync('./sticker.webp'),
  mimetype: 'image/webp',
  packname: 'My Sticker Pack',  // optional
  author: 'Bot Name'             // optional
})
```

**Sticker Requirements:**
- Format: WebP
- Size: 512x512px (auto-resized by WhatsApp)
- Max file size: 100KB (recommended)
- Animated stickers: WebP with animation

---

### 7. ViewOnce Media

**Image/Video that can only be viewed once**

```javascript
await sock.sendMessage(jid, {
  image: { url: './image.jpg' },
  viewOnce: true,
  caption: 'This will disappear after viewing'
})
```

**Works with:**
- Images
- Videos
- Audio (experimental)

---

## Rich Messages

### 1. Markdown Text

```javascript
await sock.sendMarkdown(jid, `
# Heading 1
## Heading 2

**Bold text**
_Italic text_
~Strikethrough~
==Highlighted==

> Blockquote
`)
```

**Supported formatting:**
- `# H1`, `## H2`, `### H3` - Headers
- `**bold**` - Bold
- `_italic_` - Italic
- `~strike~` - Strikethrough
- `==highlight==` - Highlight
- `> quote` - Blockquote

---

### 2. Table

```javascript
await sock.sendTable(
  jid,
  'Price List',           // title
  ['Item', 'Qty', 'Price'], // headers
  [
    ['Apple', '3', '$1.50'],
    ['Banana', '6', '$0.90']
  ]                        // rows
)
```

**Features:**
- Auto-formatted borders
- Column alignment
- Multiple rows support
- Optional headers

---

### 3. Code Block

```javascript
await sock.sendCodeBlock(
  jid,
  'console.log("Hello World")',
  null,  // quoted message (optional)
  {
    title: 'JavaScript Example',
    language: 'javascript'
  }
)
```

**Supported languages:**
- `javascript`
- `typescript`
- `python`
- `java`
- `bash`
- `json`
- Many more...

**Features:**
- Syntax highlighting
- Line numbers
- Copy button
- Language indicator

---

### 4. List

```javascript
await sock.sendList(
  jid,
  'Todo List',
  [
    'Buy groceries',
    'Walk the dog',
    'Finish homework'
  ]
)
```

**Output:**
```
Todo List
1. Buy groceries
2. Walk the dog
3. Finish homework
```

---

### 5. LaTeX Formula

**Inline text format:**
```javascript
await sock.sendLatex(jid, 'E=mc^2')
```

**As PNG image (rendered):**
```javascript
await sock.sendLatexImage(jid, null, 'E=mc^2')
```

**Inline image:**
```javascript
await sock.sendLatexInlineImage(jid, null, '\\frac{a}{b} = c')
```

**LaTeX Syntax Examples:**
- `E=mc^2` - Simple formula
- `\\frac{a}{b}` - Fraction
- `\\sqrt{x}` - Square root
- `x^{2} + y^{2} = r^{2}` - Equation
- `\\sum_{i=1}^{n} i` - Summation

---

### 6. Combined Rich Message

```javascript
await sock.sendMessage(jid, {
  richResponse: {
    text: 'Analysis Report',
    code: `function analyze(data) {
  return data.filter(x => x > 0)
}`,
    language: 'javascript',
    table: {
      headers: ['Metric', 'Value'],
      rows: [['Users', '1,247'], ['Messages', '8,934']]
    },
    latex: ['E=mc^2', 'F=ma'],
    headerText: 'Statistical Analysis',
    footerText: 'Generated by Bot',
    disclaimerText: 'Data as of today'
  }
})
```

---

## Interactive Messages

### 1. Buttons Message

See [BUTTONS.md](./BUTTONS.md) for detailed button documentation.

**Quick Example:**
```javascript
const { generateCombinedButtons } = require('@teamolduser/baileys')

const msg = generateCombinedButtons(
  'Choose an option:',
  [
    { type: 'reply', displayText: 'Option 1', id: 'opt1' },
    { type: 'reply', displayText: 'Option 2', id: 'opt2' }
  ]
)

await sock.sendMessage(jid, msg)
```

---

### 2. List Message (Dropdown)

```javascript
await sock.sendMessage(jid, {
  text: 'Choose a category',
  footer: 'Select from list below',
  buttonText: 'View Categories',
  sections: [
    {
      title: 'Electronics',
      rows: [
        { title: 'Phones', description: 'Mobile phones', rowId: 'cat_phones' },
        { title: 'Laptops', description: 'Computers', rowId: 'cat_laptops' }
      ]
    }
  ]
})
```

---

### 3. Poll Message

```javascript
await sock.sendMessage(jid, {
  poll: {
    name: 'Favorite Color?',
    values: ['Red', 'Blue', 'Green', 'Yellow'],
    selectableCount: 1  // max selections allowed
  }
})
```

**Options:**
- `selectableCount: 1` - Single choice
- `selectableCount: 0` - Multiple choice (unlimited)
- `selectableCount: 3` - Max 3 choices

---

### 4. Product Message

```javascript
await sock.sendMessage(jid, {
  productMessage: {
    product: {
      productImage: { url: 'https://example.com/product.jpg' },
      productId: 'PROD123',
      title: 'Product Name',
      description: 'Product description here',
      currencyCode: 'USD',
      priceAmount1000: 50000,  // $50.00 (in thousandths)
      retailerId: 'retailer_id',
      url: 'https://shop.example.com/product'
    },
    businessOwnerJid: 'business@s.whatsapp.net'
  }
})
```

---

### 5. Carousel/Cards

```javascript
await sock.sendMessage(jid, {
  text: 'Check out these products!',
  footer: 'Powered by Bot',
  cards: [
    {
      image: { url: 'https://example.com/product1.jpg' },
      caption: 'Product 1',
      nativeFlow: [
        { text: 'Buy Now', url: 'https://shop.com/1', useWebview: true }
      ]
    },
    {
      image: { url: 'https://example.com/product2.jpg' },
      caption: 'Product 2 - On Sale!',
      offerText: '20% off',
      offerCode: 'SALE20',
      nativeFlow: [
        { text: 'Order', id: 'order-2' }
      ]
    }
  ]
})
```

**Card Options:**
- `image` - Card image (required)
- `caption` - Card text (alias: `body`)
- `offerText` - Promo banner text
- `offerCode` - Coupon code
- `nativeFlow` - Buttons (URL or quick reply)
- `optionText` - Bottom sheet trigger text
- `optionTitle` - Bottom sheet title

---

## Special Messages

### 1. Contact Card (vCard)

```javascript
const { generateVCard, createContactCard } = require('@teamolduser/baileys')

// Method 1: Using helper
await sock.sendMessage(jid, createContactCard({
  fullName: 'John Doe',
  phones: [{ number: '+11234567890', type: 'CELL' }],
  emails: [{ address: 'john@example.com' }]
}))

// Method 2: Manual vCard
const vcard = 
  'BEGIN:VCARD\n' +
  'VERSION:3.0\n' +
  'FN:John Doe\n' +
  'TEL;type=CELL;waid=11234567890:+1 123 456 7890\n' +
  'END:VCARD'

await sock.sendMessage(jid, {
  contacts: {
    displayName: 'John',
    contacts: [{ vcard }]
  }
})
```

---

### 2. Location

```javascript
await sock.sendMessage(jid, {
  location: {
    degreesLatitude: -6.200000,
    degreesLongitude: 106.816666,
    name: 'Jakarta',           // optional
    address: 'Indonesia'       // optional
  }
})
```

---

### 3. Live Location

```javascript
await sock.sendMessage(jid, {
  liveLocation: {
    degreesLatitude: -6.200000,
    degreesLongitude: 106.816666,
    accuracyInMeters: 10,
    speedInMps: 0,
    degreesClockwiseFromMagneticNorth: 0,
    caption: 'My current location',
    sequenceNumber: 1,
    timeOffset: 0
  }
})
```

---

### 4. Reaction

```javascript
await sock.sendMessage(jid, {
  react: {
    text: '❤️',  // emoji
    key: messageKey
  }
})

// Remove reaction
await sock.sendMessage(jid, {
  react: {
    text: '',  // empty string
    key: messageKey
  }
})
```

---

### 5. Pinned Message

```javascript
await sock.sendMessage(jid, {
  pin: {
    type: 1,      // 1 = pin, 0 = unpin
    time: 86400,  // duration in seconds (86400 = 24h)
    key: messageKey
  }
})
```

**Duration options:**
- `86400` - 24 hours
- `604800` - 7 days
- `2592000` - 30 days

---

### 6. Forward Message

```javascript
const { copyNForward } = require('@teamolduser/baileys')

await copyNForward(sock, targetJid, originalMessage)
```

**Or manual:**
```javascript
await sock.sendMessage(targetJid, {
  forward: originalMessage
})
```

---

### 7. Delete Message

```javascript
await sock.sendMessage(jid, {
  delete: messageKey
})
```

**Delete for self only:**
```javascript
await sock.chatModify({
  clear: {
    messages: [{
      id: messageKey.id,
      fromMe: true,
      timestamp: messageTimestamp
    }]
  }
}, jid)
```

---

### 8. Edit Message

```javascript
await sock.sendMessage(jid, {
  text: 'Updated text here',
  edit: originalMessageKey
})
```

**Requirements:**
- Can only edit text messages
- Max 15 minutes after sending
- Limited edits per message

---

## Business Messages

### 1. Sticker Pack

```javascript
await sock.sendMessage(jid, {
  stickerPack: {
    name: 'My Sticker Pack',
    publisher: 'Bot Name',
    stickers: [
      { data: fs.readFileSync('./sticker1.png') },
      { data: 'https://example.com/sticker2.webp', emojis: ['😀'] }
    ],
    cover: fs.readFileSync('./cover.png')
  }
})
```

**Limits:**
- Max 60 stickers per pack
- Max 1MB per sticker
- Processed in batches of 15 concurrently

---

### 2. Album (Multiple Media)

```javascript
await sock.sendMessage(jid, {
  album: [
    { image: { url: './photo1.jpg' }, caption: 'Photo 1' },
    { image: { url: './photo2.jpg' }, caption: 'Photo 2' },
    { video: { url: './video.mp4' }, caption: 'Video' }
  ]
}, {
  delayMs: 800  // delay between each media
})
```

**Features:**
- Native WhatsApp album (carousel)
- Mix images and videos
- Individual captions
- Grouped in single message bubble

---

### 3. Template Message

```javascript
const { createTemplateManager, PRESET_TEMPLATES } = require('@teamolduser/baileys')

const templates = createTemplateManager(true)  // load presets

const text = templates.render('invoice', {
  invoiceNumber: 'INV-001',
  customerName: 'John Doe',
  invoiceDate: '2026-01-15',
  items: '1x Product - $10',
  total: '$10'
})

await sock.sendMessage(jid, { text })
```

**Built-in templates:**
- `ORDER_CONFIRMATION`
- `WELCOME`
- `REMINDER`
- `SUPPORT_TICKET`
- `BIRTHDAY`
- `INVOICE`

---

## Message Options

All messages support these options in the second parameter:

```javascript
await sock.sendMessage(jid, content, {
  quoted: message,              // Reply to message
  ephemeralExpiration: 86400,   // Disappearing message (seconds)
  backgroundColor: '#FF0000',   // Status background color
  font: 1,                      // Status font (1-5)
  statusJidList: [jid1, jid2], // Status recipients
  broadcast: true,              // Broadcast mode
  messageId: 'custom-id',       // Custom message ID
  additionalAttributes: {}      // Extra metadata
})
```

---

## Receiving Messages

```javascript
sock.ev.on('messages.upsert', async ({ messages, type }) => {
  for (const m of messages) {
    if (!m.message) continue  // ignore empty messages
    
    const messageType = Object.keys(m.message)[0]
    const content = m.message[messageType]
    
    console.log('Message type:', messageType)
    console.log('Content:', content)
    
    // Handle different types
    switch (messageType) {
      case 'conversation':
      case 'extendedTextMessage':
        const text = content.text || content
        console.log('Text:', text)
        break
        
      case 'imageMessage':
        console.log('Image caption:', content.caption)
        // Download: await downloadMediaMessage(m, ...)
        break
        
      case 'videoMessage':
        console.log('Video caption:', content.caption)
        break
        
      case 'audioMessage':
        console.log('Audio duration:', content.seconds)
        break
        
      case 'documentMessage':
        console.log('Document:', content.fileName)
        break
        
      case 'stickerMessage':
        console.log('Sticker from pack:', content.packname)
        break
        
      case 'interactiveResponseMessage':
        // Button response
        const response = JSON.parse(content.nativeFlowResponseMessage?.paramsJson || '{}')
        console.log('Button clicked:', response.id)
        break
        
      case 'listResponseMessage':
        // List response
        const selected = content.singleSelectReply?.selectedRowId
        console.log('List item:', selected)
        break
    }
  }
})
```

---

## Download Media

```javascript
const { downloadMediaMessage } = require('@teamolduser/baileys')

sock.ev.on('messages.upsert', async ({ messages }) => {
  const m = messages[0]
  
  if (m.message?.imageMessage || m.message?.videoMessage) {
    // Download to buffer
    const buffer = await downloadMediaMessage(m, 'buffer', {}, {
      logger,
      reuploadRequest: sock.updateMediaMessage
    })
    
    fs.writeFileSync('./downloaded.jpg', buffer)
    
    // Or download as stream
    const stream = await downloadMediaMessage(m, 'stream', {}, {
      logger,
      reuploadRequest: sock.updateMediaMessage
    })
    
    stream.pipe(fs.createWriteStream('./downloaded.jpg'))
  }
})
```

---

## Notes

### Compatibility Matrix

| Message Type | Android | iOS | Web |
|--------------|---------|-----|-----|
| Text | ✅ | ✅ | ✅ |
| Media | ✅ | ✅ | ✅ |
| Buttons | ✅ | ✅ | ⚠️ Limited |
| Lists | ✅ | ✅ | ⚠️ Limited |
| Rich (Table/Code) | ✅ | ✅ | ❌ Plain text |
| Carousel | ✅ | ✅ | ❌ |
| Poll | ✅ | ✅ | ✅ |
| Sticker Pack | ✅ | ✅ | ❌ |

### Best Practices

✅ **DO:**
- Validate media before sending
- Handle download errors gracefully
- Use appropriate MIME types
- Compress large media files
- Test on multiple devices

❌ **DON'T:**
- Send very large files (>64MB)
- Spam users with messages
- Forget to handle message responses
- Use invalid JIDs
- Send unsupported formats

---

For more examples, see:
- `src/features/owner/testbutton/index.js` - Button & message tests
- `src/features/general/crm/index.js` - Business messages
- `src/features/sticker/` - Sticker handling
- `src/features/downloader/` - Media downloads

Documentation: https://baileys.wiki
