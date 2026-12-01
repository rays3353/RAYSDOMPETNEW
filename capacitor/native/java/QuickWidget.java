package __PKG__;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.view.View;
import android.widget.RemoteViews;

/** Widget layar utama. Isi, warna, dan tombolnya diatur dari aplikasi (Pengaturan > Widget). */
public class QuickWidget extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) {
            manager.updateAppWidget(id, build(context));
        }
    }

    static RemoteViews build(Context c) {
        SharedPreferences sp = c.getSharedPreferences(RaysPlugin.PREFS, Context.MODE_PRIVATE);
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_quick);

        int bg = color(sp.getString("w_bg", ""), 0xFF6750A4);
        int fg = color(sp.getString("w_fg", ""), 0xFFFFFFFF);
        v.setInt(R.id.w_bg, "setColorFilter", bg);
        v.setInt(R.id.w_bg, "setImageAlpha", sp.getInt("w_alpha", 255));

        v.setTextViewText(R.id.w_title, sp.getString("w_l1t", "Batas aman harian"));
        v.setTextViewText(R.id.w_limit, sp.getString("w_l1v", "Buka aplikasi"));
        v.setTextViewText(R.id.w_time, sp.getString("w_time", ""));
        v.setTextColor(R.id.w_title, fg);
        v.setTextColor(R.id.w_limit, fg);
        v.setTextColor(R.id.w_time, fg);
        row(v, R.id.w_row2, R.id.w_l2t, R.id.w_l2v, sp.getString("w_l2t", ""), sp.getString("w_l2v", ""), fg);
        row(v, R.id.w_row3, R.id.w_l3t, R.id.w_l3v, sp.getString("w_l3t", ""), sp.getString("w_l3v", ""), fg);

        boolean q = sp.getBoolean("w_bQuick", true);
        boolean vo = sp.getBoolean("w_bVoice", true);
        boolean ca = sp.getBoolean("w_bCart", true);
        v.setViewVisibility(R.id.w_add, q ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.w_voice, vo ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.w_cart, ca ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.w_btns, (q || vo || ca) ? View.VISIBLE : View.GONE);
        v.setTextColor(R.id.w_add, fg);
        v.setTextColor(R.id.w_voice, fg);
        v.setTextColor(R.id.w_cart, fg);

        v.setOnClickPendingIntent(R.id.w_root, pi(c, "", 10));
        v.setOnClickPendingIntent(R.id.w_add, pi(c, "quick", 11));
        v.setOnClickPendingIntent(R.id.w_voice, pi(c, "voice", 12));
        v.setOnClickPendingIntent(R.id.w_cart, pi(c, "cart", 13));
        return v;
    }

    private static void row(RemoteViews v, int rowId, int tId, int vId, String t, String val, int fg) {
        boolean show = (t != null && t.length() > 0) || (val != null && val.length() > 0);
        v.setViewVisibility(rowId, show ? View.VISIBLE : View.GONE);
        v.setTextViewText(tId, t == null ? "" : t);
        v.setTextViewText(vId, val == null ? "" : val);
        v.setTextColor(tId, fg);
        v.setTextColor(vId, fg);
    }

    private static int color(String s, int def) {
        try {
            return Color.parseColor(s);
        } catch (Exception e) {
            return def;
        }
    }

    private static PendingIntent pi(Context c, String action, int code) {
        Intent i = new Intent(c, MainActivity.class);
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        if (action != null && action.length() > 0) i.putExtra("rays_action", action);
        return PendingIntent.getActivity(c, code, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void refresh(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        int[] ids = m.getAppWidgetIds(new ComponentName(c, QuickWidget.class));
        for (int id : ids) {
            m.updateAppWidget(id, build(c));
        }
    }
}
