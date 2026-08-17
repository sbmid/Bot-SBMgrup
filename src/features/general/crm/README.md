# CRM Command

Customer Relationship Management - hanya untuk JID yang diizinkan.

## Usage

```
crm
```

## Access Control

Command ini menggunakan **allowedJids** filter dari `config/config.json`:

```json
{
  "allowedJids": [
    "6283809720392@s.whatsapp.net",
    "94300352282641@s.whatsapp.net"
  ]
}
```

## Features

- ✅ JID whitelist filter
- ✅ Silent reject (unauthorized user tidak dapat response)
- ✅ Works di private chat & group
- ✅ Auto-detect sender di group

## Security

- Hanya nomor di `allowedJids` yang bisa akses
- Tidak ada error message untuk unauthorized user
- Log attempt di console

## Example

**Authorized user:**
```
> crm
🏢 CRM - Customer Relationship Management

👤 Your ID: 6283809720392
✅ Access: Granted
...
```

**Unauthorized user:**
```
> crm
(no response - silent reject)
```
