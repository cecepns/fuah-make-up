# Fuah Makeup - Aplikasi Management Rental Gaun

Aplikasi web & PWA untuk manajemen rental gaun dengan alur kasir visual:
**Pilih Tanggal (DatePicker) → Tampil Foto Gaun → Gaun Terbooking otomatis abu-abu & disabled, Gaun Ready tampil terang & bisa langsung di-booking.**

## Struktur Project

```text
fuah-make-up/
├── .gitignore
├── backend/
│   ├── server.js
│   ├── package.json
│   ├── .env
│   ├── .env.example
│   ├── sql/
│   │   └── database.sql
│   └── uploads-fuah-makeup/
└── frontend/
    ├── public/
    │   ├── logo.png
    │   ├── pwa-192x192.png
    │   └── pwa-512x512.png
    └── src/
        ├── utils/
        │   ├── endpoints.js
        │   ├── api.js
        │   ├── request.js
        │   └── format.js
        ├── hooks/
        │   └── useDebounce.js
        ├── components/
        └── pages/
```

## Cara Menjalankan (Local Development)

### 1. Database MySQL
Import file `backend/sql/database.sql` ke MySQL Anda:
```bash
mysql -u root -p < backend/sql/database.sql
```

### 2. Backend (Express JS)
```bash
cd backend
cp .env.example .env   # sesuaikan DB_USER, DB_PASSWORD, DB_NAME
npm install
npm run dev
```
Server berjalan di `http://localhost:5000`.

### 3. Frontend (React + Vite + PWA)
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Aplikasi berjalan di `http://localhost:5173`.

## Akun Default
- **Email**: `admin@fuahmakeup.com`
- **Password**: `admin123`
# fuah-make-up
