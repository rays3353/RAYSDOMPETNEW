package __PKG__;

import android.app.Notification;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import java.util.Locale;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Membaca notifikasi HANYA dari aplikasi yang dipilih pengguna dan hanya yang memuat nominal Rp.
 * Notifikasi berisi OTP, kode, atau kata sandi diabaikan. Hasilnya menunggu di antrean sampai aplikasi mengambilnya.
 */
public class NotifListener extends NotificationListenerService {
    private static final Pattern MONEY = Pattern.compile("(rp|idr)\\s?\\.?\\s?[0-9]");
    private static final String[] BLOCK = {"otp", "kode verifikasi", "kode rahasia", "jangan berikan", "password", "kata sandi", "pin anda"};

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        try {
            if (sbn == null) return;
            String pkg = sbn.getPackageName();
            if (pkg == null || pkg.equals(getPackageName())) return;
            Notification n = sbn.getNotification();
            if (n == null) return;
            if ((n.flags & Notification.FLAG_GROUP_SUMMARY) != 0) return;
            Bundle ex = n.extras;
            if (ex == null) return;
            CharSequence t = ex.getCharSequence(Notification.EXTRA_TITLE);
            CharSequence x = ex.getCharSequence(Notification.EXTRA_BIG_TEXT);
            if (x == null) x = ex.getCharSequence(Notification.EXTRA_TEXT);
            String title = t == null ? "" : t.toString();
            String text = x == null ? "" : x.toString();
            String low = (title + " " + text).toLowerCase(Locale.ROOT);
            for (String b : BLOCK) {
                if (low.contains(b)) return;
            }
            if (!MONEY.matcher(low).find()) return;
            SharedPreferences sp = getSharedPreferences(RaysPlugin.PREFS, MODE_PRIVATE);
            boolean allowed = sp.getString("n_pkgs", "[]").contains("\"" + pkg + "\"");
            boolean learn = System.currentTimeMillis() < sp.getLong("n_learn_until", 0L);
            if (allowed) {
                enqueue(sp, pkg, title, text, sbn.getPostTime());
            } else if (learn) {
                learned(sp, pkg);
            }
        } catch (Exception ignored) {
            // jangan sampai layanan berhenti karena satu notifikasi bermasalah
        }
    }

    private void enqueue(SharedPreferences sp, String pkg, String title, String text, long time) throws Exception {
        String sig = pkg + "|" + title + "|" + text;
        long now = System.currentTimeMillis();
        if (sig.equals(sp.getString("n_lastsig", "")) && now - sp.getLong("n_lasttime", 0L) < 120000L) return;
        JSONArray q = new JSONArray(sp.getString("n_queue", "[]"));
        JSONObject o = new JSONObject();
        o.put("pkg", pkg);
        o.put("title", title);
        o.put("text", text);
        o.put("time", time);
        q.put(o);
        JSONArray cut = new JSONArray();
        for (int i = Math.max(0, q.length() - 50); i < q.length(); i++) {
            cut.put(q.get(i));
        }
        sp.edit().putString("n_queue", cut.toString()).putString("n_lastsig", sig).putLong("n_lasttime", now).apply();
    }

    private void learned(SharedPreferences sp, String pkg) throws Exception {
        JSONArray a = new JSONArray(sp.getString("n_learned", "[]"));
        for (int i = 0; i < a.length(); i++) {
            if (pkg.equals(a.getJSONObject(i).optString("pkg"))) return;
        }
        String label = pkg;
        try {
            PackageManager pm = getPackageManager();
            label = pm.getApplicationLabel(pm.getApplicationInfo(pkg, 0)).toString();
        } catch (Exception ignored) {
            // nama aplikasi tidak terbaca: pakai nama paket
        }
        JSONObject o = new JSONObject();
        o.put("pkg", pkg);
        o.put("label", label);
        a.put(o);
        sp.edit().putString("n_learned", a.toString()).apply();
    }
}
