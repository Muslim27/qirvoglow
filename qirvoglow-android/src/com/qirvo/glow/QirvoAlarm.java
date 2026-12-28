package com.qirvo.glow;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.Calendar;
import java.util.TimeZone;

/** Stores the user's alarms and schedules the next ring of each with AlarmManager. */
public final class QirvoAlarm {
    private QirvoAlarm() {}
    static final String PREFS = "qirvo_alarms";
    static final String EXTRA_ID = "alarm_id";
    static final String SNOOZE_PREFIX = "snooze:";
    static final String TEST_ID = "test";
    static final String TEST_PREFIX = "test:";
    private static final String[] PRAYERS = {"fajr", "dhuhr", "asr", "maghrib", "isha"};

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static JSONObject config(Context c) {
        try { return new JSONObject(prefs(c).getString("config", "{}")); }
        catch (Exception e) { return new JSONObject(); }
    }

    static void save(Context c, String json) {
        cancelAll(c);
        prefs(c).edit().putString("config", json == null ? "{}" : json).commit();
        scheduleAll(c);
    }

    /** Alarm by id; a snoozed or test ring falls back to its source or a plain alarm. */
    static JSONObject find(Context c, String id) {
        if (id != null && id.startsWith(SNOOZE_PREFIX)) id = id.substring(SNOOZE_PREFIX.length());
        if (id != null && id.startsWith(TEST_PREFIX)) id = id.substring(TEST_PREFIX.length());
        JSONArray list = config(c).optJSONArray("alarms");
        if (list != null) {
            for (int i = 0; i < list.length(); i++) {
                JSONObject a = list.optJSONObject(i);
                if (a != null && a.optString("id").equals(id)) return a;
            }
        }
        return new JSONObject();
    }

    private static PendingIntent ringIntent(Context c, String id) {
        Intent i = new Intent(c, AlarmReceiver.class);
        i.setAction("com.qirvo.glow.ALARM." + id);
        i.putExtra(EXTRA_ID, id);
        return PendingIntent.getBroadcast(c, id.hashCode(), i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static boolean canExact(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        return Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms();
    }

    static void setExact(Context c, String id, long at) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent pi = ringIntent(c, id);
        PendingIntent show = PendingIntent.getActivity(c, 1, new Intent(c, MainActivity.class),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        try {
            if (canExact(c)) am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, show), pi);
            else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        } catch (SecurityException e) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        }
    }

    static void cancelAll(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        JSONArray list = config(c).optJSONArray("alarms");
        if (list == null) return;
        for (int i = 0; i < list.length(); i++) {
            JSONObject a = list.optJSONObject(i);
            if (a != null) am.cancel(ringIntent(c, a.optString("id")));
        }
    }

    static void scheduleAll(Context c) {
        try {
            JSONObject cfg = config(c);
            JSONArray list = cfg.optJSONArray("alarms");
            if (list == null) return;
            long after = System.currentTimeMillis() + 20000L;
            for (int i = 0; i < list.length(); i++) {
                JSONObject a = list.optJSONObject(i);
                if (a == null || !a.optBoolean("enabled")) continue;
                long at = next(cfg, a, after);
                if (at > 0) setExact(c, a.optString("id"), at);
            }
        } catch (Exception ignored) {}
    }

    private static boolean onDay(JSONArray days, int day) {
        if (days == null || days.length() == 0) return true;
        for (int i = 0; i < days.length(); i++) if (days.optInt(i, -1) == day) return true;
        return false;
    }

    /** First ring strictly after {@code after}, or -1. */
    static long next(JSONObject cfg, JSONObject a, long after) {
        for (int d = -1; d <= 8; d++) {
            Calendar day = Calendar.getInstance();
            day.add(Calendar.DAY_OF_MONTH, d);
            if (!onDay(a.optJSONArray("days"), day.get(Calendar.DAY_OF_WEEK) - 1)) continue;
            long at;
            if ("prayer".equals(a.optString("type"))) {
                int p = -1;
                for (int k = 0; k < PRAYERS.length; k++) if (PRAYERS[k].equals(a.optString("prayer"))) p = k;
                if (p < 0 || !cfg.has("lat")) return -1;
                Calendar noon = (Calendar) day.clone();
                noon.set(Calendar.HOUR_OF_DAY, 12);
                double tz = cfg.isNull("tz")
                        ? TimeZone.getDefault().getOffset(noon.getTimeInMillis()) / 3600000.0
                        : cfg.optDouble("tz");
                double hours = PrayerCalc.timesFor(day, cfg.optDouble("lat"), cfg.optDouble("lng"), tz,
                        cfg.optString("method", "Karachi"), cfg.optBoolean("hanafi"))[p];
                Calendar utc = Calendar.getInstance(TimeZone.getTimeZone("UTC"));
                utc.clear();
                utc.set(day.get(Calendar.YEAR), day.get(Calendar.MONTH), day.get(Calendar.DAY_OF_MONTH));
                at = utc.getTimeInMillis() + Math.round((hours - tz) * 60) * 60000L
                        + a.optInt("offset") * 60000L;
            } else {
                String[] hm = a.optString("time", "05:00").split(":");
                Calendar t = (Calendar) day.clone();
                try {
                    t.set(Calendar.HOUR_OF_DAY, Integer.parseInt(hm[0]));
                    t.set(Calendar.MINUTE, Integer.parseInt(hm[1]));
                } catch (Exception e) { return -1; }
                t.set(Calendar.SECOND, 0);
                t.set(Calendar.MILLISECOND, 0);
                at = t.getTimeInMillis();
            }
            if (at > after) return at;
        }
        return -1;
    }
}
