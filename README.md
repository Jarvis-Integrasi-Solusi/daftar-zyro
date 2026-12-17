# daftar-zyro

Form pendaftaran Zyro.Net. Worker Cloudflare dengan static assets. Data dikirim lewat Worker ke Google Sheets.

```
Browser -> public/index.html -> /api/daftar (src/worker.js) -> Apps Script -> Google Sheet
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
Site key dipasang di atribut `data-sitekey` pada `index.html`.

### 3. Cloudflare Workers
Workers & Pages > Create > Import a repository > pilih repo ini.
Build command kosong, deploy command `npx wrangler deploy` (konfigurasi ada di `wrangler.jsonc`, nama Worker harus `daftar-zyro`).

Settings > Variables and Secrets, tipe **Secret**:

| Nama | Isi |
|---|---|
| `TURNSTILE_SECRET` | secret key Turnstile |
| `APPS_SCRIPT_URL` | URL `/exec` dari langkah 1 |
| `SHARED_TOKEN` | sama persis dengan Script property |

Lalu retry deployment agar secret terbaca.

### 4. Domain
Worker > Settings > Domains & Routes > Add > Custom domain: `daftar-zyronet.zephyr.co.id`.

### 5. Rate limiting
Security > WAF > Rate limiting rules: path `/api/daftar`, method POST,
mis. 5 request per 10 menit per IP, aksi Block.

## Catatan data
Form mengumpulkan NIK. Batasi akses ke Sheet, tentukan masa simpan data,
dan jangan dibagikan ke pihak lain tanpa dasar yang jelas (UU PDP).
