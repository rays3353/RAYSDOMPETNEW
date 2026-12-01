package __PKG__;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.provider.Settings;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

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
}
