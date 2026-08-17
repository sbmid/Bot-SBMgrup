# Button Types Documentation
**Package:** @teamolduser/baileys v7.4.5

## Table of Contents
1. [Interactive Buttons](#interactive-buttons)
2. [Combined Buttons Helper](#combined-buttons-helper)
3. [Button Types](#button-types)
4. [Payment Buttons](#payment-buttons)
5. [Catalog Buttons](#catalog-buttons)
6. [Native Flow Buttons](#native-flow-buttons)

---

## Interactive Buttons

### Basic Usage

```javascript
await sock.sendMessage(jid, {
  interactiveButtons: [
    { 
      name: 'quick_reply', 
      buttonParamsJson: JSON.stringify({ 
        display_text: 'Yes', 
        id: 'yes' 
      }) 
    },
    { 
      name: 'quick_reply', 
      buttonParamsJson: JSON.stringify({ 
        display_text: 'No', 
        id: 'no' 
      }) 
    }
  ]
})
```

---

## Combined Buttons Helper

`generateCombinedButtons` adalah helper function untuk membuat berbagai jenis button dengan mudah:

```javascript
const { generateCombinedButtons } = require('@teamolduser/baileys')

const msg = generateCombinedButtons(
  'Choose an option:',  // text
  [
    // buttons array
  ],
  {
    footer: 'Powered by Bot',
    offer: { text: '10% off today!', code: 'SALE10' },
    bottomSheet: { title: 'More options', buttonText: 'View' }
  }
)

await sock.sendMessage(jid, msg)
```

---

## Button Types

### 1. Quick Reply Button

**Simple reply button yang muncul sebagai button di bawah pesan**

```javascript
{
  type: 'reply',
  displayText: 'Track Order',
  id: 'track',
  icon: 'default'  // optional
}
```

**Alternative (native format):**
```javascript
{
  name: 'quick_reply',
  buttonParamsJson: JSON.stringify({
    display_text: 'Yes',
    id: 'yes'
  })
}
```

**Icons Available:**
- `'default'` - No icon
- `'cart'` - Shopping cart
- Custom (experimental)

---

### 2. URL Button (CTA URL)

**Button yang membuka link eksternal**

```javascript
{
  type: 'url',
  displayText: 'Visit Site',
  url: 'https://example.com',
  useWebview: true  // open in WhatsApp WebView
}
```

**Alternative (native format):**
```javascript
{
  name: 'cta_url',
  buttonParamsJson: JSON.stringify({
    display_text: 'Open GitHub',
    url: 'https://github.com',
    merchant_url: 'https://github.com'
  })
}
```

**Options:**
- `useWebview: true` - Buka di in-app browser WhatsApp
- `useWebview: false` - Buka di external browser

---

### 3. Copy Button (CTA Copy)

**Button untuk copy text ke clipboard**

```javascript
{
  type: 'copy',
  displayText: 'Copy Code',
  copyCode: 'SALE10'
}
```

**Alternative (native format):**
```javascript
{
  name: 'cta_copy',
  buttonParamsJson: JSON.stringify({
    display_text: 'Copy Promo',
    copy_code: 'SAVE50'
  })
}
```

---

### 4. Call Button (CTA Call)

**Button untuk telpon langsung**

```javascript
{
  type: 'call',
  displayText: 'Call Us',
  phoneNumber: '+11234567890'
}
```

**Alternative (native format):**
```javascript
{
  name: 'cta_call',
  buttonParamsJson: JSON.stringify({
    display_text: 'Call Us',
    phone_number: '+6281234567890'
  })
}
```

**Format Phone Number:**
- Harus include country code
- Format: `+[country][number]`
- Example: `+6281234567890` (Indonesia)

---

### 5. List/Dropdown (Single Select)

**Dropdown menu dengan sections dan rows**

```javascript
{
  type: 'sections',
  displayText: 'Pick a category',
  sections: [
    {
      title: 'Fruits',
      rows: [
        { 
          title: 'Apple', 
          id: 'apple',
          description: 'Fresh red apple'  // optional
        },
        { 
          title: 'Banana', 
          id: 'banana' 
        }
      ]
    },
    {
      title: 'Vegetables',
      rows: [
        { title: 'Carrot', id: 'carrot' }
      ]
    }
  ]
}
```

**Alternative (native format):**
```javascript
{
  name: 'single_select',
  buttonParamsJson: JSON.stringify({
    title: 'Choose Size',
    sections: [{
      title: 'Available Sizes',
      highlight_label: 'Popular',  // optional badge
      rows: [
        { 
          header: 'Small',  // optional
          title: 'Small (S)', 
          description: 'For small body', 
          id: 'size_s' 
        }
      ]
    }]
  })
}
```

**Features:**
- Multiple sections
- Optional descriptions per row
- Optional highlight label
- Optional header per row

---

### 6. Location Button

**Request user's location**

```javascript
{
  name: 'send_location',
  buttonParamsJson: JSON.stringify({
    display_text: 'Share Location'
  })
}
```

**Response:** User akan diminta izin share lokasi real-time mereka

---

### 7. Catalog Button

**Show business catalog**

```javascript
{
  name: 'cta_catalog',
  buttonParamsJson: JSON.stringify({
    business_phone_number: '6281234567890'  // business number
  })
}
```

**Requirements:**
- Must be a WhatsApp Business account
- Must have products in catalog

---

### 8. Reminder Button

**Set reminder for message**

```javascript
{
  name: 'cta_reminder',
  buttonParamsJson: JSON.stringify({
    display_text: 'Remind Me',
    id: 'reminder_1'
  })
}
```

**User Action:** WhatsApp akan set reminder notification

---

### 9. Address Message Button

**Request shipping address**

```javascript
{
  name: 'address_message',
  buttonParamsJson: JSON.stringify({
    display_text: 'Add Address',
    id: 'address_1'
  })
}
```

**Response:** Form untuk input address lengkap (nama, jalan, kota, kode pos, etc)

---

### 10. WebView Button

**Open in-app browser dengan custom URL**

```javascript
{
  name: 'webview',
  buttonParamsJson: JSON.stringify({
    display_text: 'Open App',
    url: 'https://app.example.com',
    webview_presentation: 'full'  // 'full' or 'compact'
  })
}
```

**Webview Presentation:**
- `'full'` - Full screen
- `'compact'` - Half screen (bottom sheet)

---

## Payment Buttons

### PIX Payment (Brazil)

**Button pembayaran PIX khusus Brazil**

```javascript
{
  name: 'payment_info',
  buttonParamsJson: JSON.stringify({
    currency: 'BRL',
    total_amount: { value: 1000, offset: 100 },  // R$ 10.00
    reference_id: `PIX${Date.now()}`,
    type: 'physical-goods',
    order: {
      status: 'pending',
      subtotal: { value: 1000, offset: 100 },
      order_type: 'ORDER',
      items: [
        {
          name: 'Product Name',
          amount: { value: 1000, offset: 100 },
          quantity: 1,
          sale_amount: { value: 1000, offset: 100 }
        }
      ]
    },
    payment_settings: [
      {
        type: 'pix_static_code',
        pix_static_code: {
          merchant_name: 'Store Name',
          key: 'pix@email.com',
          key_type: 'EMAIL'  // or 'PHONE', 'CPF', 'CNPJ', 'RANDOM'
        }
      }
    ]
  })
}
```

**Amount Format:**
- `value`: Amount dalam centavos (1000 = R$ 10.00)
- `offset`: Always 100 (2 decimal places)

**PIX Key Types:**
- `'EMAIL'` - Email address
- `'PHONE'` - Phone number
- `'CPF'` - Individual taxpayer ID
- `'CNPJ'` - Company taxpayer ID
- `'RANDOM'` - Random key

---

## Native Flow Buttons

### Full Example with All Options

```javascript
const { generateCombinedButtons } = require('@teamolduser/baileys')

const msg = generateCombinedButtons(
  'Welcome! Choose what you need:',
  [
    // Quick Replies
    { 
      type: 'reply', 
      displayText: 'Help', 
      id: 'help' 
    },
    { 
      type: 'reply', 
      displayText: 'About', 
      id: 'about' 
    },
    
    // URL Button
    { 
      type: 'url', 
      displayText: 'Visit Website', 
      url: 'https://example.com',
      useWebview: true
    },
    
    // Copy Button
    { 
      type: 'copy', 
      displayText: 'Copy Coupon', 
      copyCode: 'DISCOUNT50' 
    },
    
    // Call Button
    { 
      type: 'call', 
      displayText: 'Call Support', 
      phoneNumber: '+6281234567890' 
    },
    
    // List Menu
    {
      type: 'sections',
      displayText: 'Browse Categories',
      sections: [
        {
          title: 'Electronics',
          rows: [
            { title: 'Phones', id: 'cat_phones' },
            { title: 'Laptops', id: 'cat_laptops' }
          ]
        },
        {
          title: 'Fashion',
          rows: [
            { title: 'Clothing', id: 'cat_clothing' },
            { title: 'Shoes', id: 'cat_shoes' }
          ]
        }
      ]
    },
    
    // Native format (catalog)
    {
      name: 'cta_catalog',
      buttonParamsJson: JSON.stringify({
        business_phone_number: '6281234567890'
      })
    }
  ],
  {
    footer: 'Powered by @teamolduser/baileys',
    offer: { 
      text: 'Special Offer: 50% Off!', 
      code: 'DISCOUNT50' 
    },
    bottomSheet: { 
      title: 'More Options', 
      buttonText: 'Show More' 
    }
  }
)

await sock.sendMessage(jid, msg)
```

---

## Button Response Handling

### Detect Button Click

```javascript
sock.ev.on('messages.upsert', async ({ messages }) => {
  for (const m of messages) {
    const msg = m.message
    
    // Quick Reply Response
    if (msg?.interactiveResponseMessage) {
      const response = msg.interactiveResponseMessage
      const paramsJson = response?.nativeFlowResponseMessage?.paramsJson
      
      if (paramsJson) {
        const parsed = JSON.parse(paramsJson)
        const buttonId = parsed.id  // 'help', 'about', etc
        const displayText = parsed.display_text
        
        console.log('Button clicked:', buttonId)
        
        // Handle response
        if (buttonId === 'help') {
          await sock.sendMessage(m.key.remoteJid, { 
            text: 'How can I help you?' 
          })
        }
      }
    }
    
    // List Response
    if (msg?.listResponseMessage) {
      const selectedId = msg.listResponseMessage.singleSelectReply.selectedRowId
      console.log('List item selected:', selectedId)
    }
  }
})
```

---

## Notes & Best Practices

### ✅ DO:
- Use `generateCombinedButtons` for cleaner code
- Provide meaningful IDs for tracking
- Test buttons on different WhatsApp versions
- Add footer for context
- Use offer banners for promotions

### ❌ DON'T:
- Don't exceed 3 quick_reply buttons (WhatsApp limit)
- Don't use special characters in IDs
- Don't mix too many button types in one message
- Don't forget to handle button responses

### Button Limits:
- **Quick Reply:** Max 3 buttons
- **URL/Copy/Call:** Max 2 total (combined)
- **List:** Max 10 sections, 10 rows per section
- **Catalog:** 1 button only

### Compatibility:
- ✅ Android: All button types
- ✅ iOS: All button types
- ⚠️ WhatsApp Web: Limited (some buttons show as text)
- ⚠️ WhatsApp Business API: Full support

---

## Example Commands

See implementation examples in:
- `src/features/owner/testbutton/index.js` - All button tests
- `src/features/general/crm/index.js` - Business messages

For questions or issues, refer to:
- [@teamolduser/baileys NPM](https://www.npmjs.com/package/@teamolduser/baileys)
- [Documentation](https://baileys.wiki)
