package com.jeroglificos834.app;

import android.content.Context;
import android.content.SharedPreferences;
import java.util.Objects;

/** What the widget needs to know about the player. Never includes an answer. */
final class DailyState {

    /** Edition the result belongs to, as yyyy-MM-dd. */
    final String day;
    /** playing, won or lost. */
    final String status;
    final int tries;
    final int streak;
    /** Last edition won, which tells whether the streak is still alive. */
    final String lastWin;

    DailyState(String day, String status, int tries, int streak, String lastWin) {
        this.day = day;
        this.status = status;
        this.tries = tries;
        this.streak = streak;
        this.lastWin = lastWin;
    }

    private static SharedPreferences store(Context context) {
        return context.getSharedPreferences("daily", Context.MODE_PRIVATE);
    }

    static DailyState load(Context context) {
        SharedPreferences p = store(context);
        return new DailyState(
            p.getString("day", ""),
            p.getString("status", "playing"),
            p.getInt("tries", 0),
            p.getInt("streak", 0),
            p.getString("lastWin", null)
        );
    }

    /** Whether anything changed. */
    boolean save(Context context) {
        DailyState old = load(context);
        if (
            old.day.equals(day) &&
            old.status.equals(status) &&
            old.tries == tries &&
            old.streak == streak &&
            Objects.equals(old.lastWin, lastWin)
        ) return false;
        store(context)
            .edit()
            .putString("day", day)
            .putString("status", status)
            .putInt("tries", tries)
            .putInt("streak", streak)
            .putString("lastWin", lastWin)
            .apply();
        return true;
    }
}
