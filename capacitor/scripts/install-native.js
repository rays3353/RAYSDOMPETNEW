// Memasang fitur native (widget, pintasan, pembaca notifikasi) ke proyek Android hasil "npx cap add android".
// Aman dijalankan berulang kali.
const fs = require('fs'), path = require('path');
const cap = path.join(__dirname, '..');
const cfg = JSON.parse(fs.readFileSync(path.join(cap, 'capacitor.config.json'), 'utf8'));
const pkg = cfg.appId;
const main = path.join(cap, 'android', 'app', 'src', 'main');
if (!fs.existsSync(main)) { console.error('Folder android belum ada. Jalankan dulu: npx cap add android'); process.exit(1); }
const src = path.join(cap, 'native');
const sub = (s) => s.replace(/__PKG__/g, pkg);

// 1) berkas Java
const javaDir = path.join(main, 'java', ...pkg.split('.'));
fs.mkdirSync(javaDir, { recursive: true });
for (const f of fs.readdirSync(path.join(src, 'java'))) {
  fs.writeFileSync(path.join(javaDir, f), sub(fs.readFileSync(path.join(src, 'java', f), 'utf8')));
}
// 2) sumber daya (layout, drawable, xml, values)
function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, e.name), b = path.join(to, e.name);
    if (e.isDirectory()) copyDir(a, b); else fs.writeFileSync(b, sub(fs.readFileSync(a, 'utf8')));
  }
}
copyDir(path.join(src, 'res'), path.join(main, 'res'));

// 3) AndroidManifest
const mfPath = path.join(main, 'AndroidManifest.xml');
let mf = fs.readFileSync(mfPath, 'utf8');
if (!mf.includes('.QuickWidget')) {
  mf = mf.replace('</application>', `
        <receiver android:name=".QuickWidget" android:exported="false">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/quick_widget_info" />
        </receiver>
        <service android:name=".NotifListener" android:label="raysdompet" android:exported="true"
            android:permission="android.permission.BIND_NOTIFICATION_LISTENER_SERVICE">
            <intent-filter>
                <action android:name="android.service.notification.NotificationListenerService" />
            </intent-filter>
        </service>
    </application>`);
}
if (!mf.includes('android.app.shortcuts')) {
  mf = mf.replace('</activity>', '    <meta-data android:name="android.app.shortcuts" android:resource="@xml/shortcuts" />\n        </activity>');
}
if (!mf.includes('android.intent.action.SEND')) {
  mf = mf.replace('</activity>', `    <intent-filter>
                <action android:name="android.intent.action.SEND" />
                <category android:name="android.intent.category.DEFAULT" />
                <data android:mimeType="image/*" />
            </intent-filter>
            <intent-filter>
                <action android:name="android.intent.action.SEND" />
                <category android:name="android.intent.category.DEFAULT" />
                <data android:mimeType="text/plain" />
            </intent-filter>
        </activity>`);
}
for (const p of ['INTERNET', 'CAMERA', 'RECORD_AUDIO', 'ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION']) {
  if (!mf.includes('android.permission.' + p)) mf = mf.replace('</manifest>', `    <uses-permission android:name="android.permission.${p}" />\n</manifest>`);
}
fs.writeFileSync(mfPath, mf);
console.log('Fitur native terpasang untuk paket', pkg, '. Lanjutkan: npm run sync');
