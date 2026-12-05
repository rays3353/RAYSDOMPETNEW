package __PKG__;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.provider.Settings;
import android.util.Base64;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.ArrayList;

/** Jembatan antara aplikasi web dan fitur native: widget, pintasan, dan pembaca notifikasi. */
@CapacitorPlugin(name = "RaysNative")
public class RaysPlugin extends Plugin {
    static final String PREFS = "rays";

    private SharedPreferences sp() {
        return getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    /** Menyimpan isi, warna, dan tombol widget (diatur dari aplikasi) lalu menyegarkannya. */
    @PluginMethod
    public void setWidgetData(PluginCall call) {
        SharedPreferences.Editor e = sp().edit();
        String[] keys = {"l1t", "l1v", "l2t", "l2v", "l3t", "l3v", "time", "bg", "fg"};
        for (String k : keys) {
            e.putString("w_" + k, call.getString(k, ""));
        }
        Integer alpha = call.getInt("alpha", 255);
        e.putInt("w_alpha", alpha == null ? 255 : alpha);
        e.putBoolean("w_bQuick", call.getBoolean("bQuick", true));
        e.putBoolean("w_bVoice", call.getBoolean("bVoice", true));
        e.putBoolean("w_bCart", call.getBoolean("bCart", true));
        e.apply();
        QuickWidget.refresh(getContext());
        call.resolve();
    }

    /** Aksi dari widget atau pintasan yang membuka aplikasi (quick, voice, cart). */
    @PluginMethod
    public void getLaunchAction(PluginCall call) {
        JSObject o = new JSObject();
        Intent it = getActivity() != null ? getActivity().getIntent() : null;
        String a = it != null ? it.getStringExtra("rays_action") : null;
        if (a != null) it.removeExtra("rays_action");
        o.put("action", a == null ? "" : a);
        call.resolve(o);
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        if (intent == null) return;
        String a = intent.getStringExtra("rays_action");
        if (a != null) {
            intent.removeExtra("rays_action");
            JSObject o = new JSObject();
            o.put("action", a);
            notifyListeners("launchAction", o, true);
        }
        JSObject s = readShared(intent);
        if (s != null) {
            intent.setAction(Intent.ACTION_MAIN);
            notifyListeners("shared", s, true);
        }
    }

    @PluginMethod
    public void notifAccess(PluginCall call) {
        String flat = Settings.Secure.getString(getContext().getContentResolver(), "enabled_notification_listeners");
        boolean on = flat != null && flat.contains(getContext().getPackageName());
        JSObject o = new JSObject();
        o.put("enabled", on);
        call.resolve(o);
    }

    @PluginMethod
    public void openNotifSettings(PluginCall call) {
        Intent i = new Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS");
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(i);
        call.resolve();
    }

    /** Daftar paket yang boleh dibaca, dan mode belajar (menit) untuk menampung nama paket baru. */
    @PluginMethod
    public void setNotifConfig(PluginCall call) {
        JSArray pk = call.getArray("packages");
        SharedPreferences.Editor e = sp().edit();
        e.putString("n_pkgs", pk == null ? "[]" : pk.toString());
        if (call.hasOption("learnMinutes")) {
            Integer mins = call.getInt("learnMinutes", 0);
            long until = (mins != null && mins > 0) ? System.currentTimeMillis() + mins * 60000L : 0L;
            e.putLong("n_learn_until", until);
            if (until > 0) e.putString("n_learned", "[]");
        }
        e.apply();
        call.resolve();
    }

    /** Mengambil lalu mengosongkan antrean notifikasi. Teks mentah tidak disimpan setelah diambil. */
    @PluginMethod
    public void drainNotifs(PluginCall call) {
        SharedPreferences s = sp();
        String q = s.getString("n_queue", "[]");
        String learned = s.getString("n_learned", "[]");
        s.edit().putString("n_queue", "[]").apply();
        JSObject o = new JSObject();
        try {
            o.put("items", new JSArray(q));
        } catch (Exception ex) {
            o.put("items", new JSArray());
        }
        try {
            o.put("learned", new JSArray(learned));
        } catch (Exception ex) {
            o.put("learned", new JSArray());
        }
        call.resolve(o);
    }
    /** Membaca teks dan gambar dari menu Bagikan Android (gambar maksimal 3 berkas, 8 MB per berkas). */
    private JSObject readShared(Intent it) {
        if (it == null) return null;
        String action = it.getAction();
        if (!Intent.ACTION_SEND.equals(action) && !Intent.ACTION_SEND_MULTIPLE.equals(action)) return null;
        JSObject o = new JSObject();
        String text = it.getStringExtra(Intent.EXTRA_TEXT);
        String subject = it.getStringExtra(Intent.EXTRA_SUBJECT);
        o.put("text", text == null ? "" : text);
        o.put("subject", subject == null ? "" : subject);
        ArrayList<Uri> uris = new ArrayList<Uri>();
        if (Intent.ACTION_SEND.equals(action)) {
            Uri u = (Uri) it.getParcelableExtra(Intent.EXTRA_STREAM);
            if (u != null) uris.add(u);
        } else {
            ArrayList<Uri> l = it.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
            if (l != null) uris.addAll(l);
        }
        JSArray imgs = new JSArray();
        for (Uri u : uris) {
            if (imgs.length() >= 3) break;
            try {
                String mime = getContext().getContentResolver().getType(u);
                if (mime == null || !mime.startsWith("image/")) continue;
                InputStream in = getContext().getContentResolver().openInputStream(u);
                if (in == null) continue;
                ByteArrayOutputStream bo = new ByteArrayOutputStream();
                byte[] buf = new byte[8192];
                int n;
                int total = 0;
                while ((n = in.read(buf)) > 0) {
                    bo.write(buf, 0, n);
                    total += n;
                    if (total > 8000000) break;
                }
                in.close();
                if (total > 8000000) continue;
                JSObject f = new JSObject();
                f.put("mime", mime);
                f.put("data", Base64.encodeToString(bo.toByteArray(), Base64.NO_WRAP));
                imgs.put(f);
            } catch (Exception ignored) {
                // berkas tidak terbaca: lewati
            }
        }
        o.put("images", imgs);
        return o;
    }

    @PluginMethod
    public void getShared(PluginCall call) {
        Intent it = getActivity() != null ? getActivity().getIntent() : null;
        JSObject o = readShared(it);
        if (o != null) {
            it.setAction(Intent.ACTION_MAIN);
            it.removeExtra(Intent.EXTRA_STREAM);
            it.removeExtra(Intent.EXTRA_TEXT);
        }
        call.resolve(o != null ? o : new JSObject());
    }
}
