# Reload Command

Reload semua commands tanpa perlu restart bot.

## Usage

```
reload
```

## Fitur

- ✅ Clear require.cache untuk semua modules di `features/` dan `core/`
- ✅ Reload semua commands secara otomatis
- ✅ Tanpa perlu restart bot
- ✅ Owner only

## Kapan Dipakai

- Setelah edit command yang sudah ada
- Setelah tambah command baru
- Setelah edit menu atau message handler
- Setelah edit apapun di folder `features/` atau `core/`

## Example

```
> reload
🔄 Memulai reload commands...

✅ Reload Berhasil

📦 Modules cleared: 15
🔧 Commands loaded: 8

Semua perubahan code sudah diterapkan tanpa restart!
```

## Notes

- Command ini **tidak reload** `connection.js` atau `index.js` (butuh restart)
- Command ini hanya reload logic commands dan handlers
- Perubahan di `config/` atau `utils/` juga akan ter-reload
