package __PKG__;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

/** Widget layar utama: sisa batas harian dan tombol catat cepat. */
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
        v.setTextViewText(R.id.w_title, sp.getString("w_title", "Batas aman harian"));
        v.setTextViewText(R.id.w_limit, sp.getString("w_limit", "Buka aplikasi"));
        v.setTextViewText(R.id.w_spent, sp.getString("w_spent", ""));
        v.setTextViewText(R.id.w_time, sp.getString("w_time", ""));
        v.setOnClickPendingIntent(R.id.w_root, pi(c, "", 10));
        v.setOnClickPendingIntent(R.id.w_add, pi(c, "quick", 11));
        v.setOnClickPendingIntent(R.id.w_voice, pi(c, "voice", 12));
        v.setOnClickPendingIntent(R.id.w_cart, pi(c, "cart", 13));
        return v;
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
