# PRD: FlipPlay Platform

## 1. Gambaran Produk

FlipPlay adalah platform katalog dan koleksi media (anime dan film) yang terdiri dari tiga lapisan independen dalam satu repositori:

1. **Web Frontend (`src/`)**: Halaman landing page dan *The Vibe Grid* berbasis HTML, Tailwind CSS v4, dan JavaScript modular untuk menelusuri anime berdasarkan mood (*Aura*) dan pencarian judul.
2. **Library Engine CLI (`backend/`)**: Mesin OOP PHP 8 tanpa framework yang menyimulasikan manajemen katalog media dan koleksi pribadi pengguna di memori melalui terminal.
3. **REST API (`api/`)**: Layanan backend REST API berbasis Laravel 12 dan MySQL yang menyimpan katalog media serta koleksi pribadi pengguna secara persisten ke database, lengkap dengan validasi input, relasi Eloquent, dan format respons JSON terstandar.

Aturan konsistensi repositori:
- Tidak mengubah, menghapus, atau mematahkan file lama pada `src/`, `backend/`, maupun `package.json` di root.
- Seluruh teks, kode, komentar, endpoint, dan respons menggunakan konteks produk FlipPlay yang bersih dan profesional.

---

## 2. Struktur Project

```
FlipPlay/
├── PRD/
│   └── PRD.md
├── src/                        # Web Frontend (HTML, Tailwind CSS, JS)
├── backend/                    # CLI Library Engine (PHP 8 OOP in-memory)
│   ├── index.php
│   └── src/
│       ├── Models/
│       │   ├── Media.php
│       │   ├── Anime.php
│       │   ├── Movie.php
│       │   └── User.php
│       └── Services/
│           └── Library.php
├── api/                        # REST API (Laravel 12 + MySQL)
│   ├── app/
│   │   ├── Http/
│   │   │   ├── Controllers/
│   │   │   │   ├── MediaController.php
│   │   │   │   └── UserController.php
│   │   │   ├── Requests/
│   │   │   │   ├── StoreMediaRequest.php
│   │   │   │   └── AddToCollectionRequest.php
│   │   │   └── Resources/
│   │   │       ├── MediaResource.php
│   │   │       └── UserResource.php
│   │   └── Models/
│   │       ├── Media.php
│   │       └── User.php
│   ├── database/
│   │   ├── migrations/
│   │   └── seeders/
│   │       └── DatabaseSeeder.php
│   ├── routes/
│   │   └── api.php
│   └── tests/
│       └── Feature/
│           └── FlipPlayApiTest.php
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

Database menggunakan MySQL (`flipplay`) dengan tiga tabel utama:

1. **`users`**: Tabel pengguna bawaan Laravel (`id`, `name`, `email`, `password`, timestamps).
2. **`media`**: Menyimpan katalog anime dan film:
   - `id` (primary key)
   - `title` (string, unique)
   - `type` (`anime` atau `movie`)
   - `genres` (json, di-cast menjadi array)
   - `year` (unsigned small integer)
   - `score` (decimal 3,1, nullable, rentang `0–10`)
   - `episodes` (unsigned integer, nullable, untuk anime)
   - `status` (string, nullable, untuk anime)
   - `duration_minutes` (unsigned integer, nullable, untuk film)
   - `is_available` (boolean, default `true`)
   - `timestamps`
3. **`media_user`** (pivot table): Relasi many-to-many (`belongsToMany`) antara `Media` dan `User` untuk koleksi pribadi pengguna (`media_id`, `user_id`, unique constraint `(media_id, user_id)`, `cascadeOnDelete`, `timestamps`).

### 4.2. Daftar Endpoint API

| Method | Endpoint | Controller Action | Deskripsi | Status Code |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/media` | `MediaController@index` | Daftar media dengan pagination, mendukung `?search=` dan `?available=true` | `200` |
| `GET` | `/api/media/{media}` | `MediaController@show` | Detail satu media beserta pengguna yang mengoleksinya (`users`) | `200`, `404` |
| `POST` | `/api/media` | `MediaController@store` | Menambahkan media baru ke katalog | `201`, `422` |
| `PATCH` | `/api/media/{media}` | `MediaController@update` | Memperbarui data media (mendukung update sebagian) | `200`, `404`, `422` |
| `DELETE` | `/api/media/{media}` | `MediaController@destroy` | Menghapus media dari katalog | `200`, `404` |
| `GET` | `/api/users` | `UserController@index` | Daftar pengguna beserta koleksi medianya | `200` |
| `GET` | `/api/users/{user}` | `UserController@show` | Detail satu pengguna beserta koleksi medianya | `200`, `404` |
| `POST` | `/api/users/{user}/collection` | `UserController@addToCollection` | Menambahkan media ke koleksi pengguna (tolak jika duplikat) | `201`, `404`, `409`, `422` |
| `DELETE` | `/api/users/{user}/collection/{media}` | `UserController@removeFromCollection` | Menghapus media dari koleksi pengguna | `200`, `404` |

### 4.3. Validasi, Resource & Penanganan Error

- **Form Request Validation**:
  - `StoreMediaRequest`: memvalidasi input pada `POST` (`required`) dan `PATCH` (`sometimes`), termasuk keunikan `title` dengan pengecualian ID sendiri saat update.
  - `AddToCollectionRequest`: memastikan `media_id` wajib diisi dan terdaftar di tabel `media`.
- **API Resource**:
  - `MediaResource` dan `UserResource` menjaga struktur JSON konsisten dan menggunakan `whenLoaded()` untuk relasi `users` dan `media`.
- **Error Handling**:
  - Seluruh route `/api/*` selalu mengembalikan respons JSON (`404` Not Found, `409` Conflict untuk duplikasi koleksi, `422` Unprocessable Entity untuk kesalahan validasi).

### 4.4. Cara Menjalankan REST API

```bash
cd api
php artisan migrate:fresh --seed
php artisan serve
```

Server berjalan di `http://127.0.0.1:8000` dengan prefix endpoint `/api/...`.

---

## 5. Di Luar Cakupan Saat Ini

- Autentikasi token (Sanctum/JWT) dan manajemen sesi login.
- Integrasi langsung frontend `src/` ke endpoint Laravel `api/`.
