package com.qirvo.glow;

import android.accessibilityservice.AccessibilityService;
import android.content.Intent;
import android.content.SharedPreferences;
import android.view.accessibility.AccessibilityEvent;

/**
 * Instant foreground detection for Prayer Lock.
 *
 * UsageStats polling alone lets a blocked app (e.g. Facebook) show for
 * 1-2 seconds after a tap: the event has to be written, then the next
 * poll has to read it. TYPE_WINDOW_STATE_CHANGED fires the moment the
 * blocked app's window opens, so the lock overlay can cover it before
 * its content is usable. This service reads no window content
 * (canRetrieveWindowContent=false); it only sees which package's
 * window came to the front.
 */
public class LockAccessibilityService extends AccessibilityService {
    @Override public void onAccessibilityEvent(AccessibilityEvent event) {
        try {
            int type = event == null ? 0 : event.getEventType();
            // WINDOWS_CHANGED also fires when the edge panel closes and the
            // blocked app becomes the top window again (no new activity,
            // so no WINDOW_STATE_CHANGED) — that return must re-cover too.
            if (type != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED
                    && type != AccessibilityEvent.TYPE_WINDOWS_CHANGED) return;
            CharSequence pkgCs = event.getPackageName();
            if (pkgCs == null) return;
            String pkg = pkgCs.toString();
            // Own windows (incl. the lock overlay), system UI and the
            // edge/smart sidebar must not be mistaken for "user left the
            // blocked app" — that hid the lock for seconds.
            if (pkg.equals(getPackageName()) || PrayerLockService.isTransient(pkg)) return;
            PrayerLockService.onForegroundHint(pkg, type == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED);
            // If the lock service was killed, revive it so the hint is acted on.
            SharedPreferences p = getSharedPreferences("qirvoglow", MODE_PRIVATE);
            boolean need = p.getBoolean("lock_enabled", false)
                    || !p.getString("daily_limits", "").trim().isEmpty()
                    || p.getLong("lock_test_until", 0) > System.currentTimeMillis();
            if (need && PrayerLockService.instance == null) {
                Intent svc = new Intent(this, PrayerLockService.class);
                if (android.os.Build.VERSION.SDK_INT >= 26) startForegroundService(svc);
                else startService(svc);
            }
        } catch (Exception ignored) {}
    }

    @Override public void onInterrupt() {}
}
