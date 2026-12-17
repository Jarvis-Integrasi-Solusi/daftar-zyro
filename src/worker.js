// Cloudflare Worker: POST /api/daftar (file statis di public/ dilayani oleh static assets)
// Secrets (Settings > Variables and Secrets di Cloudflare, JANGAN di repo):
//   TURNSTILE_SECRET, APPS_SCRIPT_URL, SHARED_TOKEN

const PAKET = {
  Bulanan: { 75000: 2, 100000: 3, 125000: 4 },
  Mingguan: { 25000: 2, 35000: 3, 45000: 4 },
  Harian: { 8000: 2, 12000: 3, 15000: 4 },
};

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);

async function handleDaftar(request, env) {
  // Hanya terima dari domain sendiri
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== new URL(request.url).host) {
    return json({ ok: false, error: 'Origin tidak diizinkan.' }, 403);
  }

  let f;
  try { f = await request.formData(); } catch { return json({ ok: false, error: 'Data tidak valid.' }, 400); }

  // Honeypot: pura-pura sukses supaya bot tidak belajar
  if (f.get('website')) return json({ ok: true });

  // Turnstile
  const ts = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({
      secret: env.TURNSTILE_SECRET,
      response: clean(f.get('cf-turnstile-response'), 2048),
      remoteip: request.headers.get('CF-Connecting-IP') || '',
    }),
  }).then((r) => r.json()).catch(() => ({ success: false }));
  if (!ts.success) return json({ ok: false, error: 'Verifikasi keamanan gagal. Muat ulang halaman lalu coba lagi.' }, 403);

  // Validasi ulang di server
  const d = {
    nik: clean(f.get('nik'), 16).replace(/\D/g, ''),
    nama: clean(f.get('nama'), 100),
    email: clean(f.get('email'), 120),
    hp: clean(f.get('hp'), 20).replace(/[\s\-+]/g, ''),
    gedung: clean(f.get('gedung'), 60),
    kamar: clean(f.get('kamar'), 20),
    jenis: clean(f.get('jenis'), 20),
    harga: Number(f.get('harga')),
  };
  const device = PAKET[d.jenis]?.[d.harga];
  const err =
    !/^\d{16}$/.test(d.nik) ? 'NIK harus 16 digit.' :
    d.nama.length < 3 ? 'Nama terlalu pendek.' :
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email) ? 'Email tidak valid.' :
    !/^(08|628)\d{8,12}$/.test(d.hp) ? 'No. HP tidak valid.' :
    !d.gedung || !d.kamar ? 'Gedung dan kamar wajib diisi.' :
    !device ? 'Paket tidak valid.' : '';
  if (err) return json({ ok: false, error: err }, 400);

  // Teruskan ke Apps Script (harga/device dihitung dari tabel server, bukan dari klien)
  const r = await fetch(env.APPS_SCRIPT_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...d, device, token: env.SHARED_TOKEN }),
    redirect: 'follow',
  }).catch(() => null);
  const text = r ? await r.text().catch(() => '') : '';
  let res = null;
  try { res = JSON.parse(text); } catch {}
  if (!res?.ok) {
    // Diagnostik tanpa data pendaftar atau secret
    console.log('appsscript gagal', JSON.stringify({
      terjangkau: !!r, status: r?.status, url: r?.url ? new URL(r.url).host : null,
      adaUrl: !!env.APPS_SCRIPT_URL, adaToken: !!env.SHARED_TOKEN,
      awal: text.slice(0, 120).replace(/\s+/g, ' '),
    }));
  }
  if (!res?.ok) return json({ ok: false, error: 'Gagal menyimpan data. Coba lagi sebentar.' }, 502);
  return json({ ok: true });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/daftar') {
      if (request.method !== 'POST') return json({ ok: false, error: 'Method tidak diizinkan.' }, 405);
      return handleDaftar(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};
