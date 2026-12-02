/*
  raysdompet x claude: Server Mini (Cloudflare Worker, paket gratis)

  Fungsi:
  1. Menerima pesan Telegram 24 jam (webhook) dan menampungnya di antrean.
  2. Membaca foto struk / bukti transfer lewat Gemini DI SERVER (tidak terkena batasan browser).
  3. Mengirim ringkasan pagi dan pengingat tagihan tepat waktu (Cron), dari data terakhir yang disinkronkan aplikasi.
  4. Menjadi proxy OCR untuk tombol "Scan struk" di aplikasi.

  Variabel (Settings > Variables and Secrets):
    BOT_TOKEN       token bot dari @BotFather
    CHAT_ID         Chat ID Anda (hanya chat ini yang dilayani)
    GEMINI_KEY      API key Gemini (aistudio.google.com)
    APP_KEY         kata sandi acak buatan Anda, dipakai aplikasi untuk masuk
    WEBHOOK_SECRET  kata acak lain (huruf, angka, _ atau -) untuk mengamankan webhook
    GEMINI_MODEL    (opsional) nama model, default otomatis
  Binding:  KV namespace dengan nama  KV
  Trigger:  Cron, ekspresi  0,30 * * * *  (tiap 30 menit)
*/

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'content-type,x-app-key',
  'access-control-allow-methods': 'GET,POST,OPTIONS',
};
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', ...CORS } });
const esc = (s) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const rp = (n) => (n < 0 ? '-' : '') + 'Rp' + new Intl.NumberFormat('id-ID').format(Math.abs(Math.round(n)));

const PROMPT =
  'Analisis gambar ini (struk belanja ATAU bukti transfer bank/e-wallet). Balas HANYA JSON: ' +
  '{"jenis":"struk"|"transfer"|"lainnya","total":<angka rupiah tanpa pemisah>,"date":"YYYY-MM-DD atau null",' +
  '"merchant":"nama toko (struk) atau null","penerima":"nama penerima (transfer) atau null",' +
  '"sumber":"bank atau e-wallet asal dana atau null","tujuan":"bank atau e-wallet tujuan atau null",' +
  '"arah":"keluar"|"masuk","biaya_admin":<angka atau 0>,"berita":"berita/catatan transfer atau null",' +
  '"category":"Makanan|Transportasi|Belanja|Tagihan|Hiburan|Kesehatan|Pendidikan|Lainnya","items":["maksimal 5 item"]}. ' +
  'Total = jumlah yang dibayar/ditransfer (tanpa biaya admin). Jika bukan struk atau bukti transfer, jenis "lainnya" dan total 0.';

async function tg(env, method, body) {
  const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body || {}),
  });
  return r.json().catch(() => ({}));
}
const ToneKit = (() => {
  const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
  // aturan frasa: [pola, {formal, santai, lucu}] (yang tidak tertulis berarti tidak diubah)
  const P = [
    [/☀️ <b>Selamat (pagi|siang|sore|malam)(, [^!<]+)?!<\/b>/g, {
      formal: (m, a, n) => `☀️ <b>Selamat ${a}${n || ''}.</b> Berikut ringkasan keuangan Anda.`,
      santai: (m, a, n) => `☀️ <b>${cap(a)}${n || ''}!</b> Ini ringkasan keuanganmu.`,
      lucu: (m, a, n) => `☀️ <b>${cap(a)}${n || ', juragan'}!</b> Dompetnya udah siap dicek 😎` }],
    [/🟢 <b>Pemasukan Baru<\/b>/g, { santai: '🟢 <b>Duit masuk nih</b>', lucu: '🟢 <b>Cuan masuk! 🤑</b>' }],
    [/🔴 <b>Pengeluaran Baru<\/b>/g, { santai: '🔴 <b>Pengeluaran baru nih</b>', lucu: '🔴 <b>Duit keluar… 😭</b>' }],
    [/🔁 <b>Transfer Antar Dompet<\/b>/g, { santai: '🔁 <b>Pindah antar dompet</b>', lucu: '🔁 <b>Duit pindah kos 🚚</b>' }],
    [/✅ <b>Struk dicatat<\/b>/g, { formal: '✅ <b>Struk telah dicatat</b>', santai: '✅ <b>Struknya udah dicatat</b>', lucu: '✅ <b>Struk udah masuk buku! 🧾</b>' }],
    [/✅ <b>Bukti transfer dicatat<\/b>/g, { formal: '✅ <b>Bukti transfer telah dicatat</b>', santai: '✅ <b>Bukti transfernya udah dicatat</b>', lucu: '✅ <b>Transferan udah dicatat! 💸</b>' }],
    [/✅ <b>Dicatat dari Telegram<\/b>/g, { formal: '✅ <b>Telah dicatat dari Telegram</b>', santai: '✅ <b>Udah dicatat dari Telegram</b>', lucu: '✅ <b>Siap, udah dicatat! 🫡</b>' }],
    [/✅ <b>(\d+) transaksi dicatat<\/b>/g, { formal: '✅ <b>$1 transaksi telah dicatat</b>', santai: '✅ <b>$1 transaksi udah dicatat</b>', lucu: '✅ <b>$1 transaksi masuk buku sekaligus! 🎉</b>' }],
    [/✅ <b>Diperbarui<\/b>/g, { santai: '✅ <b>Udah diperbarui</b>', lucu: '✅ <b>Beres, udah diubah! ✨</b>' }],
    [/🗑️ <b>Transaksi dihapus<\/b>/g, { santai: '🗑️ <b>Transaksinya udah dihapus</b>', lucu: '🗑️ <b>Puff, transaksinya hilang! ✨</b>' }],
    [/↩️ <b>Dibatalkan<\/b>/g, { santai: '↩️ <b>Udah dibatalin</b>', lucu: '↩️ <b>Oke, dibatalin! ⏪</b>' }],
    [/❓ Belum paham\. Contoh:/g, { formal: '❓ Pesan belum dapat dipahami. Contoh:', santai: '❓ Hmm, belum ngerti nih. Contohnya:', lucu: '❓ Aku bingung 😵 Coba kayak gini:' }],
    [/❓ Nominal tidak terbaca\./g, { formal: '❓ Nominal tidak dapat dibaca.', santai: '❓ Nominalnya nggak kebaca nih.', lucu: '❓ Angkanya ngumpet 🙈' }],
    [/❓ Harga tidak terbaca\./g, { formal: '❓ Harga tidak dapat dibaca.', santai: '❓ Harganya nggak kebaca nih.', lucu: '❓ Harganya ngumpet 🙈' }],
    [/❓ Struk tidak terbaca\. Coba foto lebih dekat dan terang\./g, { santai: '❓ Struknya nggak kebaca. Coba foto lebih dekat dan terang ya.', lucu: '❓ Struknya buram, aku nyerah 😵 Foto lagi yang lebih dekat dan terang ya.' }],
    [/ belum ada\./g, { santai: ' belum ada nih.', lucu: ' belum ada, ketik dulu ya 🙏' }],
    [/ tidak ditemukan\./g, { santai: ' nggak ketemu.', lucu: ' ngilang entah ke mana 🔍' }],
    [/⚠️ Gagal membaca struk: /g, { santai: '⚠️ Gagal baca struk: ', lucu: '⚠️ Waduh, gagal baca struk: ' }],
    [/⚠️ Gagal membaca gambar: /g, { santai: '⚠️ Gagal baca gambar: ', lucu: '⚠️ Waduh, gagal baca gambar: ' }],
    [/⚠️ Struk gagal dibaca setelah 3 percobaan\./g, { santai: '⚠️ Struknya tetap gagal dibaca setelah 3 kali coba.', lucu: '⚠️ Udah 3 kali coba, struknya tetap bandel 😤' }],
    [/📥 Diterima\. Akan diproses otomatis saat aplikasi dibuka\./g, { formal: '📥 Pesan Anda telah diterima dan akan diproses saat aplikasi dibuka.', santai: '📥 Oke, diterima! Bakal diproses pas aplikasi dibuka.', lucu: '📥 Siap, masuk antrean! Dicatat pas aplikasinya dibuka ya 🫡' }],
    [/📥 Akan dicatat otomatis saat aplikasi dibuka\./g, { formal: '📥 Akan dicatat saat aplikasi dibuka.', santai: '📥 Bakal dicatat pas aplikasi dibuka.', lucu: '📥 Tenang, dicatat pas aplikasi dibuka 😎' }],
    [/Sedang dicatat…/g, { formal: 'Sedang dicatat.', santai: 'Lagi dicatat…', lucu: 'Lagi dicatetin… ✍️' }],
    [/💸 Bukti transfer terbaca:/g, { santai: '💸 Bukti transfer kebaca:', lucu: '💸 Wih, bukti transfer kebaca:' }],
    [/🧾 Struk terbaca:/g, { santai: '🧾 Struk kebaca:', lucu: '🧾 Yes, struk kebaca:' }],
    [/⏳ Gemini sedang sibuk\. Foto ini saya simpan dan dicoba lagi otomatis \(paling lama sekitar 30 menit\)\. Anda juga bisa kirim ulang beberapa menit lagi\./g, { santai: '⏳ Gemini lagi penuh. Fotonya kusimpan dan dicoba lagi otomatis (paling lama sekitar 30 menit). Atau kirim ulang beberapa menit lagi ya.', lucu: '⏳ Gemini lagi rame banget 😅 Fotonya kusimpan, nanti kucoba lagi otomatis (maks. sekitar 30 menit).' }],
    [/🔁 Percobaan ulang berhasil:/g, { lucu: '🔁 Nah, kali ini berhasil! 🎉' }],
    [/⏰ <b>Perlu perhatian<\/b>/g, { formal: '⏰ <b>Perlu diperhatikan</b>', santai: '⏰ <b>Ini yang perlu dicek</b>', lucu: '⏰ <b>Awas, ini nagih 😅</b>' }],
    [/✅ Tidak ada tagihan atau hutang yang mendekati jatuh tempo\./g, { santai: '✅ Aman, belum ada tagihan atau hutang yang dekat jatuh tempo.', lucu: '✅ Aman, belum ada yang nagih 😌' }],
    [/⏰ <b>Pengingat[^<]*<\/b>/g, { formal: '⏰ <b>Pengingat Pembayaran</b>', santai: '⏰ <b>Pengingat nih</b>', lucu: '⏰ <b>Ting! Ada yang jatuh tempo</b>' }],
    [/Balas mis\. /g, { formal: 'Untuk mencatat, kirim mis. ', santai: 'Mau catat? Kirim aja mis. ', lucu: 'Mau catat? Ketik gini aja: ' }],
    [/Salah baca\? Ubah dengan tombol di bawah\./g, { formal: 'Apabila terdapat kesalahan, ubah dengan tombol di bawah.', santai: 'Salah baca? Ubah aja pakai tombol di bawah.', lucu: 'Salah baca? Pencet tombol di bawah, gampang kok 🙈' }],
    [/✏️ Kategori diubah ke /g, { santai: '✏️ Kategorinya jadi ', lucu: '✏️ Kategori dipindah ke ' }],
    [/✏️ Dompet diubah ke /g, { santai: '✏️ Dompetnya jadi ', lucu: '✏️ Dompet dipindah ke ' }],
    [/🗑️ Transaksi dihapus/g, { santai: '🗑️ Udah dihapus', lucu: '🗑️ Puff, hilang! ✨' }],
    [/\(diterapkan saat aplikasi dibuka\)/g, { santai: '(masuk catatan pas aplikasi dibuka)', lucu: '(dicatat pas aplikasi dibuka 😉)' }],
  ];
  // aturan kata (hanya di teks biasa, bukan di dalam tag/kode dan bukan di baris data seperti catatan)
  const CASUAL = [[/\bAnda\b/g, 'kamu'], [/\bTidak ada\b/g, 'Nggak ada'], [/\btidak\b/g, 'nggak'], [/\bsudah\b/g, 'udah'], [/\bSilakan\b/g, 'Yuk'], [/\bsilakan\b/g, 'yuk'], [/\bmembaca\b/g, 'baca'], [/\bAkan\b/g, 'Bakal'], [/\bakan\b/g, 'bakal'], [/\bsaat\b/g, 'pas'], [/\bSebaiknya\b/g, 'Mending'], [/\bsebaiknya\b/g, 'mending']];
  const W = { santai: CASUAL, lucu: CASUAL, formal: [[/\bnggak\b/gi, 'tidak'], [/\bgak\b/gi, 'tidak'], [/\budah\b/gi, 'sudah'], [/\bkamu\b/gi, 'Anda'], [/\baku\b/gi, 'saya']] };
  const QUIP = { santai: '\n\n✌️ Udah masuk catatan ya.', lucu: '\n\n🫡 Siap, tercatat! Dompetmu kucatat dengan hormat.' };
  function apply(text, tone) {
    if (typeof text !== 'string') return text;
    const k = W[tone] ? tone : 'santai';
    let t = text;
    const isTx = /(Pemasukan Baru|Pengeluaran Baru|Transfer Antar Dompet)<\/b>/.test(t) && /Total saldo/.test(t);
    for (const [re, m] of P) { const r = m[k]; if (r !== undefined) t = t.replace(re, r); }
    const rules = W[k];
    t = t.split('\n').map((line) => /^(📝|🏷️|👛|📅)/.test(line) ? line
      : line.split(/(<code>.*?<\/code>|<[^>]+>)/g).map((seg, i) => i % 2 === 1 ? seg : rules.reduce((s, [re, rep]) => s.replace(re, rep), seg)).join('')).join('\n');
    if (isTx && QUIP[k]) t += QUIP[k];
    return t;
  }
  return { apply, P };
})();
ToneKit.P.push(
  [/😴 Selamat istirahat!/g, { santai: '😴 Istirahat dulu ya!', lucu: '😴 Bobok dulu, dompet aman 🌙' }],
  [/🔗 <b>Cocokkan\?<\/b>/g, { santai: '🔗 <b>Ini cocok nggak?</b>', lucu: '🔗 <b>Jodoh nggak nih? 💘</b>' }],
  [/🌙 <b>Penutup hari<\/b>/g, { santai: '🌙 <b>Penutup hari nih</b>', lucu: '🌙 <b>Waktunya tutup buku! 📒</b>' }],
  [/⚖️ <b>Cocokkan saldo bulanan<\/b>/g, { santai: '⚖️ <b>Yuk cocokkan saldo bulan ini</b>', lucu: '⚖️ <b>Waktunya timbang saldo! ⚖️</b>' }]
);


async function getTone(env) {
  try { const sn = await env.KV.get('snap', 'json'); return (sn && sn.tone) || 'santai'; } catch (e) { return 'santai'; }
}
async function say(env, text) {
  return tg(env, 'sendMessage', { chat_id: env.CHAT_ID, text: ToneKit.apply(text, await getTone(env)), parse_mode: 'HTML' }).catch(() => ({}));
}

// catatan aktivitas terakhir (ditampilkan di "Tes server" aplikasi supaya bot tidak pernah diam tanpa alasan)
async function note(env, o) {
  try { await env.KV.put('last', JSON.stringify({ at: Date.now(), ...o }), { expirationTtl: 604800 }); } catch (e) {}
}
// pilih ukuran foto yang cukup jelas tapi ringan (hemat CPU Worker paket gratis)
function pickPhoto(arr) {
  const a = [...arr].sort((x, y) => (x.width || 0) * (x.height || 0) - (y.width || 0) * (y.height || 0));
  let best = a[a.length - 1];
  const ok = a.filter((p) => !p.file_size || p.file_size <= 500000);
  const c = ok[ok.length - 1];
  if (c && Math.max(c.width || 0, c.height || 0) >= 800) best = c;
  return best;
}

function b64(buf) {
  let s = '';
  const u = new Uint8Array(buf);
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(s);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function gemini(env, parts) {
  // urutan model: yang Anda pilih, lalu cadangan. Kalau satu model sibuk (503/429), coba lagi sekali lalu pindah model.
  const list = [env.GEMINI_MODEL, 'gemini-flash-latest', 'gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'].filter(Boolean).filter((m, i, a) => a.indexOf(m) === i);
  const body = JSON.stringify({ contents: [{ parts }], generationConfig: { responseMimeType: 'application/json', temperature: 0 } });
  const t0 = Date.now();
  let last = '', transient = false;
  for (const m of list) {
    for (let k = 0; k < 2; k++) {
      if (Date.now() - t0 > 22000) break;
      let r, j = {};
      const ac = new AbortController(), to = setTimeout(() => ac.abort(), 12000);
      try {
        r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
          method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_KEY }, body, signal: ac.signal,
        });
        j = await r.json().catch(() => ({}));
      } catch (e) { last = 'waktu habis atau jaringan terputus'; transient = true; if (k === 0) await sleep(800); continue; }
      finally { clearTimeout(to); }
      if (r.ok) {
        const t = ((j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [])
          .map((p) => p.text || '').join('').replace(/```json|```/g, '').trim();
        try { return JSON.parse(t); } catch (e) { throw new Error('Balasan Gemini tidak terbaca'); }
      }
      last = (j.error && j.error.message) || 'HTTP ' + r.status;
      if (r.status === 401 || r.status === 403 || /API key|API_KEY|permission/i.test(last)) throw new Error(last); // masalah kunci: tidak perlu ganti model
      if ([429, 500, 502, 503, 504].includes(r.status)) { transient = true; if (k === 0) await sleep(1200); continue; }
      break; // 400/404: modelnya bermasalah, coba model berikutnya
    }
  }
  throw Object.assign(new Error(transient ? 'Gemini sedang sibuk (high demand), semua model sudah dicoba.' : last), { transient });
}

async function tgImage(env, fileId) {
  const f = await tg(env, 'getFile', { file_id: fileId });
  if (!f.ok) throw new Error('getFile: ' + (f.description || 'gagal'));
  const r = await fetch(`https://api.telegram.org/file/bot${env.BOT_TOKEN}/${f.result.file_path}`);
  if (!r.ok) throw new Error('unduh foto HTTP ' + r.status);
  const p = f.result.file_path.toLowerCase();
  return { mime: p.endsWith('.png') ? 'image/png' : p.endsWith('.webp') ? 'image/webp' : 'image/jpeg', b64: b64(await r.arrayBuffer()) };
}
async function ocrFile(env, fileId, img) {
  img = img || (await tgImage(env, fileId));
  const o = await gemini(env, [{ inlineData: { mimeType: img.mime, data: img.b64 } }, { text: PROMPT }]);
  Object.defineProperty(o, '_img', { value: img, enumerable: false });
  return o;
}

const sum = (o) => {
  if (!o || !(+o.total > 0)) return '❓ Gambar tidak terbaca sebagai struk atau bukti transfer. Coba foto lebih dekat dan terang.';
  return o.jenis === 'transfer'
    ? `💸 Bukti transfer terbaca: <b>${rp(o.total)}</b>${o.penerima ? ' ke ' + esc(o.penerima) : ''}`
    : `🧾 Struk terbaca: <b>${rp(o.total)}</b>${o.merchant ? ' · ' + esc(o.merchant) : ''}`;
};

// ---- antrean (KV) ----
async function qadd(env, item, ttl) {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  await env.KV.put('q:' + id, JSON.stringify({ id, ...item }), { expirationTtl: ttl || 604800 });
  return id;
}
async function qlist(env) {
  const l = await env.KV.list({ prefix: 'q:', limit: 50 });
  const all = await Promise.all(l.keys.map((k) => env.KV.get(k.name, 'json')));
  return all.filter(Boolean).sort((a, b) => (a.id < b.id ? -1 : 1));
}
async function appOnline(env) {
  const s = +((await env.KV.get('seen')) || 0);
  return Date.now() - s < 15 * 60 * 1000;
}


// ---- pencatatan langsung di server saat aplikasi tertutup ----
// Transaksi dari teks Telegram dicatat Worker (disimpan di antrean KV sebagai item "tx"), saldo di snapshot ikut disesuaikan,
// lalu digabungkan ke aplikasi saat aplikasi dibuka. Aturan baca teks sama dengan aplikasi (Parse.run).
const TX_TTL = 60 * 86400;
const KW = {
  expense: [['Makanan', /makan|minum|kopi|nasi|jajan|resto|warung|bakso|sate|snack|ayam/], ['Transportasi', /bensin|ojek|grab|gojek|parkir|tol|bus|kereta|angkot|transport/], ['Belanja', /belanja|beli|shopee|tokped/], ['Tagihan', /listrik|pulsa|internet|wifi|tagihan|cicil|bayar/], ['Hiburan', /nonton|film|game|netflix|spotify|hiburan/], ['Kesehatan', /obat|dokter|apotek|sehat/], ['Pendidikan', /sekolah|kursus|buku|kuliah|spp/]],
  income: [['Gaji', /gaji/], ['Bonus', /bonus/], ['Investasi', /dividen|invest|saham|bunga/], ['Hadiah', /hadiah|kado/]],
};
const CMD_RE = /^(\/|saldo\b|hutang\b|utang\b|piutang\b|tagihan\b|wishlist\b|wish\b|hapus\b|lunas\b|dana\b|tagih\b|cicil\b|undo\b|(bayar|cicil)\s+(hutang|utang|tagihan)\b|(terima|tagih)\s+piutang\b|(beli|dibeli)\s+(wishlist|wish)\b)/i;
const wnum = (v) => Number(String(v).replace(/\D/g, '')) || 0;
function wuid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function pAmount(s) {
  const m = s.match(/(\d[\d.,]*)\s*(rb|ribu|k|jt|juta)?(?![a-z])/i);
  if (!m) return null;
  const u = (m[2] || '').toLowerCase();
  const v = u ? parseFloat(m[1].replace(',', '.')) * (/^(jt|juta)$/.test(u) ? 1e6 : 1e3) : wnum(m[1]);
  return v > 0 ? { v: Math.round(v), s: m[0] } : null;
}
function parseTx(text, wallets, today) {
  const a = pAmount(text);
  if (!a) return null;
  const rest = text.replace(a.s, ' ').toLowerCase(), words = rest.split(/[^a-z0-9]+/);
  const pos = (w) => {
    const n = w.name.toLowerCase();
    const i = rest.indexOf(n);
    if (i >= 0) return i;
    const k = n.split(/[^a-z0-9]+/).filter((x) => x.length > 2 && words.includes(x)).map((x) => rest.indexOf(x));
    return k.length ? Math.min(...k) : -1;
  };
  const hits = wallets.map((w) => [w, pos(w)]).filter((x) => x[1] >= 0).sort((x, y) => x[1] - y[1]).map((x) => x[0]);
  const type = /\b(transfer|tf|pindah)\b/.test(rest) ? 'transfer' : /\b(gaji|masuk|terima|bonus|dapat|income|jual|dividen)\b/.test(rest) ? 'income' : 'expense';
  const w = hits[0] || wallets[0];
  if (!w) return null;
  let to = '', cat = 'Transfer';
  if (type === 'transfer') { if (!hits[1]) return null; to = hits[1].id; }
  else cat = (KW[type].find((k) => k[1].test(rest)) || ['Lainnya'])[0];
  const note = text.replace(a.s, '').replace(/\s+/g, ' ').trim();
  return { id: wuid(), type, amount: a.v, wallet: w.id, to, cat, date: today, note: note.charAt(0).toUpperCase() + note.slice(1) };
}
function ledApply(led, tx, sign) {
  if (!led || !led.wallets || !tx) return;
  const W = (id) => led.wallets.find((w) => w.id === id), a = (tx.amount || 0) * sign, w = W(tx.wallet), to = W(tx.to);
  if (tx.type === 'expense') { if (w) w.bal -= a; led.total -= a; if (led.limit && led.limit.day === tx.date) led.limit.left -= a; }
  else if (tx.type === 'income') { if (w) w.bal += a; led.total += a; }
  else if (tx.type === 'transfer') { if (w) w.bal -= a; if (to) to.bal += a; }
}
function fDateLong(iso) { return new Date(iso + 'T00:00:00Z').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); }
function fmtTx(t, led) {
  const W = (id) => (led.wallets || []).find((w) => w.id === id), w = W(t.wallet), to = W(t.to);
  const head = { income: '🟢 <b>Pemasukan Baru</b>', expense: '🔴 <b>Pengeluaran Baru</b>', transfer: '🔁 <b>Transfer Antar Dompet</b>' }[t.type];
  const L = [head, '━━━━━━━━━━━━━━', `💰 <b>${rp(t.amount)}</b>`];
  L.push(t.type === 'transfer' ? `👛 ${esc(w && w.name)} → ${esc(to && to.name)}` : `👛 ${esc(w && w.name)}`);
  if (t.type !== 'transfer') L.push(`🏷️ ${esc(t.cat)}`);
  L.push(`📅 ${fDateLong(t.date)}`);
  if (t.note) L.push(`📝 ${esc(t.note)}`);
  L.push('━━━━━━━━━━━━━━', `💼 Saldo ${esc(w && w.name)}: <b>${rp(w ? w.bal : 0)}</b>`, `📊 Total saldo: <b>${rp(led.total)}</b>`);
  if (t.type === 'expense' && led.limit && led.limit.day === t.date) L.push(`🎯 Sisa batas hari ini: <b>${rp(Math.max(0, led.limit.left))}</b>${led.limit.left < 0 ? ' (lewat batas)' : ''}`);
  return L.join('\n');
}
function tgKb(id, snap) {
  return { inline_keyboard: [[{ text: '🏷️ Kategori', callback_data: 'c:' + id }, { text: '👛 Dompet', callback_data: 'w:' + id }, { text: '🗑️ Hapus', callback_data: 'd:' + id }], [{ text: '🔁 Catat lagi', callback_data: 'r:' + id }, ...((snap.deps || []).length ? [{ text: '👪 Tanggungan', callback_data: 'p:' + id }] : [])]] };
}
async function saveSnap(env, snap) { await env.KV.put('snap', JSON.stringify(snap)); }
async function findQueuedTx(env, id) {
  for (const it of await qlist(env)) if (it.kind === 'tx' && it.tx && it.tx.id === id) return it;
  return null;
}
async function putQ(env, it) { await env.KV.put('q:' + it.id, JSON.stringify(it), { expirationTtl: TX_TTL }); }
// mengembalikan true bila transaksi berhasil dicatat di server (pesan balasan sudah dikirim)
async function recordOffline(env, text, updateId) {
  const t = String(text || '').trim();
  if (!t || CMD_RE.test(t)) return false;
  if ((t.match(/\d[\d.,]*\s*(?:rb|ribu|k|jt|juta)?(?![a-z\d])/gi) || []).length !== 1) return false;
  const snap = await env.KV.get('snap', 'json'), led = snap && snap.led;
  if (!led || !led.wallets || !led.wallets.length || (Date.now() - snap.at) / 864e5 > 14) return false;
  if (updateId != null) {
    if (await env.KV.get('ud:' + updateId)) return true;
    await env.KV.put('ud:' + updateId, '1', { expirationTtl: 86400 });
  }
  const today = new Date(Date.now() + (snap.tz == null ? 420 : snap.tz) * 60000).toISOString().slice(0, 10);
  const tx = parseTx(t, led.wallets, today);
  if (!tx) return false;
  const fw = led.wallets.find((w) => w.id === tx.wallet), tw = led.wallets.find((w) => w.id === tx.to);
  if ((fw && fw.cur && fw.cur !== 'IDR') || (tw && tw.cur && tw.cur !== 'IDR')) return false;
  await qadd(env, { kind: 'tx', tx }, TX_TTL);
  ledApply(led, tx, 1);
  snap.led = led;
  await saveSnap(env, snap);
  const tone = snap.tone || 'santai';
  await tg(env, 'sendMessage', { chat_id: env.CHAT_ID, text: ToneKit.apply('✅ <b>Dicatat dari Telegram</b>\n' + fmtTx(tx, led) + '\n\n<i>Dicatat langsung oleh server. Masuk ke aplikasi saat dibuka.</i>', tone), parse_mode: 'HTML', reply_markup: tgKb(tx.id, snap) }).catch(() => ({}));
  await note(env, { ev: 'catat (server)', ok: true, msg: tx.type + ' ' + rp(tx.amount) });
  return true;
}

// tombol di bawah pesan bot (Kategori / Dompet / Hapus): dibalas langsung oleh Worker, perubahan diantrekan untuk aplikasi
async function onCallback(env, cb) {
  const chat = cb.message && cb.message.chat && cb.message.chat.id;
  let tone = 'santai';
  const ans = (text) => tg(env, 'answerCallbackQuery', { callback_query_id: cb.id, text: ToneKit.apply(text || '', tone) }).catch(() => ({}));
  if (String(chat) !== String(env.CHAT_ID)) { await ans(); return; }
  const [a, id, i] = String(cb.data || '').split(':');
  const ids = { chat_id: chat, message_id: cb.message.message_id };
  const mt = cb.message.text || '', ents = cb.message.entities;
  const base = mt.split(/\n\n(?:✏️|🗑️|🔁|👪|✅ Dicocokkan|— Diabaikan)/)[0];
  const snap = (await env.KV.get('snap', 'json')) || {};
  tone = snap.tone || 'santai';
  const head = mt.split('\n').slice(0, 3).join('\n');
  const type = head.includes('🟢') ? 'income' : head.includes('🔁') ? 'transfer' : 'expense';
  const depsL = snap.deps || [];
  const main = [[{ text: '🏷️ Kategori', callback_data: 'c:' + id }, { text: '👛 Dompet', callback_data: 'w:' + id }, { text: '🗑️ Hapus', callback_data: 'd:' + id }], [{ text: '🔁 Catat lagi', callback_data: 'r:' + id }, ...(depsL.length ? [{ text: '👪 Tanggungan', callback_data: 'p:' + id }] : [])]];
  const setKb = (k) => tg(env, 'editMessageReplyMarkup', { ...ids, reply_markup: { inline_keyboard: k } }).catch(() => ({}));
  const edit = (extra, kb) => tg(env, 'editMessageText', { ...ids, text: base + ToneKit.apply(extra, tone), ...(ents && ents.length ? { entities: ents } : {}), reply_markup: { inline_keyboard: kb } }).catch(() => ({}));
  const grid = (L, pre) => {
    const rows = [];
    for (let k = 0; k < L.length; k += 3) rows.push(L.slice(k, k + 3).map((x, j) => ({ text: x, callback_data: `${pre}:${id}:${k + j}` })));
    rows.push([{ text: '↩️ Batal', callback_data: 'x:' + id }]);
    return rows;
  };
  const online = await appOnline(env), tail = online ? '' : ' (diterapkan saat aplikasi dibuka)';
  try {
    // transaksi yang dicatat server dan belum masuk aplikasi: diubah langsung di antrean
    const qi = ['dd', 'sc', 'sw', 'r', 'sp'].includes(a) ? await findQueuedTx(env, id) : null;
    if (qi) {
      const t = qi.tx, led = snap.led;
      if (a === 'dd') { await env.KV.delete('q:' + qi.id); ledApply(led, t, -1); await saveSnap(env, snap); await ans('Dibatalkan'); await edit('\n\n🗑️ Transaksi dibatalkan (belum masuk aplikasi)', []); }
      else if (a === 'sc') {
        const n = ((snap.cats && snap.cats[type]) || [])[+i];
        if (!n) await ans('Pilihan tidak valid');
        else { t.cat = n; await putQ(env, qi); await ans('Kategori: ' + n); await edit('\n\n✏️ Kategori diubah ke ' + n, main); }
      } else if (a === 'sw') {
        const w = (snap.wallets || [])[+i];
        if (!w) await ans('Pilihan tidak valid');
        else { ledApply(led, t, -1); t.wallet = w.id; ledApply(led, t, 1); await putQ(env, qi); await saveSnap(env, snap); await ans('Dompet: ' + w.name); await edit('\n\n✏️ Dompet diubah ke ' + w.name, main); }
      } else if (a === 'r') {
        const c2 = { ...t, id: wuid() };
        await qadd(env, { kind: 'tx', tx: c2 }, TX_TTL); ledApply(led, c2, 1); await saveSnap(env, snap); await ans('Dicatat lagi'); await edit('\n\n🔁 Dicatat lagi', main);
      } else if (a === 'sp') {
        const k = +i, d = k >= 0 ? (snap.deps || [])[k] : null;
        if (k >= 0 && !d) await ans('Pilihan tidak valid');
        else { if (d) t.dep = d.id; else delete t.dep; await putQ(env, qi); await ans(d ? 'Untuk: ' + d.name : 'Untuk saya sendiri'); await edit('\n\n👪 Untuk: ' + (d ? d.emoji + ' ' + d.name : 'saya sendiri'), main); }
      }
      await note(env, { ev: 'tombol (server)', ok: true, msg: a });
      return;
    }
    if (a === 'x') { await ans(); await setKb(main); }
    else if (a === 'c') {
      const L = (snap.cats && snap.cats[type]) || [];
      if (type === 'transfer') await ans('Transfer tidak punya kategori');
      else if (!L.length) await ans('Daftar kategori belum tersinkron. Buka aplikasi sekali.');
      else { await ans(); await setKb(grid(L, 'sc')); }
    } else if (a === 'w') {
      const L = (snap.wallets || []).map((w) => w.name);
      if (!L.length) await ans('Daftar dompet belum tersinkron. Buka aplikasi sekali.');
      else { await ans(); await setKb(grid(L, 'sw')); }
    } else if (a === 'd') {
      await ans(); await setKb([[{ text: '✅ Ya, hapus', callback_data: 'dd:' + id }, { text: '↩️ Batal', callback_data: 'x:' + id }]]);
    } else if (a === 'dd') {
      await qadd(env, { kind: 'cbapply', act: 'del', tx: id }); await ans('Dihapus'); await edit('\n\n🗑️ Transaksi dihapus' + tail, []);
    } else if (a === 'sc') {
      const n = ((snap.cats && snap.cats[type]) || [])[+i];
      if (!n) await ans('Pilihan tidak valid');
      else { await qadd(env, { kind: 'cbapply', act: 'cat', tx: id, name: n }); await ans('Kategori: ' + n); await edit('\n\n✏️ Kategori diubah ke ' + n + tail, main); }
    } else if (a === 'sw') {
      const w = (snap.wallets || [])[+i];
      if (!w) await ans('Pilihan tidak valid');
      else { await qadd(env, { kind: 'cbapply', act: 'wal', tx: id, wid: w.id }); await ans('Dompet: ' + w.name); await edit('\n\n✏️ Dompet diubah ke ' + w.name + tail, main); }
    } else if (a === 'r') {
      await qadd(env, { kind: 'cbapply', act: 'dup', tx: id }); await ans('Dicatat lagi'); await edit('\n\n🔁 Dicatat lagi' + tail, main);
    } else if (a === 'p') {
      const D = snap.deps || [];
      if (!D.length) await ans('Belum ada tanggungan');
      else {
        const rows = D.map((d, k) => [{ text: d.emoji + ' ' + d.name, callback_data: `sp:${id}:${k}` }]);
        rows.push([{ text: 'Untuk saya sendiri', callback_data: `sp:${id}:-1` }], [{ text: '↩️ Batal', callback_data: 'x:' + id }]);
        await ans(); await setKb(rows);
      }
    } else if (a === 'sp') {
      const k = +i, d = k >= 0 ? (snap.deps || [])[k] : null;
      if (k >= 0 && !d) await ans('Pilihan tidak valid');
      else { await qadd(env, { kind: 'cbapply', act: 'dep', tx: id, dep: d ? d.id : '' }); await ans(d ? 'Untuk: ' + d.name : 'Untuk saya sendiri'); await edit('\n\n👪 Untuk: ' + (d ? d.emoji + ' ' + d.name : 'saya sendiri') + tail, main); }
    } else if (a === 'mt') {
      await qadd(env, { kind: 'cbapply', act: 'match', tx: id }); await ans('Dicocokkan'); await edit('\n\n✅ Dicocokkan' + tail, []);
    } else if (a === 'mx') {
      await qadd(env, { kind: 'cbapply', act: 'matchno', tx: id }); await ans('Oke, diabaikan'); await edit('\n\n— Diabaikan', []);
    } else await ans();
    await note(env, { ev: 'tombol', ok: true, msg: a });
  } catch (e) { await ans('Terjadi kesalahan'); await note(env, { ev: 'tombol', ok: false, msg: e.message }); }
}

const BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
function cln(s, n) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 _-]/g, ' ').trim().replace(/\s+/g, '-').slice(0, n); }
function fillTpl(tpl, V) {
  return String(tpl).replace(/\{(\w+)\}/g, (m, k) => (V[k] !== undefined ? V[k] : '')).replace(/[^A-Za-z0-9 _\-.()]/g, '').replace(/_{2,}/g, '_').replace(/^[_\-.]+|[_\-.]+$/g, '').trim().slice(0, 120) || 'bukti_' + V.acak;
}
function proofMeta(dr, i) {
  const [y, mo] = i.date.split('-'), nm = Object.assign({ ew: 'E-Wallet', inc: 'Pendapatan', rcp: 'Struk', cash: 'Tunai' }, dr.names || {});
  const V = { tgl: i.date, jam: i.time || '0000', tahun: y, bulan: mo, namabulan: BLN[+mo - 1] || mo, dompet: cln(i.wallet || '', 14), kategori: cln(i.cat || 'Bukti', 14), catatan: cln(i.note || '', 24), nominal: i.amount ? 'Rp' + i.amount : '', angka: i.amount ? String(i.amount) : '', jenis: i.kind === 'inc' ? 'masuk' : 'keluar', folder: cln(nm[i.kind] || nm.ew, 14), acak: Math.random().toString(36).slice(2, 5), urut: '' };
  const name = fillTpl(dr.nameTpl || '{tgl}_{jam}_{dompet}_{kategori}_{catatan}_{nominal}_{acak}', V) + '.jpg';
  const path = [nm[i.kind] || nm.ew]; if (dr.struct === 'bulan') path.push(y + '-' + mo);
  return { name, path, desc: [i.note, i.amount ? 'Rp' + i.amount : '', i.date].filter(Boolean).join(' · ') };
}
function wkind(snap, text, o) {
  const t = String(text || '').toLowerCase();
  if (o && o.jenis) { if (o.arah === 'masuk') return 'inc'; return o.jenis === 'transfer' ? 'ew' : 'rcp'; }
  if (/\bstruk\b/.test(t)) return 'rcp';
  if (/\b(gaji|bonus|thr|terima|dapat|masuk|pemasukan|income)\b/.test(t)) return 'inc';
  if (/\b(tunai|cash)\b/.test(t)) return 'cash';
  const wk = (snap.drive && snap.drive.wk) || {};
  for (const n in wk) if (t.includes(n)) return wk[n] === 'cash' ? 'cash' : 'ew';
  return 'ew';
}
function wnameIn(snap, text) { const t = String(text || '').toLowerCase(), wk = (snap.drive && snap.drive.wk) || {}; return Object.keys(wk).find((n) => t.includes(n)) || ''; }
async function driveUpload(dr, img, meta) {
  const r = await fetch(dr.url, { method: 'POST', headers: { 'content-type': 'text/plain;charset=utf-8' }, redirect: 'follow',
    body: JSON.stringify({ key: dr.key, root: dr.root || 'Transaksi_Raysdompet', rootId: dr.rootId || '', path: meta.path, name: meta.name, mime: img.mime, data: img.b64, desc: meta.desc }) });
  const j = await r.json().catch(() => ({}));
  if (!j.ok) throw new Error(j.error || 'Drive menolak (HTTP ' + r.status + ')');
  return { id: j.id, url: j.url, name: j.name, folder: j.folder };
}
function pAmt(s) {
  const m = String(s || '').toLowerCase().match(/(\d[\d.,]*)\s*(rb|ribu|k|jt|juta)?/);
  if (!m) return 0;
  const raw = m[1], suf = m[2]; let n;
  if (!suf && /^\d{1,3}([.,]\d{3})+$/.test(raw)) n = +raw.replace(/\D/g, '');
  else { n = parseFloat(raw.replace(',', '.')); if (suf) n *= /jt|juta/.test(suf) ? 1e6 : 1e3; }
  return Math.round(n) || 0;
}

const VOICE_PROMPT = 'Dengarkan rekaman suara berbahasa Indonesia ini tentang pencatatan keuangan. Tulis ulang ucapannya apa adanya. Tulis angka sebagai angka (contoh: "dua puluh lima ribu" menjadi "25000"). Balas JSON saja: {"transkrip":"..."}. Jika tidak ada ucapan yang jelas, isi transkrip dengan string kosong.';
async function onUpdate(env, u) {
  const cb = u.callback_query;
  if (cb) { await onCallback(env, cb); return; }
  const m = u.message;
  if (!m) return;
  if (String(m.chat.id) !== String(env.CHAT_ID)) {
    await note(env, { ev: 'chat-asing', ok: false, msg: 'Chat ID ' + m.chat.id + ' tidak sama dengan CHAT_ID di Worker' });
    await tg(env, 'sendMessage', { chat_id: m.chat.id, text: '⛔ Chat ID ini (' + m.chat.id + ') tidak sama dengan CHAT_ID di Worker. Jika ini chat Anda, ubah variabel CHAT_ID di Worker menjadi ' + m.chat.id + '.' }).catch(() => {});
    return;
  }
  const online = await appOnline(env);
  const doc = m.document && /^image\//.test(m.document.mime_type || '') ? m.document : null;
  if (m.photo || doc) {
    if (!env.GEMINI_KEY) { await note(env, { ev: 'foto', ok: false, msg: 'GEMINI_KEY belum diatur' }); await say(env, '🔑 GEMINI_KEY belum diatur di Worker.'); return; }
    if (doc && doc.file_size > 1500000) {
      await note(env, { ev: 'foto', ok: false, msg: 'file terlalu besar' });
      await say(env, '⚠️ Gambar terlalu besar. Kirim sebagai foto biasa (bukan sebagai file atau dokumen).');
      return;
    }
    const id = m.photo ? pickPhoto(m.photo).file_id : doc.file_id;
    const snapD = (await env.KV.get('snap', 'json')) || {}, dr = snapD.drive && snapD.drive.on && snapD.drive.url && snapD.drive.key ? snapD.drive : null;
    const capt = (m.caption || '').trim(), loc = new Date((m.date || Math.floor(Date.now() / 1000)) * 1000 + (snapD.tz == null ? 420 : snapD.tz) * 60000);
    const mDate = loc.toISOString().slice(0, 10), mTime = loc.toISOString().slice(11, 16).replace(':', '');
    const isProof = /^(#?bukti|nota)\b/i.test(capt), capAmt = pAmt(capt);
    if (dr && (isProof || capAmt > 0)) {
      try {
        const img = await tgImage(env, id), hint = capt.replace(/^(#?bukti|nota)\s*/i, '');
        const meta = proofMeta(dr, { date: mDate, time: mTime, cat: isProof ? 'Bukti' : 'Belanja', note: (isProof ? hint : hint.replace(/\d[\d.,]*\s*(rb|ribu|k|jt|juta)?/ig, '')).trim() || 'bukti', amount: isProof ? 0 : capAmt, kind: wkind(snapD, capt), wallet: wnameIn(snapD, capt) });
        const proof = await driveUpload(dr, img, meta);
        if (isProof) { await qadd(env, { kind: 'proof', proof, hint }); await say(env, `📎 Bukti tersimpan di Google Drive › ${esc(proof.folder || '')}: ${esc(proof.name)}\n${online ? 'Sedang dikaitkan ke transaksi…' : 'Dikaitkan ke transaksi saat aplikasi dibuka.'}`); }
        else { await qadd(env, { kind: 'text', text: capt, proof }); await say(env, `📥 Diterima. Akan diproses otomatis saat aplikasi dibuka.\n📎 Bukti tersimpan di Drive: ${esc(proof.name)}`); }
        await note(env, { ev: 'foto+drive', ok: true, msg: proof.name });
      } catch (e) {
        await note(env, { ev: 'foto+drive', ok: false, msg: e.message });
        await say(env, '⚠️ Gagal menyimpan bukti ke Google Drive: ' + esc(e.message));
      }
      return;
    }
    try {
      const o = await ocrFile(env, id);
      let proof = null;
      if (dr && +o.total > 0 && o._img) {
        try { proof = await driveUpload(dr, o._img, proofMeta(dr, { date: /^\d{4}-\d{2}-\d{2}$/.test(o.date || '') ? o.date : mDate, time: mTime, cat: o.category || 'Struk', note: o.merchant || o.penerima || o.berita || 'struk', amount: Math.round(+o.total), kind: wkind(snapD, '', o), wallet: String(o.sumber || '') })); }
        catch (e) { await say(env, '⚠️ Bukti gagal diunggah ke Drive: ' + esc(e.message)); }
      }
      if (+o.total > 0) await qadd(env, { kind: 'ocr', data: o, caption: m.caption || '', ...(proof ? { proof } : {}) });
      if (proof) await say(env, `📎 Bukti tersimpan di Drive › ${esc(proof.folder || '')}: ${esc(proof.name)}`);
      await say(env, sum(o) + (+o.total > 0 ? '\n' + (online ? 'Sedang dicatat…' : '📥 Akan dicatat otomatis saat aplikasi dibuka.') : ''));
      await note(env, { ev: 'foto', ok: +o.total > 0, msg: +o.total > 0 ? 'terbaca ' + rp(o.total) : 'gambar tidak terbaca sebagai struk' });
    } catch (e) {
      if (e.transient) {
        await env.KV.put('rq:' + id, JSON.stringify({ id, cap: m.caption || '', tries: 1 }), { expirationTtl: 7200 });
        await note(env, { ev: 'foto', ok: false, msg: 'Gemini sibuk, dijadwalkan ulang' });
        await say(env, '⏳ Gemini sedang sibuk. Foto ini saya simpan dan dicoba lagi otomatis (paling lama sekitar 30 menit). Anda juga bisa kirim ulang beberapa menit lagi.');
      } else {
        await note(env, { ev: 'foto', ok: false, msg: e.message });
        await say(env, '⚠️ Gagal membaca gambar: ' + esc(e.message));
      }
    }
    return;
  }
  if (m.voice || m.audio) {
    const f = m.voice || m.audio;
    if (!env.GEMINI_KEY) { await say(env, '🔑 GEMINI_KEY belum diisi di Worker.'); return; }
    if ((f.duration || 0) > 90 || (f.file_size || 0) > 4000000) { await say(env, 'Rekaman terlalu panjang. Kirim voice note di bawah 1 menit.'); return; }
    try {
      const img = await tgImage(env, f.file_id);
      const j = await gemini(env, [{ inlineData: { mimeType: f.mime_type || 'audio/ogg', data: img.b64 } }, { text: VOICE_PROMPT }]);
      const text = String((j && j.transkrip) || '').trim();
      if (!text) { await say(env, '🎤 Suaranya kurang jelas. Coba rekam ulang.'); return; }
      await say(env, '🎤 Terdengar: <i>' + esc(text) + '</i>');
      await note(env, { ev: 'suara', ok: true, msg: text.slice(0, 60) });
      return onUpdate(env, Object.assign({}, u, { message: Object.assign({}, m, { voice: undefined, audio: undefined, text }) }));
    } catch (e) {
      await note(env, { ev: 'suara', ok: false, msg: e.message });
      await say(env, '⚠️ Gagal membaca suara: ' + esc(e.message));
    }
    return;
  }
  if (m.text) {
    const cm = (m.text.trim().toLowerCase().replace(/^\//, '').replace(/@\w+/, '').match(/^(saldo|batas|pagi|ringkasan|tagihan)\b/) || [])[1];
    if (cm && !online) {
      const sn = await env.KV.get('snap', 'json'), t = sn && sn.cmds && sn.cmds[cm === 'ringkasan' ? 'pagi' : cm];
      if (t) { const age = (Date.now() - sn.at) / 864e5; await say(env, t + (age > 1.5 ? `\n\nℹ️ <i>Data terakhir disinkronkan ${Math.floor(age)} hari lalu.</i>` : '\n\n<i>Data per sinkron terakhir.</i>')); }
    }
    if (!online && !cm && (await recordOffline(env, m.text, u.update_id))) return;
    await qadd(env, { kind: 'text', text: m.text });
    if (!online) await say(env, '📥 Diterima. Akan diproses otomatis saat aplikasi dibuka.');
    await note(env, { ev: 'teks', ok: true, msg: online ? 'aplikasi online' : 'diantrekan' });
  }
}

// ---- jadwal (Cron): ringkasan pagi + pengingat dari snapshot terakhir ----
async function retryOcr(env) {
  const ks = await env.KV.list({ prefix: 'rq:' });
  for (const k of ks.keys) {
    const job = await env.KV.get(k.name, 'json');
    if (!job) continue;
    try {
      const o = await ocrFile(env, job.id);
      await env.KV.delete(k.name);
      if (+o.total > 0) await qadd(env, { kind: 'ocr', data: o, caption: job.cap || '' });
      const online = await appOnline(env);
      await say(env, '🔁 Percobaan ulang berhasil:\n' + sum(o) + (+o.total > 0 ? '\n' + (online ? 'Sedang dicatat…' : '📥 Akan dicatat otomatis saat aplikasi dibuka.') : ''));
      await note(env, { ev: 'foto (ulang)', ok: +o.total > 0, msg: +o.total > 0 ? 'terbaca ' + rp(o.total) : 'tidak terbaca sebagai struk' });
    } catch (e) {
      if (e.transient && job.tries < 3) { job.tries++; await env.KV.put(k.name, JSON.stringify(job), { expirationTtl: 7200 }); }
      else { await env.KV.delete(k.name); await say(env, '⚠️ Foto tidak bisa dibaca setelah dicoba ulang: ' + esc(e.message) + '\nKirim ulang fotonya, atau catat manual.'); }
    }
  }
}

async function cron(env) {
  try { await retryOcr(env); } catch (e) {}
  const snap = await env.KV.get('snap', 'json');
  if (!snap || !env.CHAT_ID) return;
  const ageD = (Date.now() - snap.at) / 864e5;
  if (ageD > 14) return;
  const now = new Date(Date.now() + (snap.tz == null ? 420 : snap.tz) * 60000);
  const day = now.toISOString().slice(0, 10);
  const hm = now.toISOString().slice(11, 16);
  const at = (snap.morning && snap.morning.at) || '07:00';
  const stale = ageD > 1.5 ? `\n\nℹ️ <i>Data terakhir disinkronkan ${Math.floor(ageD)} hari lalu. Buka aplikasi untuk memperbarui.</i>` : '';
  if (snap.morning && snap.morning.on && hm >= at && (await env.KV.get('mor')) !== day) {
    await env.KV.put('mor', day);
    await say(env, snap.morning.text + stale);
  }
  const cat = (snap.closing && snap.closing.at) || '21:30';
  if (snap.closing && snap.closing.on && hm >= cat && (await env.KV.get('clo')) !== day) {
    await env.KV.put('clo', day);
    await say(env, snap.closing.day === day ? snap.closing.text : '🌙 <b>Penutup hari</b>\nAplikasi belum disinkronkan hari ini, jadi rekap belum bisa dihitung. Buka aplikasi sekali untuk memperbarui.\n\n😴 Selamat istirahat!');
  }
  const rc = snap.recon, mo = day.slice(0, 7);
  if (rc && rc.on && rc.month === mo && Number(day.slice(8)) >= (rc.day || 1) && hm >= (rc.at || '09:00') && (await env.KV.get('rec')) !== mo) {
    await env.KV.put('rec', mo, { expirationTtl: 3456000 });
    await say(env, rc.text);
  }
  if (hm < at) return;
  const sent = (await env.KV.get('rem', 'json')) || {};
  if (sent.day !== day) { sent.day = day; sent.k = {}; }
  const lines = [];
  for (const r of snap.reminders || []) {
    const d = Math.round((Date.parse(r.due) - Date.parse(day)) / 864e5);
    if (d > (r.remind || 3) || d < -30 || sent.k[r.k]) continue;
    const w = d < 0 ? `terlambat ${-d} hari` : d === 0 ? 'jatuh tempo hari ini' : `${d} hari lagi`;
    const lab = r.t === 'bill' ? 'Tagihan' : r.t === 'hutang' ? 'Bayar hutang ke' : 'Tagih';
    lines.push(`• ${lab} ${esc(r.name)} ${rp(r.amount)}: ${w}`);
    sent.k[r.k] = 1;
  }
  if (lines.length) {
    await say(env, '⏰ <b>Pengingat</b>\n' + lines.join('\n') + stale);
    await env.KV.put('rem', JSON.stringify(sent), { expirationTtl: 172800 });
  }
}

export default {
  async fetch(req, env, ctx) {
    const p = new URL(req.url).pathname;
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (p === '/') return new Response('raysdompet x claude server mini: OK', { headers: CORS });

    // webhook Telegram (diamankan header rahasia)
    if (p === '/tg' && req.method === 'POST') {
      if (env.WEBHOOK_SECRET && req.headers.get('x-telegram-bot-api-secret-token') !== env.WEBHOOK_SECRET)
      {
        if (!(await env.KV.get('wh403'))) {
          await env.KV.put('wh403', '1', { expirationTtl: 300 });
          await note(env, { ev: 'webhook', ok: false, msg: 'ditolak 403: WEBHOOK_SECRET di Worker tidak sama dengan yang dipakai aplikasi saat Hubungkan' });
        }
        return new Response('forbidden', { status: 403 });
      }
      const upd = await req.json().catch(() => null);
      if (upd) ctx.waitUntil(onUpdate(env, upd).catch((e) => say(env, '⚠️ Server mini error: ' + esc(e.message))));
      return new Response('ok');
    }

    // endpoint untuk aplikasi
    if (!env.APP_KEY || req.headers.get('x-app-key') !== env.APP_KEY) return J({ error: 'unauthorized' }, 401);
    // sinkron antar perangkat (web dan APK): server hanya menyimpan data terenkripsi dari aplikasi
    if (p === '/sync') {
      const url = new URL(req.url), room = (url.searchParams.get('r') || '').replace(/[^a-f0-9]/g, '').slice(0, 64);
      if (room.length < 16) return J({ ok: false, error: 'kode ruang tidak valid' }, 400);
      const key = 'sync:' + room, cur = await env.KV.get(key, 'json'), rev = cur ? cur.rev : 0;
      if (req.method === 'GET') return J({ ok: true, rev, at: cur ? cur.at : 0, dev: cur ? cur.dev : '', blob: cur ? cur.blob : null });
      if (req.method === 'POST') {
        let b = {}; try { b = await req.json(); } catch (e) {}
        if ((b.expect | 0) !== rev) return J({ ok: false, conflict: true, rev, at: cur ? cur.at : 0, dev: cur ? cur.dev : '' }, 409);
        if (!b.blob || String(b.blob).length > 8000000) return J({ ok: false, error: 'data kosong atau terlalu besar' }, 413);
        await env.KV.put(key, JSON.stringify({ rev: rev + 1, at: Date.now(), dev: String(b.dev || '').slice(0, 40), blob: b.blob }));
        return J({ ok: true, rev: rev + 1 });
      }
      return J({ ok: false, error: 'metode tidak didukung' }, 405);
    }

    if (p === '/pending') {
      const s = +((await env.KV.get('seen')) || 0);
      if (Date.now() - s > 10 * 60 * 1000) await env.KV.put('seen', String(Date.now())); // hemat tulis KV
      return J({ ok: true, items: await qlist(env) });
    }
    if (p === '/ack' && req.method === 'POST') {
      const b = await req.json().catch(() => ({}));
      await Promise.all((b.ids || []).slice(0, 50).map((id) => env.KV.delete('q:' + id)));
      return J({ ok: true });
    }
    if (p === '/snapshot' && req.method === 'POST') {
      const b = await req.json().catch(() => null);
      if (b && b.led) { const has = new Set(b.led.has || []); for (const it of await qlist(env)) if (it.kind === 'tx' && it.tx && !has.has(it.tx.id)) ledApply(b.led, it.tx, 1); }
      if (b) await env.KV.put('snap', JSON.stringify(b));
      return J({ ok: !!b });
    }
    if (p === '/ocr' && req.method === 'POST') {
      const b = await req.json().catch(() => ({}));
      if (!env.GEMINI_KEY) return J({ ok: false, error: 'GEMINI_KEY belum diatur di Worker' });
      if (!b.image) return J({ ok: false, error: 'gambar kosong' });
      try {
        return J({ ok: true, data: await gemini(env, [{ inlineData: { mimeType: b.mime || 'image/jpeg', data: b.image } }, { text: PROMPT }]) });
      } catch (e) {
        return J({ ok: false, error: e.message });
      }
    }
    if (p === '/diag') {
      const out = {};
      out.telegram = await tg(env, 'getMe');
      out.webhook = await tg(env, 'getWebhookInfo');
      try {
        const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=5', { headers: { 'x-goog-api-key': env.GEMINI_KEY || '' } });
        const j = await r.json().catch(() => ({}));
        out.gemini = r.ok ? { ok: true, models: (j.models || []).length } : { ok: false, error: (j.error && j.error.message) || 'HTTP ' + r.status };
      } catch (e) { out.gemini = { ok: false, error: e.message }; }
      out.kv = !!env.KV;
      out.env = { BOT_TOKEN: !!env.BOT_TOKEN, CHAT_ID: !!env.CHAT_ID, GEMINI_KEY: !!env.GEMINI_KEY, APP_KEY: !!env.APP_KEY, WEBHOOK_SECRET: !!env.WEBHOOK_SECRET };
      out.last = env.KV ? await env.KV.get('last', 'json') : null;
      return J(out);
    }
    return J({ error: 'not found' }, 404);
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(cron(env));
  },
};
