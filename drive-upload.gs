// raysdompet: penerima bukti foto ke Google Drive
// 1) Ganti KUNCI di bawah dengan kata sandi buatan Anda (sama dengan yang diisi di aplikasi).
// 2) Jalankan fungsi izin() sekali dan setujui akses Drive.
// 3) Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone > Deploy. Salin URL /exec.
const KUNCI = 'GANTI_DENGAN_KUNCI_RAHASIA_ANDA';

function izin() { DriveApp.getRootFolder(); }

function doGet() { return out_({ ok: true, info: 'raysdompet drive uploader aktif' }); }

function doPost(e) {
  try {
    const b = JSON.parse(e.postData.contents);
    if (!KUNCI || b.key !== KUNCI) return out_({ ok: false, error: 'kunci salah' });
    // folder utama: pakai ID folder yang Anda tentukan, atau buat/ambil folder bernama root di Drive Anda
    let folder = b.rootId ? DriveApp.getFolderById(b.rootId) : sub_(DriveApp.getRootFolder(), b.root || 'Transaksi_Raysdompet');
    if (b.action === 'ping') {
      (b.folders || []).forEach(function (n) { sub_(folder, n); });
      return out_({ ok: true, pong: true, folder: folder.getName(), id: folder.getId(), url: folder.getUrl() });
    }
    (b.path || []).forEach(function (p) { folder = sub_(folder, p); });
    const blob = Utilities.newBlob(Utilities.base64Decode(b.data), b.mime || 'image/jpeg', b.name || 'bukti.jpg');
    const file = folder.createFile(blob);
    if (b.desc) file.setDescription(b.desc);
    return out_({ ok: true, id: file.getId(), url: file.getUrl(), name: file.getName(), folder: folder.getName() });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  }
}

function sub_(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
