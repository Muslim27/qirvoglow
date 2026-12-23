package com.qirvo.glow;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.AudioManager;

/**
 * Automatic prayer-time silence.
 *
 * The toggle itself never silences the phone immediately. PrayerLockService
 * calls update() on every tick with whether the automatic prayer window is
 * active. We enter Android's alarms-only Do Not Disturb for that window and
 * restore the exact interruption filter / ringer mode that existed before.
 *
 * State is persisted before changing the phone. A restore alarm is also set
 * for the window end, so a killed service or reboot cannot leave QirvoGlow's
 * DND on indefinitely. If the user had already silenced the phone, that
 * previous state is restored (i.e. it stays silent).
 */
final class PrayerSilent {
    static final String ACTION_RESTORE = "com.qirvo.glow.RESTORE_PRAYER_SILENT";
    private static final int RESTORE_REQUEST = 5601;

    private PrayerSilent() {}

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("qirvoglow", Context.MODE_PRIVATE);
    }

    static boolean isApplied(Context c) {
        return prefs(c).getBoolean("dnd_applied", false);
    }

    static long appliedUntil(Context c) {
        return prefs(c).getLong("dnd_until", 0L);
    }

    /** Called by the lock service tick. prayerActive is the auto window only. */
    static synchronized void update(Context c, boolean prayerActive, long windowEndMs) {
        SharedPreferences p = prefs(c);
        boolean enabled = p.getBoolean("lock_dnd", false);
        if (enabled && prayerActive) {
            long until = windowEndMs > System.currentTimeMillis()
                    ? windowEndMs : System.currentTimeMillis() + 60_000L;
            apply(c, until);
        } else if (isApplied(c)) {
            restore(c, true);
        }
    }

    static synchronized void apply(Context c, long untilMs) {
        SharedPreferences p = prefs(c);
        NotificationManager nm = (NotificationManager)
                c.getSystemService(Context.NOTIFICATION_SERVICE);
        AudioManager am = (AudioManager) c.getSystemService(Context.AUDIO_SERVICE);
        if (nm == null || am == null) return;

        if (!isApplied(c)) {
            // Persist the user's own state BEFORE touching anything. commit()
            // (not apply()) so a process kill right after cannot lose it.
            p.edit()
                    .putBoolean("dnd_applied", true)
                    .putInt("dnd_prev_filter", nm.getCurrentInterruptionFilter())
                    .putInt("dnd_prev_ringer", am.getRingerMode())
                    .putLong("dnd_until", untilMs)
                    .commit();
        } else if (untilMs > appliedUntil(c)) {
            p.edit().putLong("dnd_until", untilMs).commit();
        }
        scheduleRestore(c, Math.max(untilMs, appliedUntil(c)));

        try {
            if (nm.isNotificationPolicyAccessGranted()) {
                int current = nm.getCurrentInterruptionFilter();
                // ALARMS = calls/messages/notifications make no sound or
                // vibration; alarms are still allowed. NONE is stricter and
                // may be the user's own choice, so do not weaken it.
                if (current != NotificationManager.INTERRUPTION_FILTER_ALARMS
                        && current != NotificationManager.INTERRUPTION_FILTER_NONE) {
                    nm.setInterruptionFilter(
                            NotificationManager.INTERRUPTION_FILTER_ALARMS);
                }
                return;
            }
        } catch (Exception ignored) {}

        // Fallback when DND access has not been granted. Some Android/OEM
        // builds reject this without policy access; that is handled by the
        // permission prompt in the UI, never by crashing.
        try {
            if (am.getRingerMode() != AudioManager.RINGER_MODE_SILENT) {
                am.setRingerMode(AudioManager.RINGER_MODE_SILENT);
            }
        } catch (Exception ignored) {}
    }

    /**
     * Restore the pre-prayer state. Returns false only when Android refuses
     * (usually policy access was revoked); persisted state is then kept so a
     * later tick/alarm can retry instead of forgetting what to restore.
     */
    static synchronized boolean restore(Context c, boolean clearAlarm) {
        SharedPreferences p = prefs(c);
        if (!isApplied(c)) {
            if (clearAlarm) cancelRestore(c);
            return true;
        }
        NotificationManager nm = (NotificationManager)
                c.getSystemService(Context.NOTIFICATION_SERVICE);
        AudioManager am = (AudioManager) c.getSystemService(Context.AUDIO_SERVICE);
        if (nm == null || am == null) return false;

        int prevFilter = p.getInt("dnd_prev_filter",
                NotificationManager.INTERRUPTION_FILTER_ALL);
        int prevRinger = p.getInt("dnd_prev_ringer", AudioManager.RINGER_MODE_NORMAL);
        boolean ok = true;
        try {
            int current = nm.getCurrentInterruptionFilter();
            // Only undo our alarms-only state. If the user deliberately chose
            // total silence (NONE) during prayer, leave their choice alone.
            if (current == NotificationManager.INTERRUPTION_FILTER_ALARMS
                    && prevFilter != NotificationManager.INTERRUPTION_FILTER_ALARMS) {
                if (nm.isNotificationPolicyAccessGranted()) {
                    nm.setInterruptionFilter(prevFilter);
                } else {
                    ok = false;
                }
            }
        } catch (Exception e) {
            ok = false;
        }
        try {
            // Restore ringer only if it is still silent and it was not silent
            // before prayer. This also covers the no-policy fallback path.
            if (ok && am.getRingerMode() == AudioManager.RINGER_MODE_SILENT
                    && prevRinger != AudioManager.RINGER_MODE_SILENT) {
                am.setRingerMode(prevRinger);
            }
        } catch (Exception e) {
            // DND filter restoration above is the important part; on some
            // OEM builds ringer mode follows the filter automatically.
            if (nm.getCurrentInterruptionFilter()
                    == NotificationManager.INTERRUPTION_FILTER_ALARMS) ok = false;
        }
        if (!ok) {
            // Retry shortly; state remains persisted.
            scheduleRestore(c, System.currentTimeMillis() + 60_000L);
            return false;
        }
        p.edit()
                .remove("dnd_applied")
                .remove("dnd_prev_filter")
                .remove("dnd_prev_ringer")
                .remove("dnd_until")
                .commit();
        if (clearAlarm) cancelRestore(c);
        return true;
    }

    /** Boot / package-replaced / alarm entry point. */
    static synchronized void reconcileAfterBoot(Context c) {
        if (!isApplied(c)) return;
        long until = appliedUntil(c);
        if (until <= System.currentTimeMillis()
                || !prefs(c).getBoolean("lock_dnd", false)) {
            restore(c, true);
        } else {
            scheduleRestore(c, until);
        }
    }

    static void scheduleRestore(Context c, long atMs) {
        try {
            AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;
            Intent i = new Intent(c, BootReceiver.class).setAction(ACTION_RESTORE);
            PendingIntent pi = PendingIntent.getBroadcast(c, RESTORE_REQUEST, i,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            long at = Math.max(atMs, System.currentTimeMillis() + 1_000L);
            try {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
            } catch (Exception e) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
            }
        } catch (Exception ignored) {}
    }

    private static void cancelRestore(Context c) {
        try {
            AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;
            Intent i = new Intent(c, BootReceiver.class).setAction(ACTION_RESTORE);
            PendingIntent pi = PendingIntent.getBroadcast(c, RESTORE_REQUEST, i,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            am.cancel(pi);
        } catch (Exception ignored) {}
    }
}
