# 🏠 DompetKu — Aplikasi Keuangan Rumah Tangga

Aplikasi pencatatan keuangan rumah tangga berbasis web dengan fitur budgeting otomatis, kantong kategori, dan dashboard yang mobile-friendly.

## ✨ Fitur

- 📊 **Dashboard** — Ringkasan saldo, pengeluaran, pemasukan bulan ini + grafik pie
- 💸 **Transaksi** — Catat pemasukan & pengeluaran, filter by kategori/tipe
- 🎯 **Budget** — Budget per kategori, otomatis berkurang saat ada pengeluaran
- 🗂 **Kantong** — Kelola kategori dengan ikon & warna custom
- 📱 **Mobile-first** — Optimized untuk layar HP
- ⚡ **Realtime** — Data tersimpan langsung ke Supabase

---

## 🚀 Setup (5 menit)

### 1. Buat Project Supabase
1. Daftar/login ke [supabase.com](https://supabase.com)
2. Klik **New Project**
3. Isi nama project & password database
4. Tunggu sampai project siap (~1 menit)

### 2. Setup Database
1. Di Supabase dashboard, klik **SQL Editor**
2. Copy seluruh isi file `supabase_schema.sql`
3. Paste ke SQL Editor dan klik **Run**
4. ✅ Tabel, trigger, dan data awal sudah terbuat!

### 3. Ambil Kredensial Supabase
1. Di Supabase dashboard → **Settings** → **API**
2. Copy **Project URL** dan **anon public key**

### 4. Setup Project Lokal
```bash
# Clone / download project
cd rumah-tangga-finance

# Install dependencies
npm install

# Buat file .env
cp .env.example .env

# Edit .env — isi dengan kredensial Supabase kamu:
# VITE_SUPABASE_URL=https://xxxxxxxx.supabase.co
# VITE_SUPABASE_ANON_KEY=eyJhbGci...

# Jalankan development server
npm run dev
```

Buka http://localhost:5173 di browser atau HP (pastikan satu jaringan WiFi)

---

## 🌐 Deploy ke Vercel (Gratis)

### Option A: Via Vercel CLI
```bash
npm install -g vercel
vercel

# Ikuti petunjuk, lalu set environment variables:
vercel env add VITE_SUPABASE_URL
vercel env add VITE_SUPABASE_ANON_KEY
vercel --prod
```

### Option B: Via GitHub + Vercel Dashboard
1. Push project ke GitHub repository
2. Login ke [vercel.com](https://vercel.com)
3. Klik **New Project** → Import dari GitHub
4. Di **Environment Variables**, tambahkan:
   - `VITE_SUPABASE_URL` = URL project Supabase kamu
   - `VITE_SUPABASE_ANON_KEY` = Anon key Supabase kamu
5. Klik **Deploy** 🎉

---

## 📁 Struktur Project

```
finance-app/
├── src/
│   ├── components/
│   │   ├── BottomNav.jsx      # Navigasi bawah
│   │   ├── TransactionModal.jsx # Form tambah transaksi
│   │   └── SetupBanner.jsx    # Banner setup Supabase
│   ├── pages/
│   │   ├── Dashboard.jsx      # Halaman utama
│   │   ├── Transactions.jsx   # Daftar transaksi
│   │   ├── Budget.jsx         # Halaman budget
│   │   └── Categories.jsx     # Kelola kantong
│   ├── lib/
│   │   ├── supabase.js        # Supabase client
│   │   └── format.js          # Helper format Rupiah, tanggal
│   ├── App.jsx                # Root component
│   └── index.css              # Global styles
├── supabase_schema.sql        # Schema database
├── .env.example               # Template environment variables
└── vercel.json                # Konfigurasi Vercel
```

## 🛠 Tech Stack

- **Frontend**: React 18 + Vite
- **Database**: Supabase (PostgreSQL)
- **Charts**: Recharts
- **Hosting**: Vercel / GitHub Pages
- **Fonts**: Plus Jakarta Sans + Sora (Google Fonts)
# dompetku-v2
