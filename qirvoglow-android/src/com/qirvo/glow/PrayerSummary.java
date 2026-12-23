package com.qirvo.glow;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.os.Build;
import android.provider.CallLog;
import android.provider.Settings;

/**
 * After-prayer summary (Sheikh's order 2026-12-22): when the 20-minute
 * prayer window ends, show who called / messaged during it, together.
 *
 * Privacy, local only: nothing leaves the phone. Message notifications
 * are recorded ONLY while the prayer window is running and only if the
 * user turned the feature on and granted Notification Listener access;
 * only sender name + app + time are kept, never the message body.
 * Missed/rejected calls are read from the call log for that window
 * only, if the user granted READ_CALL_LOG. Stored items auto-delete
 * after 24 hours or when the user clears the summary.
 */
final class PrayerSummary {
    private PrayerSummary() {}

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("qirvoglow", Context.MODE_PRIVATE);
    }

    static boolean enabled(Context c) {
        return prefs(c).getBoolean("summary_enabled", false);
    }

    static boolean callLogGranted(Context c) {
        return c.checkSelfPermission(Manifest.permission.READ_CALL_LOG)
                == PackageManager.PERMISSION_GRANTED;
    }

    static boolean listenerGranted(Context c) {
        try {
            String enabled = Settings.Secure.getString(c.getContentResolver(),
                    "enabled_notification_listeners");
            return enabled != null && enabled.contains(c.getPackageName());
        } catch (Exception e) { return false; }
    }

    /** Called every lock-service tick with the automatic prayer window. */
    static void updateWindow(Context c, boolean inWindow, long windowEndMs) {
        try {
            SharedPreferences p = prefs(c);
            if (!p.getBoolean("summary_enabled", false)) return;
            long now = System.currentTimeMillis();
            long storedEnd = p.getLong("sum_win_end", 0);
            if (inWindow && windowEndMs > 0) {
                if (storedEnd != windowEndMs) {
                    // New prayer window: previous summary is superseded.
                    p.edit()
                        .putLong("sum_win_start", windowEndMs - 20L * 60_000L)
                        .putLong("sum_win_end", windowEndMs)
                        .putBoolean("sum_ready", false)
                        .putString("sum_items", "")
                        .apply();
                }
            } else if (storedEnd > 0 && now >= storedEnd
                    && p.getLong("sum_ready_end", 0) != storedEnd) {
                p.edit()
                    .putBoolean("sum_ready", true)
                    .putLong("sum_ready_end", storedEnd)
                    .apply();
                notifyIfAny(c);
            }
            purgeOld(c);
        } catch (Exception ignored) {}
    }

    private static void purgeOld(Context c) {
        SharedPreferences p = prefs(c);
        long end = p.getLong("sum_win_end", 0);
        if (end > 0 && System.currentTimeMillis() - end > 24L * 3600_000L) {
            p.edit().putBoolean("sum_ready", false)
                    .putString("sum_items", "")
                    .putLong("sum_win_start", 0)
                    .putLong("sum_win_end", 0)
                    .apply();
        }
    }

    static void clear(Context c) {
        prefs(c).edit()
            .putBoolean("sum_ready", false)
            .putString("sum_items", "")
            .apply();
    }

    static void setEnabled(Context c, boolean on) {
        SharedPreferences.Editor e = prefs(c).edit().putBoolean("summary_enabled", on);
        if (!on) { // turning off deletes anything stored, immediately
            e.putBoolean("sum_ready", false).putString("sum_items", "")
             .putLong("sum_win_start", 0).putLong("sum_win_end", 0);
        }
        e.apply();
    }

    /** Record one message/call notification seen during the window. */
    static void record(Context c, String app, String sender, String type, long time, String pkg) {
        try {
            SharedPreferences p = prefs(c);
            if (!p.getBoolean("summary_enabled", false)) return;
            long start = p.getLong("sum_win_start", 0);
            long end = p.getLong("sum_win_end", 0);
            if (start <= 0 || time < start || time > end) return;
            String cleanApp = clean(app), cleanSender = clean(sender);
            if (cleanSender.isEmpty() || cleanSender.equalsIgnoreCase(cleanApp)) return;
            String existing = p.getString("sum_items", "");
            // Dedupe: apps re-post/update the same notification repeatedly.
            for (String line : existing.split("\n")) {
                String[] f = line.split("\t", -1);
                if (f.length >= 4 && f[1].equals(type) && f[2].equals(cleanApp)
                        && f[3].equals(cleanSender)
                        && Math.abs(time - parseLong(f[0])) < 90_000L) return;
            }
            String line = time + "\t" + type + "\t" + cleanApp + "\t" + cleanSender
                    + "\t" + clean(pkg);
            String next = existing.isEmpty() ? line : existing + "\n" + line;
            String[] lines = next.split("\n");
            if (lines.length > 50) { // cap: keep the newest 50
                StringBuilder sb = new StringBuilder();
                for (int i = lines.length - 50; i < lines.length; i++) {
                    if (sb.length() > 0) sb.append('\n');
                    sb.append(lines[i]);
                }
                next = sb.toString();
            }
            p.edit().putString("sum_items", next).apply();
        } catch (Exception ignored) {}
    }

    private static String clean(String s) {
        if (s == null) return "";
        return s.replace('\t', ' ').replace('\n', ' ').replace('\r', ' ').trim();
    }

    private static long parseLong(String s) {
        try { return Long.parseLong(s); } catch (Exception e) { return 0; }
    }

    /** Missed/rejected calls inside the window: [name, number, time]. */
    private static java.util.List<String[]> missedCalls(Context c, long start, long end) {
        java.util.List<String[]> out = new java.util.ArrayList<>();
        if (!callLogGranted(c) || start <= 0) return out;
        Cursor cur = null;
        try {
            cur = c.getContentResolver().query(CallLog.Calls.CONTENT_URI,
                    new String[]{CallLog.Calls.CACHED_NAME, CallLog.Calls.NUMBER,
                            CallLog.Calls.DATE, CallLog.Calls.TYPE},
                    CallLog.Calls.DATE + ">=? AND " + CallLog.Calls.DATE + "<=? AND ("
                            + CallLog.Calls.TYPE + "=? OR " + CallLog.Calls.TYPE + "=?)",
                    new String[]{String.valueOf(start), String.valueOf(end),
                            String.valueOf(CallLog.Calls.MISSED_TYPE),
                            String.valueOf(CallLog.Calls.REJECTED_TYPE)},
                    CallLog.Calls.DATE + " ASC");
            if (cur != null) {
                while (cur.moveToNext() && out.size() < 50) {
                    String name = cur.getString(0);
                    String number = cur.getString(1);
                    long date = cur.getLong(2);
                    out.add(new String[]{name == null ? "" : name,
                            number == null ? "" : number, String.valueOf(date)});
                }
            }
        } catch (Exception ignored) {
        } finally { if (cur != null) cur.close(); }
        return out;
    }

    private static void notifyIfAny(Context c) {
        try {
            SharedPreferences p = prefs(c);
            long start = p.getLong("sum_win_start", 0);
            long end = p.getLong("sum_win_end", 0);
            int msgs = 0;
            String items = p.getString("sum_items", "");
            if (!items.isEmpty()) msgs = items.split("\n").length;
            int calls = missedCalls(c, start, end).size();
            if (msgs + calls == 0) return; // quiet prayer: no notification
            NotificationManager nm =
                    (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            if (Build.VERSION.SDK_INT >= 26) {
                nm.createNotificationChannel(new NotificationChannel(
                        "prayer_summary", "Prayer Summary",
                        NotificationManager.IMPORTANCE_DEFAULT));
            }
            String lang = p.getString("app_language", "bn");
            String[] text = notifyText(lang);
            Intent i = new Intent(c, MainActivity.class);
            i.putExtra("qg_open", "prayer-lock");
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent pi = PendingIntent.getActivity(c, 56, i,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            Notification n = new Notification.Builder(c, "prayer_summary")
                    .setContentTitle(text[0])
                    .setContentText(text[1])
                    .setSmallIcon(android.R.drawable.ic_dialog_email)
                    .setAutoCancel(true)
                    .setContentIntent(pi)
                    .build();
            nm.notify(56, n);
        } catch (Exception ignored) {}
    }

    private static String[] notifyText(String lang) {
        switch (lang == null ? "" : lang) {
            case "bn": return new String[]{"নামাজ শেষ — সারাংশ তৈরি", "নামাজের সময় কে কল/মেসেজ দিয়েছিল দেখুন"};
            case "ru": return new String[]{"Намаз завершён — сводка готова", "Кто звонил и писал во время намаза"};
            case "es": return new String[]{"Oración terminada — resumen listo", "Quién llamó o escribió durante la oración"};
            case "ur": return new String[]{"نماز ختم — خلاصہ تیار ہے", "نماز کے وقت کس نے کال/پیغام کیا، دیکھیں"};
            case "hi": return new String[]{"नमाज़ ख़त्म — सारांश तैयार है", "नमाज़ के समय किसने कॉल/मैसेज किया, देखें"};
            case "id": return new String[]{"Salat selesai — ringkasan siap", "Siapa yang menelepon/mengirim pesan saat salat"};
            case "tr": return new String[]{"Namaz bitti — özet hazır", "Namazda kim aradı/mesaj attı, görün"};
            case "fr": return new String[]{"Prière terminée — résumé prêt", "Qui a appelé ou écrit pendant la prière"};
            case "ms": return new String[]{"Solat selesai — ringkasan sedia", "Siapa yang menelefon/mesej waktu solat"};
            case "ar": return new String[]{"انتهت الصلاة — الملخص جاهز", "من اتصل أو راسل وقت الصلاة"};
            default: return new String[]{"Prayer finished — summary ready", "See who called or messaged during prayer"};
        }
    }

    private static String esc(String s) {
        if (s == null) return "";
        return s.replace("\\", "\\\\").replace("\"", "\\\"")
                .replace("\n", " ").replace("\r", " ").replace("\t", " ");
    }


    // ---- Real platform/app icons for summary rows (Sheikh 2026-12-22) ----
    private static final java.util.Map<String, String> ICON_CACHE =
            new java.util.HashMap<>();

    /** App icon as a small PNG data URI, or "" when unavailable. */
    private static String iconDataUri(Context c, String pkg) {
        if (pkg == null || pkg.isEmpty()) return "";
        synchronized (ICON_CACHE) {
            String hit = ICON_CACHE.get(pkg);
            if (hit != null) return hit;
        }
        String uri = "";
        try {
            android.graphics.drawable.Drawable d =
                    c.getPackageManager().getApplicationIcon(pkg);
            int size = 96;
            android.graphics.Bitmap bmp = android.graphics.Bitmap.createBitmap(
                    size, size, android.graphics.Bitmap.Config.ARGB_8888);
            android.graphics.Canvas canvas = new android.graphics.Canvas(bmp);
            d.setBounds(0, 0, size, size);
            d.draw(canvas);
            java.io.ByteArrayOutputStream bos = new java.io.ByteArrayOutputStream();
            bmp.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, bos);
            uri = "data:image/png;base64," + android.util.Base64.encodeToString(
                    bos.toByteArray(), android.util.Base64.NO_WRAP);
        } catch (Exception ignored) { uri = ""; }
        synchronized (ICON_CACHE) { ICON_CACHE.put(pkg, uri); }
        return uri;
    }

    /** Icon of the phone's own dialer (SIM call), with fallbacks. */
    private static String dialerIcon(Context c) {
        try {
            Intent dial = new Intent(Intent.ACTION_DIAL,
                    android.net.Uri.parse("tel:"));
            android.content.pm.ResolveInfo ri = c.getPackageManager()
                    .resolveActivity(dial, 0);
            if (ri != null && ri.activityInfo != null) {
                String uri = iconDataUri(c, ri.activityInfo.packageName);
                if (!uri.isEmpty()) return uri;
            }
        } catch (Exception ignored) {}
        for (String pkg : new String[]{"com.google.android.dialer",
                "com.android.dialer", "com.coloros.dialer",
                "com.oplus.dialer", "com.samsung.android.dialer",
                "com.android.contacts"}) {
            String uri = iconDataUri(c, pkg);
            if (!uri.isEmpty()) return uri;
        }
        return "";
    }

    /** Package for rows recorded before pkg was stored: match app label. */
    private static String pkgForAppLabel(String app) {
        if (app == null) return "";
        String a = app.toLowerCase(java.util.Locale.ROOT);
        if (a.contains("whatsapp")) return "com.whatsapp";
        if (a.contains("messenger")) return "com.facebook.orca";
        if (a.contains("facebook")) return "com.facebook.katana";
        if (a.contains("telegram")) return "org.telegram.messenger";
        if (a.contains("imo")) return "com.imo.android.imoim";
        if (a.contains("viber")) return "com.viber.voip";
        if (a.contains("signal")) return "org.thoughtcrime.securesms";
        if (a.contains("instagram")) return "com.instagram.android";
        if (a.contains("snapchat")) return "com.snapchat.android";
        if (a.contains("discord")) return "com.discord";
        if (a.contains("wechat")) return "com.tencent.mm";
        if (a.contains("line")) return "jp.naver.line.android";
        if (a.contains("skype")) return "com.skype.raider";
        return "";
    }

    /** JSON for the WebView UI. */
    static String json(Context c) {
        purgeOld(c);
        SharedPreferences p = prefs(c);
        long start = p.getLong("sum_win_start", 0);
        long end = p.getLong("sum_win_end", 0);
        boolean ready = p.getBoolean("sum_ready", false);
        StringBuilder sb = new StringBuilder();
        sb.append("{\"ready\":").append(ready)
          .append(",\"start\":").append(start)
          .append(",\"end\":").append(end)
          .append(",\"callPerm\":").append(callLogGranted(c))
          .append(",\"listenerPerm\":").append(listenerGranted(c))
          .append(",\"calls\":[");
        boolean first = true;
        if (ready) {
            for (String[] call : missedCalls(c, start, end)) {
                if (!first) sb.append(',');
                first = false;
                sb.append("{\"name\":\"").append(esc(call[0]))
                  .append("\",\"number\":\"").append(esc(call[1]))
                  .append("\",\"icon\":\"").append(dialerIcon(c))
                  .append("\",\"time\":").append(call[2]).append('}');
            }
        }
        sb.append("],\"msgs\":[");
        first = true;
        if (ready) {
            String items = p.getString("sum_items", "");
            if (!items.isEmpty()) {
                for (String line : items.split("\n")) {
                    String[] f = line.split("\t", -1);
                    if (f.length < 4) continue;
                    if (!first) sb.append(',');
                    first = false;
                    sb.append("{\"time\":").append(parseLong(f[0]))
                      .append(",\"type\":\"").append(esc(f[1]))
                      .append("\",\"app\":\"").append(esc(f[2]))
                      .append("\",\"sender\":\"").append(esc(f[3]))
                      .append("\",\"icon\":\"").append(iconDataUri(c,
                              f.length >= 5 && !f[4].isEmpty() ? f[4]
                                      : pkgForAppLabel(f[2])))
                      .append("\"}");
                }
            }
        }
        sb.append("]}");
        return sb.toString();
    }
}
