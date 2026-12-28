# PRD: FlipPlay Platform

## 1. Gambaran Produk

FlipPlay adalah platform katalog dan koleksi media (anime dan film) yang terdiri dari empat lapisan terpisah dalam satu repositori:

1. **Web App Terintegrasi (`frontend/`)**: Antarmuka web berbasis HTML5 semantik, CSS responsif, dan JavaScript modular (ES Modules) yang terhubung ke REST API Laravel melalui `apiFetch` terpusat, mencakup autentikasi JWT, penyesuaian tampilan & *route guard* berbasis role, Creator Studio (CRUD + upload cover `FormData`), koleksi pengguna, rating pribadi media (skala 1–5), *loading state*, serta penanganan error `401`/`403`/`422`/`409`.
2. **REST API (`api/`)**: Layanan backend REST API berbasis Laravel 12 dan MySQL yang mengelola katalog media, akun pengguna, koleksi pribadi, rating pribadi, autentikasi JWT, otorisasi berbasis role (*Creator Studio*), unggah file cover publik, dan konfigurasi CORS berbasis environment variable.
3. **Dokumentasi & Koleksi Pengujian (`README.md`, `postman/`)**: Dokumentasi instalasi, daftar akun awal, tabel endpoint lengkap, dan Postman Collection v2.1 siap pakai.
4. **Arsip / Lapisan Awal (`src/`, `backend/`)**: Halaman statis awal (*The Vibe Grid*) dan mesin OOP PHP 8 CLI (*in-memory*), dipertahankan utuh tanpa perubahan.

Aturan konsistensi repositori:
- Tidak mengubah, menghapus, atau mematahkan file lama pada `src/`, `backend/`, maupun `package.json` di root.
- Seluruh teks, kode, komentar, endpoint, dan respons menggunakan konteks produk FlipPlay yang bersih dan profesional.

---

## 2. Struktur Project

```text
FlipPlay/
├── PRD/
│   └── PRD.md
├── README.md
├── postman/
│   └── FlipPlay_API.postman_collection.json
├── frontend/                   # Web App terintegrasi REST API (HTML/CSS/ES Modules)
│   ├── assets/placeholder.svg
│   ├── css/app.css
│   ├── js/
│   │   ├── config.js
│   │   ├── api.js
│   │   ├── auth.js
│   │   ├── ui.js
│   │   ├── catalog.js
│   │   ├── login-page.js
│   │   ├── ratings.js
│   │   ├── register-page.js
│   │   └── studio.js
│   ├── index.html
│   ├── login.html
│   ├── ratings.html
│   ├── register.html
│   └── studio.html
├── api/                        # REST API (Laravel 12 + MySQL + JWT)
│   ├── app/
│   │   ├── Http/
│   │   │   ├── Controllers/
│   │   │   │   ├── AuthController.php
│   │   │   │   ├── CreatorStudioController.php
│   │   │   │   ├── MediaController.php
│   │   │   │   ├── RatingController.php
│   │   │   │   └── UserController.php
│   │   │   ├── Middleware/
│   │   │   │   └── RoleMiddleware.php
│   │   │   ├── Requests/
│   │   │   │   ├── AddToCollectionRequest.php
│   │   │   │   ├── LoginRequest.php
│   │   │   │   ├── RegisterRequest.php
│   │   │   │   ├── StoreMediaRequest.php
│   │   │   │   ├── StoreRatingRequest.php
│   │   │   │   └── UpdateRatingRequest.php
│   │   │   └── Resources/
│   │   │       ├── MediaResource.php
│   │   │       ├── RatingResource.php
│   │   │       └── UserResource.php
│   │   └── Models/
│   │       ├── Media.php
│   │       ├── Rating.php
│   │       └── User.php
│   ├── config/
│   │   ├── auth.php
│   │   ├── cors.php
│   │   └── jwt.php
│   ├── database/
│   │   ├── migrations/
│   │   └── seeders/
│   │       └── DatabaseSeeder.php
│   ├── routes/
│   │   └── api.php
│   └── tests/
│       └── Feature/
│           └── FlipPlayApiTest.php
├── backend/                    # CLI Library Engine (PHP 8 OOP in-memory)
├── src/                        # Halaman statis awal (HTML, Tailwind CSS, JS)
└── package.json
```

---

## 3. Spesifikasi CLI Library Engine (`backend/`)

- **Namespace**: `FlipPlay\Models` (`Media`, `Anime`, `Movie`, `User`) dan `FlipPlay\Services` (`Library`).
- **Fitur**: Menambahkan media dengan penolakan ID duplikat, daftar media tersedia (`available = true`), pencarian judul *case-insensitive*, detail polimorfik (`Anime` vs `Movie`), validasi rentang skor `0–10`, serta tambah/hapus koleksi pengguna tanpa duplikasi.
- **Cara Menjalankan**:
  ```bash
  php backend/index.php
  ```

---

## 4. Spesifikasi REST API (`api/`)

### 4.1. Database & Relasi Entitas

Database menggunakan MySQL (`flipplay`) dengan empat tabel utama:

1. **`users`**: Tabel pengguna (`id`, `name`, `email`, `role` default `'user'` dengan opsi `'user'` atau `'creator'`, `password`, timestamps). Model `User` mengimplementasikan `JWTSubject` (`tymon/jwt-auth`).
2. **`media`**: Menyimpan katalog anime dan film (`id`, `creator_id` FK nullable ke `users.id` dengan `nullOnDelete`, `title` unique, `type` `anime`/`movie`, `genres` json cast array, `year`, `score` nullable `0–10`, `episodes` nullable, `status` nullable, `duration_minutes` nullable, `is_available` boolean default `true`, `file_path` nullable, timestamps).
3. **`media_user`** (pivot table): Relasi many-to-many (`belongsToMany`) antara `Media` dan `User` (`media_id`, `user_id`, unique `(media_id, user_id)`, `cascadeOnDelete`, timestamps).
4. **`ratings`**: Menyimpan rating pribadi pengguna terhadap media (`id`, `user_id` FK ke `users.id` dengan `cascadeOnDelete`, `media_id` FK ke `media.id` dengan `cascadeOnDelete`, `rating` unsignedTinyInteger `1–5`, unique `(user_id, media_id)`, timestamps).

### 4.2. Endpoint API & Autentikasi

- **Public**: `POST /api/register`, `POST /api/login`, `GET /api/media`, `GET /api/media/{media}`
- **Protected (`auth:api`)**: `GET /api/me`, `POST /api/logout`, `GET /api/users`, `GET /api/users/{user}`, `POST /api/users/{user}/collection`, `DELETE /api/users/{user}/collection/{media}`, serta `GET/POST/GET {rating}/PUT/PATCH/DELETE /api/ratings`
- **Creator-Only (`auth:api`, `role:creator`)**: `POST/PUT/PATCH/DELETE /api/media`, serta `GET/POST/PUT/PATCH/DELETE /api/creator/media`
- **JWT & CORS**: Guard `api` driver `jwt`, `RoleMiddleware` alias `role`, `redirectGuestsTo` mengembalikan `null` untuk `/api/*`, `CORS_ALLOWED_ORIGINS` dikonfigurasi melalui environment variable di `config/cors.php`.
- **Upload File**: Validasi `file|mimes:jpg,jpeg,png,webp|max:2048` disimpan pada disk `public` (`storage/app/public/media/`), diakses via symlink `public/storage` dan field `file_url` di `MediaResource`.

### 4.3. Aturan Bisnis Rating Pribadi

1. Nilai rating hanya berupa bilangan bulat `1` sampai `5`: `1` (Sangat Buruk), `2` (Buruk), `3` (Cukup), `4` (Baik), `5` (Sangat Baik).
2. Setiap pengguna hanya boleh memberikan satu rating terhadap satu media (`unique(user_id, media_id)`).
3. Sistem menolak nilai rating di luar ketentuan (`422 Unprocessable Entity`) dan menolak penambahan rating duplikat (`409 Conflict`).
4. Identitas pengguna diambil langsung dari token JWT (`auth('api')->id()`), bukan dari body request.
5. Pengguna hanya dapat melihat, mengubah, dan menghapus rating miliknya sendiri (`403 Forbidden` bila mengakses rating pengguna lain).
6. Tidak mencakup perhitungan rata-rata rating, statistik rating, maupun peringkat media.

---

## 5. Spesifikasi Frontend Terintegrasi (`frontend/`)

- **Konfigurasi Terpusat**: `API_BASE_URL` di `frontend/js/config.js` (mendukung override `window.FLIPPLAY_API_BASE_URL`).
- **Fetch Terpusat**: `apiFetch()` di `frontend/js/api.js` menangani header `Accept`, `Content-Type` (otomatis dikosongkan untuk `FormData`), Bearer Token dari `localStorage`, intercept `401` (hapus sesi + redirect ke `login.html` dengan pesan jelas), dan pelemparan error terstruktur (`status`, `body`).
- **Autentikasi & Role**:
  - `register.html` & `login.html` dengan validasi `422` per field dan tombol nonaktif selama request berlangsung.
  - Token (`token`) dan metadata pengguna (`userRole`, `userId`, `userName`) disimpan di `localStorage`.
  - Menu **Creator Studio** di navbar disembunyikan untuk tamu dan role `user`, hanya muncul untuk role `creator`.
  - `studio.html` dijaga `requireCreatorAccess()` yang mengalihkan akses tanpa login atau role `user` kembali ke `login.html` dengan pesan flash.
  - Logout memanggil `POST /api/logout` dan tetap membersihkan `localStorage` di blok `finally`.
- **Integrasi Data & Upload**:
  - `index.html`: daftar katalog dari `GET /api/media` (pagination, pencarian, filter tersedia saja, tab `Koleksi Saya`), dialog detail `GET /api/media/{id}` dengan tombol simpan/hapus koleksi serta panel **Rating Saya** (beri, ubah, hapus rating 1–5), dan tampilan cover dari `file_url` dengan fallback `placeholder.svg`.
  - `ratings.html`: halaman khusus daftar rating pribadi pengguna (`GET /api/ratings`), dengan kontrol ubah nilai (`PATCH /api/ratings/{id}`) dan dialog konfirmasi hapus (`DELETE /api/ratings/{id}`), dijaga `requireAuth()`.
  - `studio.html`: form tambah & edit konten menggunakan `FormData` (method spoofing `_method=PATCH` saat edit), pratinjau cover, tombol hapus dengan konfirmasi, serta error validasi `422` per field.
- **UI States & Aksesibilitas**: Seluruh halaman menampilkan *loading*, *empty*, dan *error state* yang jelas, kontras warna WCAG AA, navigasi keyboard + `:focus-visible`, responsif mobile/tablet/desktop, serta animasi ringan di dalam `@media (prefers-reduced-motion: no-preference)`.

---

## 6. Cara Menjalankan Lengkap

```bash
# Terminal 1: Backend API
cd api
php artisan storage:link
php artisan migrate:fresh --seed
php artisan serve

# Terminal 2: Frontend Web
php -S 127.0.0.1:5500 -t frontend
```

Akun awal hasil seeder (password: `password123`):
- `alya@flipplay.id` (role: `user`)
- `bima@flipplay.id` (role: `creator`)
