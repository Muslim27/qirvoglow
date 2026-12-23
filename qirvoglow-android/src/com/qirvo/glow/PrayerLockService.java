package com.qirvo.glow;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStatsManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.graphics.PixelFormat;
import android.provider.Settings;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;

import java.util.Calendar;
import java.util.HashSet;
import java.util.Set;

public class PrayerLockService extends Service {
    static volatile PrayerLockService instance = null;
    // Instant foreground hint from LockAccessibilityService: set the moment
    // a window opens, long before UsageStats polling would notice.
    private static volatile String hintPkg = null;
    private static volatile long hintAt = 0;
    // Transient system windows (notification shade, Oppo/ColorOS smart
    // sidebar / edge panel, permission dialogs) float OVER the blocked
    // app; they are not "the user left Facebook". Treating the sidebar
    // package as foreground hid the overlay and unmuted for ~4s (the
    // hint freshness window) — Sheikh's 2026-12-22 video shows Facebook
    // usable for seconds via the edge panel before the lock re-covers.
    static boolean isTransient(String pkg) {
        if (pkg == null) return true;
        String p = pkg.toLowerCase(java.util.Locale.ROOT);
        return p.equals("com.android.systemui")
            || p.contains("smartsidebar") || p.contains("sidebar")
            || p.contains("edgepanel") || p.contains("edge.panel")
            || p.equals("com.coloros.smartsidebar")
            || p.equals("com.oplus.smartsidebar")
            || p.contains("permissioncontroller")
            || p.contains("screenshot") || p.contains("screencapture")
            || p.contains("screenrecord") || p.contains("smartcapture")
            || p.contains("floating") || p.contains("assistive")
            || p.contains("gameassistant") || p.contains("gamesidebar")
            || p.equals("com.android.permissioncontroller");
    }
    static void onForegroundHint(String pkg) { onForegroundHint(pkg, true); }
    static void onForegroundHint(String pkg, boolean windowState) {
        if (isTransient(pkg)) return; // never overwrite the blocked-app hint
        String lp = pkg.toLowerCase(java.util.Locale.ROOT);
        if (lp.contains("launcher") || lp.contains("recents")) { leftLockAt = System.currentTimeMillis(); exitedLock = true; }
        else if (!windowState && exitedLock) return;
        else exitedLock = false;
        hintPkg = pkg;
        hintAt = System.currentTimeMillis();
        PrayerLockService s = instance;
        if (s == null) return;
        // Cover synchronously if already on the main thread; otherwise
        // jump the queue. handler.post() queued behind the 120ms tick
        // and LockView building, adding to the glimpse.
        if (Looper.myLooper() == Looper.getMainLooper()) {
            try { s.check(); } catch (Exception ignored) {}
        } else {
            s.handler.postAtFrontOfQueue(() -> { try { s.check(); } catch (Exception ignored) {} });
        }
    }
    // Sheikh 2026-12-21: Prayer Lock blocks ALL social media apps in the
    // prayer window, not only Facebook / not only ticked apps. Manual
    // lock-now still blocks the apps the user selected.
    private static final java.util.Set<String> SOCIAL_APPS = new HashSet<>(java.util.Arrays.asList(
        "com.facebook.katana","com.facebook.lite","com.facebook.orca","com.facebook.mlite",
        "com.instagram.android","com.instagram.barcelona",
        "com.whatsapp","com.whatsapp.w4b",
        "com.google.android.youtube","com.google.android.apps.youtube.music",
        "com.zhiliaoapp.musically","com.ss.android.ugc.trill","com.zhiliaoapp.musically.go",
        "org.telegram.messenger","org.thunderdog.challegram",
        "com.twitter.android","com.snapchat.android","com.reddit.frontpage",
        "com.pinterest","com.linkedin.android","com.discord",
        "com.imo.android.imoim","com.viber.voip","org.thoughtcrime.securesms",
        "com.tencent.mm","jp.naver.line.android","com.skype.raider",
        "tv.twitch.android.app","com.kwai.video","video.like","sg.bigo.live",
        "in.mohalla.sharechat","in.mohalla.video","com.eterno","com.ss.android.ugc.tiktok.lite"
    ));
    // Sheikh 2026-12-21: clones too. OEM dual apps (Xiaomi/Oppo/Samsung)
    // keep the ORIGINAL package name under another user profile, so the
    // exact set above already catches them. App Cloner / modded copies
    // change the package (e.g. com.facebook.katana.clone) but keep the
    // name, and clone containers (Parallel Space etc.) host the clone
    // inside their own package. Detect all three: package pattern, the
    // installed app's label, and known clone-container packages.
    private static final java.util.Set<String> CLONE_CONTAINERS = new HashSet<>(java.util.Arrays.asList(
        "com.lbe.parallel.intl","com.lbe.parallel.intl.arm64","com.parallel.space",
        "com.excelliance.dualaid","com.excelliance.multiaccounts",
        "com.jumobile.multiapp","com.cloneapp.parallelspace.dualspace",
        "com.polestar.domultipleaccounts","com.parallel.universe",
        "com.oasisfeng.island","net.typeblog.shelter","com.applisto.appcloner",
        "com.dualspace.clone","multi.parallel.dualspace.cloner",
        "com.clone.app.parallel.space","com.multi.clone.space"
    ));
    // family -> package/label fragments (lowercase)
    private static final String[][] SOCIAL_FAMILIES = {
        {"Facebook","facebook","katana"},
        {"Messenger","messenger","orca","mlite"},
        {"Instagram","instagram"},
        {"Threads","barcelona"},
        {"WhatsApp","whatsapp"},
        {"YouTube","youtube"},
        {"TikTok","tiktok","musically","trill"},
        {"Telegram","telegram","challegram"},
        {"X","twitter"},
        {"Snapchat","snapchat"},
        {"Reddit","reddit"},
        {"Pinterest","pinterest"},
        {"LinkedIn","linkedin"},
        {"Discord","discord"},
        {"imo","imoim"},
        {"Viber","viber"},
        {"Signal","signal"},
        {"WeChat","wechat","tencent.mm"},
        {"LINE","line.android"},
        {"Skype","skype"},
        {"Twitch","twitch"},
        {"Kwai","kwai"},
        {"Likee","likee"},
        {"Bigo Live","bigo"},
        {"ShareChat","sharechat","mohalla"},
        {"Moj","in.moj"},
    };
    private final java.util.HashMap<String,String> familyCache = new java.util.HashMap<>();
    // Returns social family name for exact, cloned/modded, or null.
    private String socialFamily(String pkg) {
        if (pkg == null || pkg.equals(getPackageName())) return null;
        // Sheikh 2026-12-22: Muse app must never be locked.
        String lp = pkg.toLowerCase(java.util.Locale.ROOT);
        if (lp.contains("muse") || lp.contains("metaai") || lp.contains("meta.ai")) return null;
        if (familyCache.containsKey(pkg)) return familyCache.get(pkg);
        String fam = null;
        String low = pkg.toLowerCase(java.util.Locale.ROOT);
        for (String[] f : SOCIAL_FAMILIES) {
            for (int i = 1; i < f.length; i++) {
                if (low.contains(f[i])) { fam = f[0]; break; }
            }
            if (fam != null) break;
        }
        if (fam == null) {
            // Label check catches clones whose package was fully renamed
            // but which still call themselves e.g. "Facebook".
            try {
                android.content.pm.ApplicationInfo ai =
                    getPackageManager().getApplicationInfo(pkg, 0);
                String label = String.valueOf(
                    getPackageManager().getApplicationLabel(ai))
                    .toLowerCase(java.util.Locale.ROOT);
                for (String[] f : SOCIAL_FAMILIES) {
                    String name = f[0].toLowerCase(java.util.Locale.ROOT);
                    // Short names (X, imo, LINE, Moj) must match as a whole
                    // word, else e.g. any label containing "x" would block.
                    boolean hit = name.length() <= 4
                        ? (label.equals(name) || label.startsWith(name + " "))
                        : label.contains(name);
                    if (hit) { fam = f[0]; break; }
                }
            } catch (Exception ignored) {}
        }
        familyCache.put(pkg, fam);
        return fam;
    }
    private boolean isSocialOrClone(String pkg) {
        return SOCIAL_APPS.contains(pkg) || CLONE_CONTAINERS.contains(pkg)
            || socialFamily(pkg) != null;
    }
    // Manual/daily: a clone of a selected app counts as that app.
    private boolean matchesSelected(String fg, java.util.Set<String> selected) {
        if (selected.contains(fg)) return true;
        if (CLONE_CONTAINERS.contains(fg)) return !selected.isEmpty();
        String fam = socialFamily(fg);
        if (fam == null) return false;
        for (String a : selected) if (fam.equals(socialFamily(a))) return true;
        return false;
    }
    private final Handler handler = new Handler(Looper.getMainLooper());
    private boolean running = false;
    private String lastBlocked = "";
    private long lastBlockAt = 0;
    private long lastUsageCheckAt = 0;
    private String lastUsagePkg = "";
    private long lastUsageMs = 0;
    private View overlayView = null;
    private String overlayKey = "";
    private long openingAppUntil = 0;
    static long leftLockAt = 0;
    static volatile boolean exitedLock = false;
    private String lastFg = null;
    private long lastFgQueryAt = 0;
    // Incremental foreground tracking: last RESUMED / PAUSED time per package.
    // First scan covers 24h so an app opened long before the lock window
    // (e.g. Facebook open since before Asr) is still recognised; later scans
    // only read new events.
    private final java.util.HashMap<String, Long> fgResumedAt = new java.util.HashMap<>();
    private final java.util.HashMap<String, Long> fgPausedAt = new java.util.HashMap<>();
    private long fgScanFrom = 0;
    // Media mute while a blocked app is under the lock: the overlay alone
    // does not stop a playing Facebook/YouTube video's sound.
    private boolean mediaMuted = false;
    private int savedMusicVol = -1;
    private android.media.AudioFocusRequest focusReq = null;

    private void muteMedia() {
        try {
            android.media.AudioManager am = (android.media.AudioManager) getSystemService(AUDIO_SERVICE);
            if (!mediaMuted) {
                // Audio focus first: well-behaved players (Facebook/YouTube)
                // pause the video instead of playing on silently.
                try {
                    android.media.AudioAttributes attrs = new android.media.AudioAttributes.Builder()
                            .setUsage(android.media.AudioAttributes.USAGE_MEDIA)
                            .setContentType(android.media.AudioAttributes.CONTENT_TYPE_MUSIC)
                            .build();
                    focusReq = new android.media.AudioFocusRequest.Builder(
                            android.media.AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
                            .setAudioAttributes(attrs)
                            .setOnAudioFocusChangeListener(f -> {})
                            .build();
                    am.requestAudioFocus(focusReq);
                } catch (Exception ignored) {}
                savedMusicVol = am.getStreamVolume(android.media.AudioManager.STREAM_MUSIC);
                // Persist so a killed service / reboot cannot leave the
                // phone stuck at volume 0 (restored in onCreate).
                getSharedPreferences("qirvoglow", MODE_PRIVATE).edit()
                        .putInt("lock_muted_vol", savedMusicVol).apply();
                mediaMuted = true;
            }
            // Sheikh 2026-12-22: volume keys control the dhikr voice, so
            // do not force music volume to 0; audio focus pauses the
            // blocked app's sound instead.
        } catch (Exception ignored) {}
    }

    private void unmuteMedia() {
        if (!mediaMuted) return;
        mediaMuted = false;
        try {
            android.media.AudioManager am = (android.media.AudioManager) getSystemService(AUDIO_SERVICE);
            if (savedMusicVol >= 0) {
                am.setStreamVolume(android.media.AudioManager.STREAM_MUSIC, savedMusicVol, 0);
            }
            if (focusReq != null) { am.abandonAudioFocusRequest(focusReq); focusReq = null; }
        } catch (Exception ignored) {}
        savedMusicVol = -1;
        try {
            getSharedPreferences("qirvoglow", MODE_PRIVATE).edit()
                    .remove("lock_muted_vol").apply();
        } catch (Exception ignored) {}
    }

    private volatile boolean lockActiveCached = false;
    private final Runnable tick = new Runnable() {
        @Override public void run() {
            try { check(); } catch (Exception ignored) {}
            // Fast poll only while a lock is actually active (fallback if
            // Accessibility is off); slow otherwise to save battery.
            if (running) handler.postDelayed(this, lockActiveCached ? 30 : 400);
        }
    };

    private String noticeMode = "";
    // "It is Time for Prayer" only while the prayer window is really on.
    private Notification serviceNotice(String mode) {
        Notification.Builder b = new Notification.Builder(this, "prayer_lock")
                .setContentTitle("QirvoGlow Prayer Lock")
                .setSmallIcon(android.R.drawable.ic_lock_idle_lock);
        if (mode != null) {
            LockView.S L = LockView.strings(this);
            b.setContentText(("prayer".equals(mode) ? L.headPrayer : L.headManual).replace("\n", " · "));
        }
        return b.build();
    }

    @Override public void onCreate() {
        super.onCreate();
        instance = this;
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26) {
            nm.createNotificationChannel(new NotificationChannel("prayer_lock", "Prayer Lock", NotificationManager.IMPORTANCE_LOW));
            NotificationChannel alert = new NotificationChannel("prayer_lock_alert", "Prayer Lock Alert", NotificationManager.IMPORTANCE_HIGH);
            alert.setDescription("Shows the prayer lock screen");
            nm.createNotificationChannel(alert);
        }
        Notification n = serviceNotice(null);
        // Android 14 (targetSdk 34) requires the declared FGS type here,
        // otherwise startForeground throws on newer phones.
        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(7, n, 1073741824 /* FOREGROUND_SERVICE_TYPE_SPECIAL_USE */);
        } else {
            startForeground(7, n);
        }
        // Restore a stale mute left by a killed service/reboot; if a lock
        // is still active the first tick re-mutes within 250ms.
        try {
            SharedPreferences p = getSharedPreferences("qirvoglow", MODE_PRIVATE);
            if (p.contains("lock_muted_vol")) {
                int v = p.getInt("lock_muted_vol", -1);
                if (v > 0) {
                    android.media.AudioManager am = (android.media.AudioManager) getSystemService(AUDIO_SERVICE);
                    am.setStreamVolume(android.media.AudioManager.STREAM_MUSIC, v, 0);
                }
                p.edit().remove("lock_muted_vol").apply();
            }
        } catch (Exception ignored) {}
        PrayerSilent.reconcileAfterBoot(this);
        running = true;
        scheduleRestart();
        handler.post(tick);
    }

    private double[] cachedT = null; private int cachedDay = -1;
    private double[] cachedTimes(double lat, double lng, double tz, SharedPreferences p) {
        int day = Calendar.getInstance().get(Calendar.DAY_OF_YEAR)
                + Calendar.getInstance().get(Calendar.YEAR) * 1000;
        if (cachedT == null || cachedDay != day) {
            cachedT = PrayerCalc.timesToday(lat, lng, tz,
                    p.getString("lock_method", "Karachi"), p.getBoolean("lock_hanafi", true));
            cachedDay = day;
        }
        return cachedT;
    }
    private void check() {
        SharedPreferences p = getSharedPreferences("qirvoglow", MODE_PRIVATE);
        // v55 lock20: auto duration 20 min every prayer. Correct old stored 10 once,
        // even before the app UI is opened; later manual choices overwrite lock_minutes.
        if (!p.getBoolean("lock20_auto_v55", false)) {
            p.edit().putBoolean("lock20_auto_v55", true).putInt("lock_minutes", 20).apply();
        }
        // Auto prayer lock is its own system: fixed 20 minutes every waqt,
        // starting at waqt + per-waqt auto delay. Manual lock-now is separate
        // (lock_test_until) and never changes this duration.
        int minutes = 20;
        String[] offsetParts = p.getString("lock_offsets", "30,75,30,10,45").split(",");
        Set<String> apps = new HashSet<>();
        for (String a : p.getString("lock_apps", "").split(",")) if (!a.isEmpty()) apps.add(a);
        String times = p.getString("lock_times", "");
        // Daily native recompute: stored times go stale if the app UI is not
        // opened for days (season shift). If location was pushed, compute
        // today's waqt here; BD auto offsets follow seasonal jamaat too.
        try {
            String latS = p.getString("lock_lat", "");
            if (!latS.isEmpty()) {
                double lat = Double.parseDouble(latS);
                double lng = Double.parseDouble(p.getString("lock_lng", "999"));
                if (Math.abs(lat) > 90 || Math.abs(lng) > 180) throw new Exception("bad loc");
                double tz = java.util.TimeZone.getDefault()
                        .getOffset(System.currentTimeMillis()) / 3600000.0;
                double[] t = cachedTimes(lat, lng, tz, p);
                StringBuilder sb = new StringBuilder();
                for (int i = 0; i < 5; i++) { if (i > 0) sb.append(","); sb.append(t[i]); }
                times = sb.toString();
                if (p.getBoolean("lock_auto_offsets", false)
                        && "BD".equals(p.getString("lock_country", ""))) {
                    int[] off = PrayerCalc.seasonalBdOffsets(t);
                    offsetParts = new String[5];
                    for (int i = 0; i < 5; i++) offsetParts[i] = String.valueOf(off[i]);
                }
            }
        } catch (Exception ignored) {}
        Calendar now = Calendar.getInstance();
        if (now.get(Calendar.SECOND) == 0) scheduleRestart();
        double nowH = now.get(Calendar.HOUR_OF_DAY) + now.get(Calendar.MINUTE) / 60.0 + now.get(Calendar.SECOND) / 3600.0;
        boolean inWindow = false;
        long windowEndMs = 0;
        String[] timeParts = times.split(",");
        // User's own mosque jamaat (minutes-of-day, -1 = auto): when set,
        // the window is exactly custom jamaat - 5 min for 20 min, every day,
        // never overwritten by seasonal/daily recompute. Auto-silence uses
        // the same inWindow, so it follows the custom time too.
        String[] customParts = p.getString("custom_jamaat", "").split(",");
        for (int idx = 0; idx < timeParts.length; idx++) {
            String t = timeParts[idx];
            try {
                int offset = idx < offsetParts.length ? Integer.parseInt(offsetParts[idx].trim()) : 0;
                double start = Double.parseDouble(t) + offset / 60.0;
                if (idx < customParts.length) {
                    int cj = Integer.parseInt(customParts[idx].trim());
                    if (cj >= 0 && cj < 24 * 60) start = (cj - 5) / 60.0;
                }
                if (nowH >= start && nowH < start + minutes / 60.0) {
                    inWindow = true;
                    Calendar endCal = (Calendar) now.clone();
                    endCal.set(Calendar.HOUR_OF_DAY, 0); endCal.set(Calendar.MINUTE, 0);
                    endCal.set(Calendar.SECOND, 0); endCal.set(Calendar.MILLISECOND, 0);
                    windowEndMs = endCal.getTimeInMillis()
                            + (long) ((start + minutes / 60.0) * 3600_000L);
                }
            } catch (Exception ignored) {}
        }
        long testUntil = p.getLong("lock_test_until", 0);
        boolean prayerActive = p.getBoolean("lock_enabled", false) && inWindow;
        boolean manualActive = System.currentTimeMillis() <= testUntil;
        boolean active = prayerActive;
        String mode = prayerActive ? "prayer" : manualActive ? "manual" : null;
        if (!String.valueOf(mode).equals(noticeMode)) {
            noticeMode = String.valueOf(mode);
            try {
                ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify(7, serviceNotice(mode));
            } catch (Exception ignored) {}
        }
        // Auto-silence: alarms-only DND for the automatic prayer window
        // (5 min before jamaat in BD, 20 min), restored automatically at
        // window end. Independent of whether app blocking is enabled; the
        // silence toggle is its own switch. Manual lock does not silence.
        PrayerSilent.update(this, inWindow, windowEndMs);
        // After-prayer summary window tracking (same automatic window,
        // custom jamaat included); no-op unless the user turned it on.
        PrayerSummary.updateWindow(this, inWindow, windowEndMs);
        lockActiveCached = prayerActive || manualActive
                || !p.getString("daily_limits", "").trim().isEmpty();
        String fg = foregroundApp();
        if (fg == null) { if (overlayView != null && lockActiveCached) return; hideOverlay(); unmuteMedia(); return; }
        // Edge panel / shade over the blocked app: keep the lock on top,
        // do not hide/unmute (that was the seconds-long Facebook gap).
        if (isTransient(fg) && overlayView != null && lockActiveCached) return;
        long nowMs = System.currentTimeMillis();
        // Decide whether the foreground app must be blocked right now.
        String blockMode = null; String blockApp = null; int blockLimit = 0; long blockEnd = 0; String blockPkgs = null; String blockMins = null;
        boolean prayerBlocked = prayerActive && (isSocialOrClone(fg) || apps.contains(fg));
        boolean manualBlocked = manualActive && matchesSelected(fg, apps);
        if (prayerBlocked || manualBlocked) {
            // Prayer window wins; manual lock-now is its own template.
            blockMode = prayerActive ? "prayer" : "manual";
            blockApp = appLabel(fg);
            blockEnd = prayerActive ? windowEndMs : testUntil;
            if (manualActive && !prayerActive) {
                StringBuilder pk = new StringBuilder(), mn = new StringBuilder();
                int mm = p.getInt("lock_manual_minutes", 0);
                if (mm <= 0) mm = (int) Math.max(1, Math.ceil((testUntil - nowMs) / 60000.0));
                blockLimit = mm;
                for (String a : apps) { if ("com.facebook.lite".equals(a)) continue;
                    if (pk.length()>0){pk.append(",");mn.append(",");} pk.append(a); mn.append(mm); }
                blockPkgs = pk.toString(); blockMins = mn.toString(); blockApp = appLabel(fg);
            }
        } else {
            String limitsCsv = p.getString("daily_limits", "");
            int limitMin = 0;
            for (String part : limitsCsv.split(",")) {
                String[] kv = part.trim().split(":");
                if (kv.length == 2 && (kv[0].equals(fg)
                        || (socialFamily(fg) != null
                            && socialFamily(fg).equals(socialFamily(kv[0]))))) {
                    try { limitMin = Integer.parseInt(kv[1].trim()); } catch (Exception ignored) {}
                }
            }
            if (limitMin > 0) {
                long usedMs;
                if (fg.equals(lastUsagePkg) && nowMs - lastUsageCheckAt < 5000) {
                    usedMs = lastUsageMs + (nowMs - lastUsageCheckAt);
                } else {
                    usedMs = todayForegroundMs(fg);
                    lastUsagePkg = fg; lastUsageCheckAt = nowMs; lastUsageMs = usedMs;
                }
                if (usedMs >= limitMin * 60L * 1000L) {
                    blockMode = "limit"; blockApp = appLabel(fg); blockLimit = limitMin;
                    StringBuilder pk = new StringBuilder(), mn = new StringBuilder();
                    for (String part2 : limitsCsv.split(",")) { String[] kv2 = part2.trim().split(":");
                        if (kv2.length==2) { if(pk.length()>0){pk.append(",");mn.append(",");} pk.append(kv2[0].trim()); mn.append(kv2[1].trim()); } }
                    blockPkgs = pk.toString(); blockMins = mn.toString();
                    Calendar cal = Calendar.getInstance();
                    cal.set(Calendar.HOUR_OF_DAY, 0); cal.set(Calendar.MINUTE, 0);
                    cal.set(Calendar.SECOND, 0); cal.set(Calendar.MILLISECOND, 0);
                    cal.add(Calendar.DAY_OF_YEAR, 1);
                    blockEnd = cal.getTimeInMillis();
                }
            }
        }
        if (System.currentTimeMillis() < openingAppUntil) { hideOverlay(); return; }
        if (blockMode == null || getPackageName().equals(fg)) {
            hideOverlay();
            unmuteMedia();
            return;
        }
        // Cover FIRST, mute after: audio-focus/volume work must not delay
        // the overlay by even a frame.
        // True overlay ON TOP of the blocked app (stays while it is foreground,
        // re-shows instantly on re-entry). Fallback to activity only when the
        // Overlay permission is off.
        if (Settings.canDrawOverlays(this) && showOverlay(blockMode, blockApp, blockLimit, blockEnd, fg, blockPkgs, blockMins)) {
            muteMedia();
        } else {
            hideOverlay();
            if (fg.equals(lastBlocked) && nowMs - lastBlockAt < 4000) return;
            lastBlocked = fg; lastBlockAt = nowMs;
            showBlock(blockMode, blockApp, blockLimit, blockPkgs, blockMins, blockEnd);
        }
    }

    private WindowManager.LayoutParams overlayParams() {
        WindowManager.LayoutParams lp = new WindowManager.LayoutParams(
                WindowManager.LayoutParams.MATCH_PARENT,
                WindowManager.LayoutParams.MATCH_PARENT,
                WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
                PixelFormat.OPAQUE);
        lp.gravity = Gravity.TOP | Gravity.START;
        return lp;
    }

    private boolean showOverlay(String mode, String app, int limitMin, long endAt, String fg, String pkgs, String mins) {
        String key = mode + "|" + fg + "|" + pkgs + "|" + mins + "|" + endAt;
        if (overlayView != null && (key.equals(overlayKey) || (key + "#cover").equals(overlayKey)))
            return true; // already on top (full lock, or instant cover swapping in)
        hideOverlay();
        try {
            WindowManager wm = (WindowManager) getSystemService(WINDOW_SERVICE);
            // 1) Instant opaque cover in the lock's own background colour,
            //    attached NOW. Building the full LockView (fonts, icons,
            //    ring, dhikr) took long enough for Facebook to show.
            android.widget.FrameLayout cover = new android.widget.FrameLayout(this);
            cover.setBackgroundColor(android.graphics.Color.parseColor(
                    "limit".equals(mode) ? "#170e02" : "manual".equals(mode) ? "#0d0620" : "#02120c"));
            wm.addView(cover, overlayParams());
            overlayView = cover;
            overlayKey = key + "#cover";
            // 2) Swap in the full lock screen next frame, under the cover.
            handler.post(() -> {
                if (!overlayKey.equals(key + "#cover")) return; // superseded/hidden
                try {
                    View view = LockView.build(this, mode,
                            app, limitMin, endAt, () -> {
                                // Sheikh 2026-12-23: open app FIRST, keep
                                // lock cover until app is on screen so the
                                // blocked app never glimpses.
                                Intent i = new Intent(this, MainActivity.class);
                                i.putExtra("qg_open", "prayer-lock");
                                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                                openingAppUntil = System.currentTimeMillis() + 4000;
                                try { startActivity(i); } catch (Exception ignored) {}
                                handler.postDelayed(this::hideOverlay, 350);
                            }, false, null, pkgs, mins);
                    WindowManager wm2 = (WindowManager) getSystemService(WINDOW_SERVICE);
                    wm2.addView(view, overlayParams());
                    View old = overlayView;
                    overlayView = view;
                    overlayKey = key;
                    if (old != null && old != view) {
                        try { wm2.removeView(old); } catch (Exception ignored) {}
                    }
                } catch (Exception ignored) { /* cover stays: still blocked */ }
            });
            return true;
        } catch (Exception ignored) { overlayView = null; overlayKey = ""; return false; }
    }

    private void hideOverlay() {
        if (overlayView == null) return;
        try {
            WindowManager wm = (WindowManager) getSystemService(WINDOW_SERVICE);
            wm.removeView(overlayView);
        } catch (Exception ignored) {}
        overlayView = null;
        overlayKey = "";
    }

    private String appLabel(String pkg) {
        switch (pkg) {
            case "com.facebook.katana": case "com.facebook.lite": return "Facebook";
            case "com.google.android.youtube": return "YouTube";
            case "com.zhiliaoapp.musically": case "com.ss.android.ugc.trill": return "TikTok";
            case "com.instagram.android": return "Instagram";
            case "com.instagram.barcelona": return "Threads";
            case "org.telegram.messenger": case "org.thunderdog.challegram": return "Telegram";
            case "com.whatsapp": case "com.whatsapp.w4b": return "WhatsApp";
            case "com.facebook.orca": case "com.facebook.mlite": return "Messenger";
            case "com.twitter.android": return "X";
            case "com.snapchat.android": return "Snapchat";
            case "com.reddit.frontpage": return "Reddit";
            case "com.pinterest": return "Pinterest";
            case "com.linkedin.android": return "LinkedIn";
            case "com.discord": return "Discord";
            case "com.imo.android.imoim": return "imo";
            case "com.viber.voip": return "Viber";
            default: {
                String fam = socialFamily(pkg);
                if (fam != null) return fam;
                if (CLONE_CONTAINERS.contains(pkg)) return "Facebook";
                return LockView.appName(this, pkg);
            }
        }
    }

    // Foreground time of one package since local midnight, from usage events.
    private long todayForegroundMs(String pkg) {
        try {
            Calendar cal = Calendar.getInstance();
            cal.set(Calendar.HOUR_OF_DAY, 0);
            cal.set(Calendar.MINUTE, 0);
            cal.set(Calendar.SECOND, 0);
            cal.set(Calendar.MILLISECOND, 0);
            long begin = cal.getTimeInMillis();
            long end = System.currentTimeMillis();
            UsageStatsManager usm = (UsageStatsManager) getSystemService(Context.USAGE_STATS_SERVICE);
            UsageEvents events = usm.queryEvents(begin, end);
            UsageEvents.Event e = new UsageEvents.Event();
            // Depth per activity class: in-app transitions (A->B) must not
            // close the interval; count while any class is resumed.
            long total = 0;
            long resumedAt = -1;
            java.util.HashSet<String> open = new java.util.HashSet<>();
            while (events.hasNextEvent()) {
                events.getNextEvent(e);
                if (!pkg.equals(e.getPackageName())) continue;
                int type = e.getEventType();
                String cls = e.getClassName() == null ? pkg : e.getClassName();
                if (type == UsageEvents.Event.ACTIVITY_RESUMED) {
                    if (open.isEmpty()) resumedAt = e.getTimeStamp();
                    open.add(cls);
                } else if (type == UsageEvents.Event.ACTIVITY_PAUSED) {
                    open.remove(cls);
                    if (open.isEmpty() && resumedAt >= 0) {
                        total += Math.max(0, e.getTimeStamp() - resumedAt);
                        resumedAt = -1;
                    }
                }
            }
            if (resumedAt >= 0) total += Math.max(0, end - resumedAt);
            return total;
        } catch (Exception ex) { return 0; }
    }

    // Reads new usage events into fgResumedAt / fgPausedAt.
    private void scanUsage(long end) {
        try {
            UsageStatsManager usm = (UsageStatsManager) getSystemService(Context.USAGE_STATS_SERVICE);
            // First scan: last 24h, so an app opened long before the lock
            // window/service started is still recognised as foreground.
            // Later scans: only events since the previous scan (2s overlap,
            // re-reading an event is harmless as we keep max timestamps).
            long begin = fgScanFrom == 0 ? end - 24 * 3600_000L : fgScanFrom - 2000L;
            UsageEvents events = usm.queryEvents(begin, end);
            UsageEvents.Event e = new UsageEvents.Event();
            while (events.hasNextEvent()) {
                events.getNextEvent(e);
                String pkg = e.getPackageName();
                if (pkg == null) continue;
                int type = e.getEventType();
                long at = e.getTimeStamp();
                if (type == UsageEvents.Event.ACTIVITY_RESUMED || type == 1 /* MOVE_TO_FOREGROUND */) {
                    Long cur = fgResumedAt.get(pkg);
                    if (cur == null || at > cur) fgResumedAt.put(pkg, at);
                } else if (type == UsageEvents.Event.ACTIVITY_PAUSED
                        || type == 2 /* MOVE_TO_BACKGROUND */) {
                    // ACTIVITY_STOPPED deliberately ignored: delayed stop of a
                    // previous in-app activity made Facebook look backgrounded.
                    Long cur = fgPausedAt.get(pkg);
                    if (cur == null || at > cur) fgPausedAt.put(pkg, at);
                }
            }
            fgScanFrom = end;
            lastFgQueryAt = end;
        } catch (Exception ignored) {}
    }

    // The app on screen again after Home/Recents, or null if still out.
    // The newest resume wins (launcher included); 1.5s slack covers a late
    // launcher event arriving after the app has already resumed.
    static String returnedApp(java.util.Map<String, Long> resumedAt,
            java.util.Map<String, Long> pausedAt, long leftAt) {
        String top = null; long topAt = 0;
        for (java.util.Map.Entry<String, Long> en : resumedAt.entrySet()) {
            if (isTransient(en.getKey())) continue;
            long resumed = en.getValue();
            Long paused = pausedAt.get(en.getKey());
            if (paused != null && paused > resumed) continue;
            if (resumed > topAt) { topAt = resumed; top = en.getKey(); }
        }
        if (top == null || topAt < leftAt - 1500L) return null;
        String low = top.toLowerCase(java.util.Locale.ROOT);
        if (low.contains("launcher") || low.contains("recents")) return null;
        return top;
    }

    private String foregroundApp() {
        try {
            long end = System.currentTimeMillis();
            // Accessibility hint wins while fresh: it fires as the window
            // opens, so the overlay covers the blocked app instantly
            // instead of after the next UsageStats poll (the old 700ms
            // cache + 250ms tick let Facebook show for 1-2 seconds).
            if (exitedLock) {
                // Reopening from Recents often sends NO window-state event
                // (and WINDOWS_CHANGED carries no package), so the "left the
                // app" flag stayed set and the lock came late. Ask UsageStats
                // whether an app has really resumed since we left.
                if (end - lastFgQueryAt >= 30) scanUsage(end);
                String back = returnedApp(fgResumedAt, fgPausedAt, leftLockAt);
                if (back == null) return "com.android.launcher";
                exitedLock = false;
                hintPkg = back;
                hintAt = end;
                lastFg = back;
                return back;
            }
            String hint = hintPkg;
            if (hint != null && end - hintAt < 4000) { lastFg = hint; return hint; }
            // While the lock overlay is up, the hinted blocked app is still
            // underneath it (edge panel/shade events are ignored above);
            // do not let stale UsageStats talk us into hiding the lock.
            if (hint != null && overlayView != null) { lastFg = hint; return hint; }
            if (end - lastFgQueryAt < 50) return lastFg;
            scanUsage(end);
            // Foreground = latest RESUMED package that has not since paused.
            // 1.5s tolerance covers in-app activity transitions, where the old
            // activity's PAUSED can land just after the new one's RESUMED.
            String fg = null; long fgAt = 0;
            for (java.util.Map.Entry<String, Long> en : fgResumedAt.entrySet()) {
                if (isTransient(en.getKey())) continue; // sidebar/shade != leaving
                long resumed = en.getValue();
                Long paused = fgPausedAt.get(en.getKey());
                if (paused != null && paused > resumed + 1500L) continue;
                if (resumed > fgAt) { fgAt = resumed; fg = en.getKey(); }
            }
            lastFg = fg;
            return fg;
        } catch (Exception ex) { return lastFg; }
    }

    private void scheduleRestart() {
        try {
            SharedPreferences p = getSharedPreferences("qirvoglow", MODE_PRIVATE);
            boolean need = p.getBoolean("lock_enabled", false)
                || p.getBoolean("lock_dnd", false)
                || p.getBoolean("summary_enabled", false)
                || PrayerSilent.isApplied(this)
                || !p.getString("daily_limits", "").trim().isEmpty()
                || p.getLong("lock_test_until", 0) > System.currentTimeMillis();
            if (!need) return;
            android.app.AlarmManager am = (android.app.AlarmManager) getSystemService(ALARM_SERVICE);
            Intent i = new Intent(this, BootReceiver.class);
            PendingIntent pi = PendingIntent.getBroadcast(this, 55, i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            long at = System.currentTimeMillis() + 60_000L;
            try { am.setExactAndAllowWhileIdle(android.app.AlarmManager.RTC_WAKEUP, at, pi); }
            catch (Exception ex) { am.setAndAllowWhileIdle(android.app.AlarmManager.RTC_WAKEUP, at, pi); }
        } catch (Exception ignored) {}
    }
    @Override public void onTaskRemoved(Intent rootIntent) { scheduleRestart(); super.onTaskRemoved(rootIntent); }

    // Android 10+ blocks startActivity from a background service unless the app
    // has SYSTEM_ALERT_WINDOW. A full-screen-intent notification is exempt, so
    // fire both: direct launch (works with overlay) + full-screen notification.
    private void showBlock(String mode, String app, int limitMin, String pkgs, String mins, long endAt) {
        Intent i = new Intent(this, BlockActivity.class);
        if (mode != null) { i.putExtra("mode", mode); i.putExtra("app", app); i.putExtra("limitMin", limitMin); i.putExtra("pkgs", pkgs); i.putExtra("mins", mins); i.putExtra("endAt", endAt); }
        boolean manual = "manual".equals(mode);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        try {
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            PendingIntent pi = PendingIntent.getActivity(this, 99, i,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            LockView.S L = LockView.strings(this);
            Notification.Builder b = new Notification.Builder(this, "prayer_lock_alert")
                    .setContentTitle(("limit".equals(mode) ? L.headLimit : manual ? L.headManual : L.headPrayer).replace("\n", " · "))
                    .setContentText("limit".equals(mode) ? (app + " · " + L.newDay) : L.focus)
                    .setSmallIcon(android.R.drawable.ic_lock_idle_lock)
                    .setCategory(Notification.CATEGORY_ALARM)
                    .setVisibility(Notification.VISIBILITY_PUBLIC)
                    .setAutoCancel(true)
                    .setContentIntent(pi)
                    .setFullScreenIntent(pi, true);
            nm.notify(99, b.build());
        } catch (Exception ignored) {}
        try { startActivity(i); } catch (Exception ignored) {}
    }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        // Watchdog/boot revive: if tick loop died, restart it (no duplicates).
        if (!running) { running = true; handler.removeCallbacks(tick); handler.post(tick); }
        scheduleRestart();
        return START_STICKY;
    }
    @Override public void onDestroy() {
        // Do not unsilence mid-prayer just because the service was killed:
        // persisted state + restore alarm end it at the window end, and the
        // watchdog revives this service to re-apply/confirm it.
        PrayerSilent.reconcileAfterBoot(this);
        scheduleRestart(); running = false; handler.removeCallbacks(tick); hideOverlay(); unmuteMedia();
        if (instance == this) instance = null;
        super.onDestroy(); }
    @Override public IBinder onBind(Intent intent) { return null; }
}
