// Menyalin berkas web ke capacitor/www sebelum "cap sync"
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..'), out = path.join(__dirname, '..', 'www');
const files = ['index.html', 'sw.js', 'manifest.json', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'og-image.png', 'privacy.html'];
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
files.forEach((f) => fs.copyFileSync(path.join(root, f), path.join(out, f)));
console.log('www siap:', files.length, 'berkas');
