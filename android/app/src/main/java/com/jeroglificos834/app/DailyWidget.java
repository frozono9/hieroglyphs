package com.jeroglificos834.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.View;
import android.widget.RemoteViews;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.ZonedDateTime;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Today's question and drawing on the home screen. It changes at 8:34 without opening the app. */
public class DailyWidget extends AppWidgetProvider {

    private static final String NEW_DAY = "com.jeroglificos834.app.NEW_DAY";
    private static final int WIDE = 230;

    static void refresh(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, DailyWidget.class));
        if (ids.length == 0) return;
        draw(context, manager, ids);
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        // Not to the second, so it needs no special permission. Android also redraws it on
        // its own every so often (updatePeriodMillis), in case this is missed.
        alarms.setWindow(AlarmManager.RTC, Edition.next(ZonedDateTime.now()).toInstant().toEpochMilli(), 10 * 60_000, newDay(context));
    }

    private static PendingIntent newDay(Context context) {
        Intent intent = new Intent(context, DailyWidget.class).setAction(NEW_DAY);
        return PendingIntent.getBroadcast(context, 0, intent, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        String action = String.valueOf(intent.getAction());
        // The clock or the time zone changed, or the app was updated.
        if (
            action.equals(NEW_DAY) ||
            action.equals(Intent.ACTION_TIME_CHANGED) ||
            action.equals(Intent.ACTION_TIMEZONE_CHANGED) ||
            action.equals(Intent.ACTION_MY_PACKAGE_REPLACED)
        ) refresh(context);
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        refresh(context);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int id, Bundle options) {
        draw(context, manager, new int[] { id });
    }

    @Override
    public void onDisabled(Context context) {
        context.getSystemService(AlarmManager.class).cancel(newDay(context));
    }

    /* ---------- Drawing ---------- */
    private static void draw(Context context, AppWidgetManager manager, int[] ids) {
        try {
            JSONArray puzzles = new JSONArray(read(context));
            LocalDate edition = Edition.at(ZonedDateTime.now());
            JSONObject puzzle = puzzles.getJSONObject(Edition.number(edition) % puzzles.length());
            for (int id : ids) {
                // Portrait phones give the smallest width here, before any padding.
                int width = manager.getAppWidgetOptions(id).getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0);
                manager.updateAppWidget(id, card(context, puzzle, edition, width >= WIDE));
            }
        } catch (IOException | JSONException error) {
            // The layouts already say «Abre Jeroglíficos» by default.
        }
    }

    private static RemoteViews card(Context context, JSONObject puzzle, LocalDate edition, boolean wide) throws JSONException {
        RemoteViews views = new RemoteViews(context.getPackageName(), wide ? R.layout.widget_wide : R.layout.widget_small);
        String clue = puzzle.getString("clue");
        views.setTextViewText(R.id.clue, clue);
        views.setTextViewTextSize(R.id.clue, TypedValue.COMPLEX_UNIT_SP, wide ? (clue.length() > 72 ? 14 : 16) : clue.length() > 72 ? 11 : clue.length() > 48 ? 12 : 14);
        float unit = context.getResources().getDisplayMetrics().density * (wide ? 72 : 58);
        views.setImageViewBitmap(R.id.rebus, RebusDrawing.draw(context, puzzle.getJSONObject("scene"), unit));
        views.setContentDescription(R.id.rebus, puzzle.optString("alt"));

        DailyState state = DailyState.load(context);
        String today = edition.toString(), note = "", spoken = "";
        int color = R.color.widget_sub;
        if (state.day.equals(today) && state.status.equals("won")) {
            note = "✓ " + state.tries + "/6";
            spoken = "Acertado en " + state.tries;
            color = R.color.widget_won;
        } else if (state.day.equals(today) && state.status.equals("lost")) {
            note = spoken = "Hecho";
        } else if (state.streak > 1 && (today.equals(state.lastWin) || edition.minusDays(1).toString().equals(state.lastWin))) {
            note = "🔥 " + state.streak;
            spoken = "Racha de " + state.streak + " días";
        }
        views.setTextViewText(R.id.result, note);
        views.setContentDescription(R.id.result, spoken);
        views.setTextColor(R.id.result, context.getColor(color));
        views.setViewVisibility(R.id.result, note.isEmpty() ? View.GONE : View.VISIBLE);

        Intent open = new Intent(Intent.ACTION_VIEW, Uri.parse("jeroglificos://hoy"), context, MainActivity.class);
        views.setOnClickPendingIntent(R.id.card, PendingIntent.getActivity(context, 0, open, PendingIntent.FLAG_IMMUTABLE));
        return views;
    }

    private static String read(Context context) throws IOException {
        try (InputStream in = context.getAssets().open("daily.json"); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[16384];
            for (int n; (n = in.read(buffer)) > 0; ) out.write(buffer, 0, n);
            return out.toString(StandardCharsets.UTF_8.name());
        }
    }
}
