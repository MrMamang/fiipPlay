# FlipPlay

FlipPlay adalah platform katalog anime dan film yang memisahkan layanan REST API berbasis Laravel 12 dan antarmuka web berbasis JavaScript modular, dilengkapi autentikasi JWT, otorisasi berbasis peran (`user` dan `creator`), ruang kerja Creator Studio, unggah file cover publik, pengelolaan koleksi pribadi, dan fitur rating pribadi pengguna (skala 1 sampai 5).

## Teknologi

- **Backend API (`api/`)**: PHP 8.2+, Laravel 12, MySQL 8, `tymon/jwt-auth`, Eloquent ORM, Form Request Validation, API Resource, Public Storage, CORS
- **Frontend Web (`frontend/`)**: HTML5 semantik, CSS3 responsif, Vanilla JavaScript (ES Modules), Fetch API terpusat (`apiFetch`), `FormData`
- **Komponen Legacy / Pendukung**:
  - `src/`: halaman statis awal dan *The Vibe Grid* berbasis Tailwind CSS v4
  - `backend/`: mesin katalog OOP PHP 8 berbasis CLI (*in-memory*)

## Struktur Folder

```text
FlipPlay/
├── api/                         # REST API Laravel 12 + MySQL + JWT
│   ├── app/Http/
│   │   ├── Controllers/         # AuthController, MediaController, CreatorStudioController, UserController
│   │   ├── Middleware/          # RoleMiddleware
│   │   ├── Requests/            # RegisterRequest, LoginRequest, StoreMediaRequest, AddToCollectionRequest
│   │   └── Resources/           # MediaResource, UserResource
│   ├── app/Models/              # Media, User
│   ├── config/                  # auth.php, cors.php, jwt.php
│   ├── database/migrations/     # Tabel users, media, media_user, role, creator_id, file_path
│   ├── database/seeders/        # DatabaseSeeder (akun & media awal)
│   ├── routes/api.php           # Daftar seluruh endpoint REST API
│   └── tests/Feature/           # FlipPlayApiTest
├── frontend/                    # Antarmuka web terintegrasi ke REST API
│   ├── assets/placeholder.svg   # Cover cadangan rasio 2:3
│   ├── css/app.css              # Design tokens, layout responsif, animasi ringan
│   ├── js/
│   │   ├── config.js            # Konfigurasi terpusat API_BASE_URL
│   │   ├── api.js               # Fungsi apiFetch terpusat
│   │   ├── auth.js              # Sesi JWT, route guard, navbar, logout
│   │   ├── ui.js                # Utilitas sanitasi HTML, banner, error per field, toast
│   │   ├── catalog.js           # Katalog publik, detail dialog, koleksi pengguna
│   │   ├── login-page.js        # Halaman masuk
│   │   ├── ratings.js           # Halaman rating pribadi (lihat, ubah, hapus)
│   │   ├── register-page.js     # Halaman pendaftaran
│   │   └── studio.js            # Creator Studio (CRUD + FormData upload)
│   ├── index.html               # Halaman utama katalog
│   ├── login.html               # Halaman login
│   ├── ratings.html             # Halaman daftar rating pribadi
│   ├── register.html            # Halaman registrasi
│   └── studio.html              # Halaman Creator Studio (khusus role creator)
├── postman/
│   └── FlipPlay_API.postman_collection.json
├── backend/                     # Mesin CLI PHP OOP in-memory
├── src/                         # Halaman statis awal
├── PRD/PRD.md                   # Dokumen spesifikasi produk
└── README.md
```

## Akun Bawaan (Hasil Seeder)

| Nama | Email | Password | Role | Akses Utama |
| :--- | :--- | :--- | :--- | :--- |
| Alya | `alya@flipplay.id` | `password123` | `user` | Katalog publik, profil, kelola koleksi pribadi |
| Bima | `bima@flipplay.id` | `password123` | `creator` | Seluruh akses `user` + Creator Studio (tambah, ubah, hapus, upload cover) |

## Instalasi dan Menjalankan Backend (`api/`)

Pastikan MySQL sudah aktif (misalnya melalui Laragon) dan database `flipplay` telah dibuat.

```bash
cd api
composer install
cp .env.example .env
```

Sesuaikan nilai koneksi database di `api/.env`:

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=flipplay
DB_USERNAME=root
DB_PASSWORD=
CORS_ALLOWED_ORIGINS=http://127.0.0.1:5500,http://localhost:5500,http://localhost:3000,http://localhost:5173
```

Kemudian jalankan perintah Artisan berikut secara berurutan:

```bash
php artisan key:generate
php artisan jwt:secret
php artisan migrate:fresh --seed
php artisan storage:link
php artisan serve
```

Backend API aktif di `http://127.0.0.1:8000` dengan prefix endpoint `/api`.

## Menjalankan Frontend (`frontend/`)

1. Jika URL backend berbeda dari lokal, ubah `API_BASE_URL` di `frontend/js/config.js` (atau definisikan `window.FLIPPLAY_API_BASE_URL` sebelum skrip dimuat).
2. Jalankan server statis pada folder `frontend/`, misalnya:
   - Menggunakan ekstensi **Live Server** di VS Code pada `frontend/index.html` (`http://127.0.0.1:5500`), atau
   - Melalui terminal dari root repositori:
     ```bash
     php -S 127.0.0.1:5500 -t frontend
     ```
3. Buka `http://127.0.0.1:5500/index.html` di browser.

## Dokumentasi Endpoint API

Semua endpoint di bawah menggunakan prefix dasar `http://127.0.0.1:8000`.

| Method | Endpoint | Auth | Role | Deskripsi |
| :--- | :--- | :---: | :---: | :--- |
| `POST` | `/api/register` | Tidak | Semua | Mendaftarkan akun baru (`user` atau `creator`). |
| `POST` | `/api/login` | Tidak | Semua | Memverifikasi kredensial dan mengembalikan token JWT serta profil pengguna. |
| `GET` | `/api/me` | Ya (Bearer) | `user`, `creator` | Mengambil profil pengguna yang sedang terautentikasi. |
| `POST` | `/api/logout` | Ya (Bearer) | `user`, `creator` | Menonaktifkan (blacklist) token JWT yang sedang aktif. |
| `GET` | `/api/media` | Tidak | Semua | Menampilkan katalog media dengan pagination, `?search=`, dan `?available=true`. |
| `GET` | `/api/media/{media}` | Tidak | Semua | Menampilkan detail satu media beserta `creator` dan daftar kolektornya (`users`). |
| `POST` | `/api/media` | Ya (Bearer) | `creator` | Menambahkan media baru ke katalog (mendukung `form-data` upload `file_path`). |
| `PUT/PATCH` | `/api/media/{media}` | Ya (Bearer) | `creator` | Memperbarui data media atau mengganti gambar cover (`POST` + `_method=PATCH` untuk `form-data`). |
| `DELETE` | `/api/media/{media}` | Ya (Bearer) | `creator` | Menghapus media beserta file cover fisiknya dari storage publik. |
| `GET` | `/api/users` | Ya (Bearer) | `user`, `creator` | Menampilkan daftar pengguna beserta koleksi medianya. |
| `GET` | `/api/users/{user}` | Ya (Bearer) | `user`, `creator` | Menampilkan detail pengguna dan koleksi medianya. |
| `POST` | `/api/users/{user}/collection` | Ya (Bearer) | `user`, `creator` | Menambahkan media (`media_id`) ke koleksi pribadi pengguna (`409` jika duplikat). |
| `DELETE` | `/api/users/{user}/collection/{media}` | Ya (Bearer) | `user`, `creator` | Menghapus media dari koleksi pribadi pengguna (`detach` tabel pivot). |
| `GET` | `/api/ratings` | Ya (Bearer) | `user`, `creator` | Menampilkan daftar rating pribadi milik pengguna yang sedang login (pagination). |
| `GET` | `/api/ratings/{rating}` | Ya (Bearer) | `user`, `creator` | Menampilkan detail satu rating pribadi (`403` jika bukan milik pengguna). |
| `POST` | `/api/ratings` | Ya (Bearer) | `user`, `creator` | Memberikan rating bilangan bulat `1–5` untuk media (`409` jika duplikat, `422` jika tidak valid). |
| `PUT/PATCH` | `/api/ratings/{rating}` | Ya (Bearer) | `user`, `creator` | Mengubah nilai rating pribadi (`1–5`, `403` jika bukan pemilik). |
| `DELETE` | `/api/ratings/{rating}` | Ya (Bearer) | `user`, `creator` | Menghapus rating pribadi milik pengguna (`403` jika bukan pemilik). |
| `GET` | `/api/creator/media` | Ya (Bearer) | `creator` | Menampilkan daftar konten milik creator yang sedang login. |
| `GET` | `/api/creator/media/{media}` | Ya (Bearer) | `creator` | Menampilkan detail konten milik creator (`403` jika bukan pemilik). |
| `POST` | `/api/creator/media` | Ya (Bearer) | `creator` | Menambahkan konten baru + upload cover (`file_path`: JPG/JPEG/PNG/WebP, maks 2 MB). |
| `PUT/PATCH` | `/api/creator/media/{media}` | Ya (Bearer) | `creator` | Memperbarui konten/cover milik creator (`POST` + `_method=PATCH` untuk `form-data`). |
| `DELETE` | `/api/creator/media/{media}` | Ya (Bearer) | `creator` | Menghapus konten dan file cover miliknya dari Creator Studio. |

## Pengujian dengan Postman

1. Buka Postman, klik **Import**, lalu pilih file `postman/FlipPlay_API.postman_collection.json`.
2. Collection menyediakan variabel `baseUrl` (`http://127.0.0.1:8000/api`) dan `token` (terisi otomatis setelah menjalankan request **Login User** atau **Login Creator**).
3. Jalankan pengujian terurut mulai dari folder **Auth**, **Media (Public)**, **User Collection**, hingga **Creator Studio**.

Untuk menjalankan pengujian otomatis backend:

```bash
cd api
php artisan test
```

## Kesiapan Production

- Atur `APP_ENV=production` dan `APP_DEBUG=false` di environment server.
- Buat `APP_KEY` dan `JWT_SECRET` baru khusus untuk production (jangan gunakan nilai lokal).
- Isi `CORS_ALLOWED_ORIGINS` dengan domain frontend production, lalu perbarui `API_BASE_URL` di frontend.
- Jalankan `php artisan migrate --force` dan `php artisan storage:link` pada server production.
- Pastikan file `.env` tidak pernah ikut di-commit ke repositori.
