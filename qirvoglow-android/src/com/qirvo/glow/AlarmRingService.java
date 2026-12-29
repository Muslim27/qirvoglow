package com.qirvo.glow;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.Vibrator;
import org.json.JSONObject;

/** Rings (alarm volume) and vibrates until the alarm screen dismisses it. */
public class AlarmRingService extends Service {
    private static final String CHANNEL = "qirvo_alarm_ring";
    private static final int NOTE_ID = 7301;
    private MediaPlayer player;
    private PowerManager.WakeLock wake;
    private final Handler handler = new Handler(Looper.getMainLooper());
    static volatile boolean ringing = false;

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        String id = intent == null ? null : intent.getStringExtra(QirvoAlarm.EXTRA_ID);
        if (id == null) { stopSelf(); return START_NOT_STICKY; }
        JSONObject alarm = QirvoAlarm.find(this, id);
        JSONObject text = QirvoAlarm.config(this).optJSONObject("text");
        String title = alarm.optString("ringTitle",
                alarm.optString("label", text == null ? "Alarm" : text.optString("alarm", "Alarm")));
        String body = alarm.optString("ringBody", text == null ? "" : text.optString("wake"));
        String arabic = alarm.optString("arabic", "\u0628\u0650\u0633\u0652\u0645\u0650 \u0627\u0644\u0644\u0651\u064E\u0647\u0650");

        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "QirvoGlow Alarm", NotificationManager.IMPORTANCE_HIGH);
            ch.setSound(null, null);
            nm.createNotificationChannel(ch);
        }
        Intent screen = new Intent(this, AlarmActivity.class)
                .putExtra(QirvoAlarm.EXTRA_ID, id)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent full = PendingIntent.getActivity(this, 2, screen,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26
                ? new Notification.Builder(this, CHANNEL) : new Notification.Builder(this);
        // Premium card inside the notification (layouts are looked up by name: no R class here).
        try {
            android.widget.RemoteViews small = card("alarm_note_small", title, body, null, null);
            android.widget.RemoteViews big = card("alarm_note_big", title, body, arabic,
                    text == null ? "Tap to stop" : text.optString("open", "Tap to stop"));
            b.setCustomContentView(small).setCustomHeadsUpContentView(big).setCustomBigContentView(big)
                    .setStyle(new Notification.DecoratedCustomViewStyle())
                    .setColor(0xFFD8B268);
        } catch (Exception ignored) {}
        Notification note = b.setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
                .setContentTitle(title)
                .setContentText(body)
                .setCategory(Notification.CATEGORY_ALARM)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setOngoing(true)
                .setContentIntent(full)
                .setFullScreenIntent(full, true)
                .build();
        if (Build.VERSION.SDK_INT >= 29) startForeground(NOTE_ID, note, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        else startForeground(NOTE_ID, note);
        ringing = true;

        silence();
        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        wake = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "qirvoglow:alarm");
        wake.acquire(11 * 60000L);
        try {
            Uri tone = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
            if (tone == null) tone = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
            String chosen = alarm.optString("sound");
            if (chosen.isEmpty() || !play(Uri.parse(chosen))) play(tone);
        } catch (Exception ignored) {}
        try {
            Vibrator v = (Vibrator) getSystemService(VIBRATOR_SERVICE);
            v.vibrate(new long[]{0, 800, 700}, 0);
        } catch (Exception ignored) {}
        // Open the full alarm page even while the phone is in use. Android allows this while the
        // app is on screen or has "display over other apps"; otherwise the notification remains.
        try { startActivity(screen); } catch (Exception ignored) {}
        handler.removeCallbacksAndMessages(null);
        handler.postDelayed(this::stopSelf, 10 * 60000L);
        return START_NOT_STICKY;
    }

    private boolean play(Uri tone) {
        try {
            player = new MediaPlayer();
            player.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
            player.setDataSource(this, tone);
            useSpeaker(player);
            player.setLooping(true);
            player.prepare();
            player.start();
            return true;
        } catch (Exception e) {
            if (player != null) { player.release(); player = null; }
            return false;
        }
    }

    /** The alarm is for the person next to the phone: keep it on the phone's own
     *  speaker even while Bluetooth or earphones are connected (Android 9+). */
    private void useSpeaker(MediaPlayer mp) {
        if (Build.VERSION.SDK_INT < 28) return;
        try {
            android.media.AudioManager am = (android.media.AudioManager) getSystemService(AUDIO_SERVICE);
            for (android.media.AudioDeviceInfo d : am.getDevices(android.media.AudioManager.GET_DEVICES_OUTPUTS)) {
                if (d.getType() == android.media.AudioDeviceInfo.TYPE_BUILTIN_SPEAKER) {
                    mp.setPreferredDevice(d);
                    return;
                }
            }
        } catch (Exception ignored) {}
    }

    private android.widget.RemoteViews card(String layout, String title, String body, String arabic, String open) {
        String pkg = getPackageName();
        android.widget.RemoteViews v = new android.widget.RemoteViews(pkg,
                getResources().getIdentifier(layout, "layout", pkg));
        v.setTextViewText(getResources().getIdentifier("an_title", "id", pkg), title);
        v.setTextViewText(getResources().getIdentifier("an_body", "id", pkg), body);
        if (arabic != null) v.setTextViewText(getResources().getIdentifier("an_arabic", "id", pkg), arabic);
        if (open != null) v.setTextViewText(getResources().getIdentifier("an_open", "id", pkg), open);
        return v;
    }

    private void silence() {
        if (player != null) {
            try { player.stop(); } catch (Exception ignored) {}
            player.release();
            player = null;
        }
        try { ((Vibrator) getSystemService(VIBRATOR_SERVICE)).cancel(); } catch (Exception ignored) {}
        if (wake != null && wake.isHeld()) wake.release();
        wake = null;
    }

    @Override public void onDestroy() {
        ringing = false;
        handler.removeCallbacksAndMessages(null);
        silence();
        super.onDestroy();
    }
}
