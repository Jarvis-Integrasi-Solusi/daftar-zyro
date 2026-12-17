# daftar-zyro

Form pendaftaran Zyro.Net. Statis di Cloudflare Pages, data dikirim lewat Pages Function ke Google Sheets.

```
Browser -> Pages (index.html) -> /api/daftar (functions/api/daftar.js) -> Apps Script -> Google Sheet
```

Repo ini publik. Tidak ada rahasia di dalamnya. Semua rahasia ada di Cloudflare dan Script Properties.

## Setup

### 1. Google Sheet + Apps Script
1. Buat Google Sheet privat. Jangan dibagikan ke publik.
2. Extensions > Apps Script, tempel `apps-script/Code.gs`.
3. Project Settings > Script properties: tambah `SHARED_TOKEN` (acak, min. 32 karakter).
4. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Salin URL `/exec`.

### 2. Turnstile
Cloudflare dashboard > Turnstile > Add site, hostname `daftar-zyronet.zephyr.co.id`.
Simpan **site key** (publik) dan **secret key**.
Ganti `0x4AAAAAAGzrSZGDW2VIKtqz` di `index.html` dengan site key.

### 3. Cloudflare Pages
Workers & Pages > Create > Pages > Connect to Git > pilih repo ini.
Build command kosong, output directory `/`.

Settings > Variables and Secrets (Production), tipe **Secret**:

| Nama | Isi |
|---|---|
| `TURNSTILE_SECRET` | secret key Turnstile |
| `APPS_SCRIPT_URL` | URL `/exec` dari langkah 1 |
| `SHARED_TOKEN` | sama persis dengan Script property |

### 4. Domain
Pages project > Custom domains > `daftar-zyronet.zephyr.co.id`.
Kalau DNS `zephyr.co.id` ada di Cloudflare, CNAME dibuat otomatis.

### 5. Rate limiting
Security > WAF > Rate limiting rules: path `/api/daftar`, method POST,
mis. 5 request per 10 menit per IP, aksi Block.

## Catatan data
Form mengumpulkan NIK. Batasi akses ke Sheet, tentukan masa simpan data,
dan jangan dibagikan ke pihak lain tanpa dasar yang jelas (UU PDP).
