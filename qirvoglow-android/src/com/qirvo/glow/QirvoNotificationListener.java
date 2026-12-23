package com.qirvo.glow;

import android.app.Notification;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

/**
 * Feeds the after-prayer summary. Records ONLY while the automatic
 * prayer window is running and the user turned the summary on:
 * sender name + app + time, never the message body, never uploaded.
 * Outside the prayer window this does nothing at all.
 */
public class QirvoNotificationListener extends NotificationListenerService {
    private static final java.util.Set<String> MESSAGING = new java.util.HashSet<>(
            java.util.Arrays.asList(
                "com.whatsapp", "com.whatsapp.w4b", "com.facebook.orca",
                "com.facebook.katana", "com.facebook.lite", "com.facebook.mlite",
                "org.telegram.messenger", "org.thunderdog.challegram",
                "com.imo.android.imoim", "com.viber.voip",
                "org.thoughtcrime.securesms", "com.instagram.android",
                "com.snapchat.android", "com.discord", "com.tencent.mm",
                "jp.naver.line.android", "com.skype.raider",
                "com.google.android.apps.messaging", "com.android.mms",
                "com.samsung.android.messaging", "com.coloros.mms",
                "com.oplus.mms"));

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        try {
            if (sbn == null || !PrayerSummary.enabled(this)) return;
            String pkg = sbn.getPackageName();
            if (pkg == null || pkg.equals(getPackageName())
                    || pkg.equals("com.android.systemui")) return;
            Notification n = sbn.getNotification();
            if (n == null) return;
            if ((n.flags & Notification.FLAG_GROUP_SUMMARY) != 0) return;
            if ((n.flags & Notification.FLAG_ONGOING_EVENT) != 0) return;
            String category = n.category;
            boolean isCall = Notification.CATEGORY_CALL.equals(category);
            boolean isMsg = Notification.CATEGORY_MESSAGE.equals(category);
            if (!isCall && !isMsg && !MESSAGING.contains(pkg)) return;
            Bundle extras = n.extras;
            CharSequence title = extras == null ? null
                    : extras.getCharSequence(Notification.EXTRA_TITLE);
            if (title == null || title.toString().trim().isEmpty()) return;
            String app = pkg;
            try {
                android.content.pm.ApplicationInfo ai =
                        getPackageManager().getApplicationInfo(pkg, 0);
                app = String.valueOf(getPackageManager().getApplicationLabel(ai));
            } catch (Exception ignored) {}
            PrayerSummary.record(this, app, title.toString(),
                    isCall ? "call" : "message", sbn.getPostTime(), pkg);
        } catch (Exception ignored) {}
    }
}
