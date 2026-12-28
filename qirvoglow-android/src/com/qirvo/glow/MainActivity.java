package com.qirvo.glow;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.GeolocationPermissions;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private WebView webView;
    private String pendingGeoOrigin;
    private GeolocationPermissions.Callback pendingGeoCallback;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Scroll raster: force GPU compositing + opaque window so WebView
        // tiles are pre-rasterised instead of blank patches mid-scroll.
        getWindow().setFlags(android.view.WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED,
                android.view.WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED);
        getWindow().setFormat(android.graphics.PixelFormat.OPAQUE);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#041410"));
        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#041410"));
        // No LAYER_TYPE_HARDWARE on the whole WebView: one giant hardware
        // layer exceeds texture limits on long pages -> blank patches.
        webView.setLayerType(android.view.View.LAYER_TYPE_NONE, null);
        webView.setOverScrollMode(android.view.View.OVER_SCROLL_NEVER);
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);
        if (android.os.Build.VERSION.SDK_INT >= 23) {
            webView.getSettings().setOffscreenPreRaster(true);
        }
        if (android.os.Build.VERSION.SDK_INT >= 26) {
            webView.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
        }
        root.addView(webView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);
        // Volume keys control media volume in-app, like other Quran apps.
        setVolumeControlStream(android.media.AudioManager.STREAM_MUSIC);

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setGeolocationEnabled(true);
        s.setLoadWithOverviewMode(false); // overview zoom-out rescales tiles -> blank patches
        s.setSupportZoom(false);
        s.setTextZoom(100);
        s.setUseWideViewPort(true);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);

        webView.addJavascriptInterface(new Bridge(), "QirvoBridge");
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
                if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                        || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED) {
                    callback.invoke(origin, true, false);
                } else {
                    pendingGeoOrigin = origin;
                    pendingGeoCallback = callback;
                    requestPermissions(new String[]{
                            Manifest.permission.ACCESS_FINE_LOCATION,
                            Manifest.permission.ACCESS_COARSE_LOCATION}, 42);
                }
            }
        });

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (HOST.equals(uri.getHost())) {
                    String path = uri.getPath();
                    if (path == null || path.equals("/")) path = "/index.html";
                    String assetPath = "www" + path;
                    try {
                        InputStream in = getAssets().open(assetPath);
                        Map<String, String> headers = new HashMap<>();
                        headers.put("Access-Control-Allow-Origin", "*");
                        // Hashed assets/fonts/audio: cache hard for instant
                        // reopen; index.html always fresh after updates.
                        headers.put("Cache-Control", path.endsWith(".html")
                                ? "no-cache" : "public, max-age=31536000, immutable");
                        return new WebResourceResponse(mimeFor(path), "UTF-8", 200, "OK", headers, in);
                    } catch (IOException e) {
                        // SPA fallback for unknown local paths
                        try {
                            InputStream in = getAssets().open("www/index.html");
                            return new WebResourceResponse("text/html", "UTF-8", in);
                        } catch (IOException ignored) {
                            return null;
                        }
                    }
                }
                return null; // external (Quran API, audio, fonts) loads normally
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (HOST.equals(uri.getHost())) return false;
                // Open external links in the browser
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                } catch (Exception ignored) { }
                return true;
            }
        });

        boolean openLock = "prayer-lock".equals(getIntent() != null ? getIntent().getStringExtra("qg_open") : null);
        if (savedInstanceState != null && !openLock) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl("https://" + HOST + "/index.html" + (openLock ? "?open=lock&autostart=1" : ""));
        }
    }


    private android.speech.tts.TextToSpeech tts;
    private boolean ttsReady = false;
    private boolean compassWanted = false;
    private float compassDeclination = 0f;
    private android.hardware.SensorEventListener compassListener = null;

    private void unregisterCompass() {
        if (compassListener == null) return;
        android.hardware.SensorManager sm = (android.hardware.SensorManager) getSystemService(SENSOR_SERVICE);
        if (sm != null) sm.unregisterListener(compassListener);
        compassListener = null;
    }

    /** Uses the phone's fused rotation sensor (steady); falls back to
     *  smoothed accelerometer + magnetometer on phones without it. */
    private void registerCompass() {
        if (compassListener != null) return;
        android.hardware.SensorManager sm = (android.hardware.SensorManager) getSystemService(SENSOR_SERVICE);
        if (sm == null) return;
        android.hardware.Sensor rot = sm.getDefaultSensor(android.hardware.Sensor.TYPE_ROTATION_VECTOR);
        android.hardware.Sensor acc = sm.getDefaultSensor(android.hardware.Sensor.TYPE_ACCELEROMETER);
        android.hardware.Sensor mag = sm.getDefaultSensor(android.hardware.Sensor.TYPE_MAGNETIC_FIELD);
        if (mag == null || (rot == null && acc == null)) {
            webView.evaluateJavascript("window.__qgCompassState && window.__qgCompassState(-1)", null);
            return;
        }
        final boolean fused = rot != null;
        final float[] gravity = new float[3];
        final float[] geomagnetic = new float[3];
        compassListener = new android.hardware.SensorEventListener() {
            private long sentAt = 0;
            public void onSensorChanged(android.hardware.SensorEvent event) {
                float[] R = new float[9];
                int type = event.sensor.getType();
                if (type == android.hardware.Sensor.TYPE_ROTATION_VECTOR) {
                    android.hardware.SensorManager.getRotationMatrixFromVector(R, event.values);
                } else if (type == android.hardware.Sensor.TYPE_MAGNETIC_FIELD) {
                    for (int k = 0; k < 3; k++) geomagnetic[k] += 0.15f * (event.values[k] - geomagnetic[k]);
                    return;
                } else {
                    for (int k = 0; k < 3; k++) gravity[k] += 0.15f * (event.values[k] - gravity[k]);
                    if (!android.hardware.SensorManager.getRotationMatrix(R, null, gravity, geomagnetic)) return;
                }
                long now = android.os.SystemClock.elapsedRealtime();
                if (now - sentAt < 100) return;
                sentAt = now;
                // Where the phone "points": its top edge when flat, the back camera when upright.
                // Adding both directions keeps the heading right at any tilt in between.
                double east = R[1] - R[2];
                double north = R[4] - R[5];
                if (Math.hypot(east, north) < 0.2) return;
                double deg = (Math.toDegrees(Math.atan2(east, north)) + compassDeclination + 720) % 360;
                webView.evaluateJavascript("window.__qgHeading && window.__qgHeading(" + deg + ")", null);
            }
            public void onAccuracyChanged(android.hardware.Sensor sensor, int accuracy) {
                if (sensor.getType() == android.hardware.Sensor.TYPE_MAGNETIC_FIELD)
                    webView.evaluateJavascript("window.__qgCompassState && window.__qgCompassState(" + accuracy + ")", null);
            }
        };
        if (fused) sm.registerListener(compassListener, rot, android.hardware.SensorManager.SENSOR_DELAY_UI);
        else sm.registerListener(compassListener, acc, android.hardware.SensorManager.SENSOR_DELAY_UI);
        // Also registered with the fused sensor: it reports when calibration is needed.
        sm.registerListener(compassListener, mag, android.hardware.SensorManager.SENSOR_DELAY_UI);
    }

    public class Bridge {
        /** Opening tilawat plays on the MEDIA stream (STREAM_MUSIC via
         *  WebView audio), so notification/ring volume being off must not
         *  silence it. Only guard: silent/vibrate ringer with NO headphones
         *  stays quiet on the speaker (mosque); with wired/Bluetooth/USB
         *  headphones connected it always plays, at the phone's own media
         *  volume. Sheikh's order 2026-12-22. */
        @android.webkit.JavascriptInterface
        public boolean shouldPlayOpeningAudio() {
            try {
                android.media.AudioManager am = (android.media.AudioManager) getSystemService(AUDIO_SERVICE);
                if (am == null) return true;
                if (am.getRingerMode() == android.media.AudioManager.RINGER_MODE_NORMAL) return true;
                return headphonesConnected(am);
            } catch (Exception e) { return true; }
        }

        private boolean headphonesConnected(android.media.AudioManager am) {
            try {
                android.media.AudioDeviceInfo[] devices =
                        am.getDevices(android.media.AudioManager.GET_DEVICES_OUTPUTS);
                if (devices != null) {
                    for (android.media.AudioDeviceInfo d : devices) {
                        int t = d.getType();
                        if (t == android.media.AudioDeviceInfo.TYPE_WIRED_HEADSET
                                || t == android.media.AudioDeviceInfo.TYPE_WIRED_HEADPHONES
                                || t == android.media.AudioDeviceInfo.TYPE_BLUETOOTH_A2DP
                                || t == android.media.AudioDeviceInfo.TYPE_BLUETOOTH_SCO
                                || t == android.media.AudioDeviceInfo.TYPE_USB_HEADSET
                                || t == android.media.AudioDeviceInfo.TYPE_HEARING_AID
                                || t == 26 /* TYPE_BLE_HEADSET, API 31+ */) {
                            return true;
                        }
                    }
                }
            } catch (Exception ignored) { }
            try { return am.isWiredHeadsetOn() || am.isBluetoothA2dpOn() || am.isBluetoothScoOn(); }
            catch (Exception e) { return false; }
        }

        @android.webkit.JavascriptInterface
        public void speak(final String text) { speakVoice(text, false); }

        private void applyVoice(boolean female) {
            boolean genderVoiceFound = false;
            try {
                java.util.Set<android.speech.tts.Voice> voices = tts.getVoices();
                if (voices != null) {
                    android.speech.tts.Voice arabicBase = null;
                    android.speech.tts.Voice genderMatch = null;
                    for (android.speech.tts.Voice v : voices) {
                        if (!v.getLocale().getLanguage().equals("ar")) continue;
                        if (arabicBase == null) arabicBase = v;
                        String n = v.getName().toLowerCase(java.util.Locale.US);
                        // Check female FIRST: "female" contains "male" and
                        // "woman" contains "man", so a naive male check
                        // matches female voices and Male sounded female.
                        boolean femaleVoice = n.contains("female") || n.contains("woman")
                                || n.contains("-f-") || n.endsWith("-f") || n.endsWith("f");
                        boolean maleVoice = !femaleVoice && (n.contains("male") || n.contains("man")
                                || n.contains("-m-") || n.endsWith("-m") || n.endsWith("m"));
                        if ((female && femaleVoice) || (!female && maleVoice)) { genderMatch = v; break; }
                    }
                    // Always reset to an Arabic base voice first, otherwise a
                    // previously chosen female voice stays active for Male.
                    android.speech.tts.Voice chosen = genderMatch != null ? genderMatch : arabicBase;
                    if (chosen != null) tts.setVoice(chosen);
                    genderVoiceFound = genderMatch != null;
                }
            } catch (Exception ignored) {}
            // Many phones ship only one (female-sounding) Arabic voice with
            // no gender in its name. Then pitch alone must carry the
            // difference: deep 0.55 for Male so it clearly sounds male,
            // not the old 0.8 which still sounded like the female voice.
            if (female) {
                tts.setPitch(1.25f);
                tts.setSpeechRate(0.78f);
            } else {
                tts.setPitch(genderVoiceFound ? 0.85f : 0.55f);
                tts.setSpeechRate(0.74f);
            }
        }
        @android.webkit.JavascriptInterface
        public void speakVoice(final String text, final boolean female) {
            runOnUiThread(() -> {
                if (tts == null) {
                    tts = new android.speech.tts.TextToSpeech(MainActivity.this, status -> {
                        ttsReady = status == android.speech.tts.TextToSpeech.SUCCESS;
                        if (ttsReady) {
                            tts.setLanguage(new java.util.Locale("ar"));
                            applyVoice(female);
                            tts.speak(text, android.speech.tts.TextToSpeech.QUEUE_FLUSH, null, "qg");
                        }
                    });
                } else if (ttsReady) {
                    tts.setLanguage(new java.util.Locale("ar"));
                    applyVoice(female);
                    tts.speak(text, android.speech.tts.TextToSpeech.QUEUE_FLUSH, null, "qg");
                }
            });
        }
        @android.webkit.JavascriptInterface
        public void setDhikrVoice(boolean on) {
            getSharedPreferences("qirvoglow", MODE_PRIVATE).edit().putBoolean("dhikr_voice", on).apply();
        }
        @android.webkit.JavascriptInterface
        public void stopSpeak() {
            runOnUiThread(() -> { if (tts != null) tts.stop(); });
        }

        @android.webkit.JavascriptInterface
        public void setPrayerLock(boolean enabled, int minutes, String offsetMinutes, String apps, String times) {
            getSharedPreferences("qirvoglow", MODE_PRIVATE).edit()
                .putBoolean("lock_enabled", enabled)
                .putInt("lock_minutes", minutes)
                .putString("lock_offsets", offsetMinutes == null ? "30,75,30,10,45" : offsetMinutes)
                .putString("lock_apps", apps == null ? "" : apps)
                .putString("lock_times", times == null ? "" : times)
                .commit();
            runOnUiThread(() -> {
                if (enabled) {
                    if (android.os.Build.VERSION.SDK_INT >= 33) {
                        requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 43);
                    }
                    Intent svc = new Intent(MainActivity.this, PrayerLockService.class);
                    if (android.os.Build.VERSION.SDK_INT >= 26) startForegroundService(svc); else startService(svc);
                } else if (!getSharedPreferences("qirvoglow", MODE_PRIVATE).getBoolean("lock_dnd", false)
                        && getSharedPreferences("qirvoglow", MODE_PRIVATE).getString("daily_limits", "").trim().isEmpty()
                        && getSharedPreferences("qirvoglow", MODE_PRIVATE).getLong("lock_test_until", 0) <= System.currentTimeMillis()) {
                    stopService(new Intent(MainActivity.this, PrayerLockService.class));
                }
            });
        }
        /** User's own mosque jamaat: minutes-of-day CSV [fajr..isha], -1 = auto. */
        @android.webkit.JavascriptInterface
        public void setCustomJamaat(String csv) {
            getSharedPreferences("qirvoglow", MODE_PRIVATE).edit()
                .putString("custom_jamaat", csv == null ? "" : csv)
                .commit();
        }
        /** Alarm list from the web UI; native code schedules and rings it. */
        @android.webkit.JavascriptInterface
        public void setAlarms(String json) {
            QirvoAlarm.save(MainActivity.this, json);
        }

        @android.webkit.JavascriptInterface
        public String getAlarmPermissions() {
            android.app.NotificationManager nm = (android.app.NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            boolean full = android.os.Build.VERSION.SDK_INT < 34 || nm.canUseFullScreenIntent();
            return "notif=" + (nm.areNotificationsEnabled() ? 1 : 0)
                    + ",exact=" + (QirvoAlarm.canExact(MainActivity.this) ? 1 : 0)
                    + ",full=" + (full ? 1 : 0)
                    + ",overlay=" + (android.provider.Settings.canDrawOverlays(MainActivity.this) ? 1 : 0);
        }

        @android.webkit.JavascriptInterface
        public void openAlarmPermission(final String which) {
            runOnUiThread(() -> {
                try {
                    Intent i;
                    android.net.Uri pkg = android.net.Uri.parse("package:" + getPackageName());
                    if ("overlay".equals(which)) {
                        i = new Intent(android.provider.Settings.ACTION_MANAGE_OVERLAY_PERMISSION, pkg);
                    } else if ("exact".equals(which) && android.os.Build.VERSION.SDK_INT >= 31) {
                        i = new Intent(android.provider.Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, pkg);
                    } else if ("full".equals(which) && android.os.Build.VERSION.SDK_INT >= 34) {
                        i = new Intent(android.provider.Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, pkg);
                    } else {
                        i = new Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                                .putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, getPackageName());
                    }
                    startActivity(i);
                } catch (Exception ignored) {}
            });
        }

        @android.webkit.JavascriptInterface
        public void testAlarm() {
            runOnUiThread(() -> {
                if (android.os.Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 43);
                }
                QirvoAlarm.setExact(MainActivity.this, QirvoAlarm.TEST_ID, System.currentTimeMillis() + 5000L);
            });
        }

        /** "Try it": rings this alarm's own screen and sound in 5 seconds. */
        @android.webkit.JavascriptInterface
        public void testAlarmFor(final String id) {
            runOnUiThread(() -> QirvoAlarm.setExact(MainActivity.this, QirvoAlarm.TEST_PREFIX + id, System.currentTimeMillis() + 5000L));
        }

        /** Lets the user choose an alarm sound: a phone tone or any audio file. */
        @android.webkit.JavascriptInterface
        public void pickAlarmSound(final String alarmId, final String kind) {
            runOnUiThread(() -> {
                try {
                    Intent i;
                    if ("tone".equals(kind)) {
                        i = new Intent(android.media.RingtoneManager.ACTION_RINGTONE_PICKER)
                                .putExtra(android.media.RingtoneManager.EXTRA_RINGTONE_TYPE, android.media.RingtoneManager.TYPE_ALL)
                                .putExtra(android.media.RingtoneManager.EXTRA_RINGTONE_SHOW_SILENT, false);
                    } else {
                        i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("audio/*");
                    }
                    getSharedPreferences("qirvoglow", MODE_PRIVATE).edit().putString("sound_for", alarmId).commit();
                    startActivityForResult(i, "tone".equals(kind) ? 71 : 72);
                } catch (Exception ignored) {}
            });
        }

        @android.webkit.JavascriptInterface
        public String consumePickedSound() {
            android.content.SharedPreferences p = getSharedPreferences("qirvoglow", MODE_PRIVATE);
            String v = p.getString("sound_picked", "");
            if (!v.isEmpty()) p.edit().remove("sound_picked").commit();
            return v;
        }

        /** True once after a Fajr alarm was dismissed (for the wake streak). */
        @android.webkit.JavascriptInterface
        public boolean consumeFajrWake() {
            boolean woke = QirvoAlarm.prefs(MainActivity.this).getBoolean("fajr_woke", false);
            if (woke) QirvoAlarm.prefs(MainActivity.this).edit().remove("fajr_woke").apply();
            return woke;
        }

        /** Location + method so native lock recomputes waqt daily itself. */
        @android.webkit.JavascriptInterface
        public void setLockLocation(double lat, double lng, double tz, String method,
                                    boolean hanafi, String country, boolean autoOffsets) {
            getSharedPreferences("qirvoglow", MODE_PRIVATE).edit()
                .putString("lock_lat", String.valueOf(lat))
                .putString("lock_lng", String.valueOf(lng))
                .putString("lock_tz", String.valueOf(tz))
                .putString("lock_method", method == null ? "Karachi" : method)
                .putBoolean("lock_hanafi", hanafi)
                .putString("lock_country", country == null ? "" : country)
                .putBoolean("lock_auto_offsets", autoOffsets)
                .commit();
        }
        @android.webkit.JavascriptInterface
        public void setDailyLimits(String csv) {
            getSharedPreferences("qirvoglow", MODE_PRIVATE).edit()
                .putString("daily_limits", csv == null ? "" : csv)
                .commit();
            runOnUiThread(() -> {
                boolean any = csv != null && !csv.trim().isEmpty();
                if (any) {
                    if (android.os.Build.VERSION.SDK_INT >= 33) {
                        requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 43);
                    }
                    Intent svc = new Intent(MainActivity.this, PrayerLockService.class);
                    if (android.os.Build.VERSION.SDK_INT >= 26) startForegroundService(svc); else startService(svc);
                } else if (!getSharedPreferences("qirvoglow", MODE_PRIVATE).getBoolean("lock_enabled", false)
                        && !getSharedPreferences("qirvoglow", MODE_PRIVATE).getBoolean("lock_dnd", false)
                        && getSharedPreferences("qirvoglow", MODE_PRIVATE).getLong("lock_test_until", 0) <= System.currentTimeMillis()) {
                    stopService(new Intent(MainActivity.this, PrayerLockService.class));
                }
            });
        }
        // Today's foreground seconds per package: "pkg:seconds,pkg:seconds" (empty if no Usage Access)
        @android.webkit.JavascriptInterface
        public String getTodayUsageCsv(String pkgsCsv) {
            try {
                java.util.Calendar cal = java.util.Calendar.getInstance();
                cal.set(java.util.Calendar.HOUR_OF_DAY, 0);
                cal.set(java.util.Calendar.MINUTE, 0);
                cal.set(java.util.Calendar.SECOND, 0);
                cal.set(java.util.Calendar.MILLISECOND, 0);
                long begin = cal.getTimeInMillis();
                long end = System.currentTimeMillis();
                android.app.usage.UsageStatsManager usm =
                    (android.app.usage.UsageStatsManager) getSystemService(USAGE_STATS_SERVICE);
                java.util.Set<String> wanted = new java.util.HashSet<>();
                for (String pkg : (pkgsCsv == null ? "" : pkgsCsv).split(",")) if (!pkg.trim().isEmpty()) wanted.add(pkg.trim());
                java.util.Map<String, Long> total = new java.util.HashMap<>();
                java.util.Map<String, Long> resumed = new java.util.HashMap<>();
                // Open activity classes per package: in-app transitions
                // (A pauses/stops after B resumes) must not close the
                // interval early — that undercounted today's usage.
                java.util.Map<String, java.util.HashSet<String>> open = new java.util.HashMap<>();
                android.app.usage.UsageEvents events = usm.queryEvents(begin, end);
                android.app.usage.UsageEvents.Event e = new android.app.usage.UsageEvents.Event();
                boolean any = false;
                while (events.hasNextEvent()) {
                    events.getNextEvent(e);
                    any = true;
                    String pkg = e.getPackageName();
                    if (!wanted.contains(pkg)) continue;
                    int type = e.getEventType();
                    String cls = e.getClassName() == null ? pkg : e.getClassName();
                    if (type == android.app.usage.UsageEvents.Event.ACTIVITY_RESUMED) {
                        java.util.HashSet<String> set = open.computeIfAbsent(pkg, k -> new java.util.HashSet<>());
                        if (set.isEmpty()) resumed.put(pkg, e.getTimeStamp());
                        set.add(cls);
                    } else if (type == android.app.usage.UsageEvents.Event.ACTIVITY_PAUSED) {
                        java.util.HashSet<String> set = open.get(pkg);
                        if (set != null) {
                            set.remove(cls);
                            if (set.isEmpty()) {
                                Long r = resumed.remove(pkg);
                                if (r != null) total.put(pkg, total.getOrDefault(pkg, 0L) + Math.max(0, e.getTimeStamp() - r));
                            }
                        }
                    }
                }
                if (!any) return "";
                for (java.util.Map.Entry<String, Long> en : resumed.entrySet()) {
                    total.put(en.getKey(), total.getOrDefault(en.getKey(), 0L) + Math.max(0, end - en.getValue()));
                }
                StringBuilder sb = new StringBuilder();
                for (String pkg : wanted) {
                    if (sb.length() > 0) sb.append(',');
                    sb.append(pkg).append(':').append(total.getOrDefault(pkg, 0L) / 1000L);
                }
                return sb.toString();
            } catch (Exception ex) { return ""; }
        }
        @android.webkit.JavascriptInterface
        public void setAppLanguage(String code) {
            getSharedPreferences("qirvoglow", MODE_PRIVATE).edit()
                .putString("app_language", code == null || code.isEmpty() ? "bn" : code).apply();
        }
        @android.webkit.JavascriptInterface
        public void testLock() {
            runOnUiThread(() -> startActivity(new Intent(MainActivity.this, BlockActivity.class).putExtra("preview", true)));
        }
        @android.webkit.JavascriptInterface
        public void testLockNow(String apps) { lockNow(2, apps); }
        @android.webkit.JavascriptInterface
        public void cancelLockNow() {
            getSharedPreferences("qirvoglow", MODE_PRIVATE).edit()
                .putLong("lock_test_until", 0)
                .commit();
        }
        @android.webkit.JavascriptInterface
        public void lockNow(int minutes, String apps) {
            int mins = Math.max(1, Math.min(24 * 60, minutes));
            getSharedPreferences("qirvoglow", MODE_PRIVATE).edit()
                .putString("lock_apps", apps == null ? "" : (apps.contains("com.facebook.katana") && !apps.contains("com.facebook.lite") ? apps + ",com.facebook.lite" : apps))
                .putInt("lock_manual_minutes", mins)
                .putLong("lock_test_until", System.currentTimeMillis() + mins * 60L * 1000L)
                .commit();
            runOnUiThread(() -> {
                Intent svc = new Intent(MainActivity.this, PrayerLockService.class);
                if (android.os.Build.VERSION.SDK_INT >= 26) startForegroundService(svc); else startService(svc);
            });
        }
        @android.webkit.JavascriptInterface
        public void setPrayerDnd(boolean on) {
            getSharedPreferences("qirvoglow", MODE_PRIVATE).edit().putBoolean("lock_dnd", on).commit();
            runOnUiThread(() -> {
                if (on) {
                    // Start the watcher now so it can enter silence exactly
                    // when the prayer window begins, app open or closed.
                    Intent svc = new Intent(MainActivity.this, PrayerLockService.class);
                    try {
                        if (android.os.Build.VERSION.SDK_INT >= 26) startForegroundService(svc);
                        else startService(svc);
                    } catch (Exception ignored) {}
                } else {
                    // Turning the toggle off restores sound immediately.
                    PrayerSilent.restore(MainActivity.this, true);
                }
            });
        }
        // ---- After-prayer summary (local only, opt-in) ----
        @android.webkit.JavascriptInterface
        public void setSummaryEnabled(boolean on) {
            PrayerSummary.setEnabled(MainActivity.this, on);
            if (on) runOnUiThread(() -> {
                // Watcher must run so the window start/end is tracked
                // even if app blocking / auto-silence are off.
                Intent svc = new Intent(MainActivity.this, PrayerLockService.class);
                try {
                    if (android.os.Build.VERSION.SDK_INT >= 26) startForegroundService(svc);
                    else startService(svc);
                } catch (Exception ignored) {}
            });
        }
        @android.webkit.JavascriptInterface
        public String getPrayerSummary() {
            try { return PrayerSummary.json(MainActivity.this); }
            catch (Exception e) { return "{\"ready\":false,\"calls\":[],\"msgs\":[]}"; }
        }
        @android.webkit.JavascriptInterface
        public void clearPrayerSummary() { PrayerSummary.clear(MainActivity.this); }
        @android.webkit.JavascriptInterface
        public void requestCallLogPermission() {
            runOnUiThread(() -> {
                try {
                    requestPermissions(new String[]{Manifest.permission.READ_CALL_LOG}, 44);
                } catch (Exception ignored) {}
            });
        }
        @android.webkit.JavascriptInterface
        public void openNotificationListenerSettings() {
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(
                        "android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS"));
                } catch (Exception ignored) {}
            });
        }
        @android.webkit.JavascriptInterface
        public void openDndAccess() {
            runOnUiThread(() -> {
                try { startActivity(new Intent(android.provider.Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS)); } catch (Exception ignored) {}
            });
        }
        @android.webkit.JavascriptInterface
        public void startCompass() {
            runOnUiThread(() -> { compassWanted = true; registerCompass(); });
        }
        @android.webkit.JavascriptInterface
        public void stopCompass() {
            runOnUiThread(() -> { compassWanted = false; unregisterCompass(); });
        }
        /** Magnetic north differs from true north by place; the Qibla bearing uses true north. */
        @android.webkit.JavascriptInterface
        public void setCompassPlace(double lat, double lng) {
            compassDeclination = new android.hardware.GeomagneticField(
                    (float) lat, (float) lng, 0f, System.currentTimeMillis()).getDeclination();
        }
        @android.webkit.JavascriptInterface
        public void openUsageAccess() {
            runOnUiThread(() -> {
                try { startActivity(new Intent(android.provider.Settings.ACTION_USAGE_ACCESS_SETTINGS)); } catch (Exception ignored) {}
            });
        }
        @android.webkit.JavascriptInterface
        public String getLockPermissions() {
            boolean usage = false;
            try {
                android.app.AppOpsManager ao = (android.app.AppOpsManager) getSystemService(APP_OPS_SERVICE);
                int mode = ao.checkOpNoThrow(android.app.AppOpsManager.OPSTR_GET_USAGE_STATS,
                        android.os.Process.myUid(), getPackageName());
                usage = mode == android.app.AppOpsManager.MODE_ALLOWED;
            } catch (Exception ignored) {}
            boolean overlay = false;
            try { overlay = android.provider.Settings.canDrawOverlays(MainActivity.this); } catch (Exception ignored) {}
            boolean notif = true;
            try {
                android.app.NotificationManager nm = (android.app.NotificationManager) getSystemService(NOTIFICATION_SERVICE);
                notif = nm.areNotificationsEnabled();
            } catch (Exception ignored) {}
            boolean battery = false;
            try {
                android.os.PowerManager pm = (android.os.PowerManager) getSystemService(POWER_SERVICE);
                battery = pm.isIgnoringBatteryOptimizations(getPackageName());
            } catch (Exception ignored) {}
            boolean access = false;
            try {
                String enabled = android.provider.Settings.Secure.getString(getContentResolver(),
                        android.provider.Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
                access = enabled != null && enabled.contains(getPackageName() + "/"
                        + LockAccessibilityService.class.getName());
            } catch (Exception ignored) {}
            boolean admin = false;
            try {
                android.app.admin.DevicePolicyManager dpm = (android.app.admin.DevicePolicyManager) getSystemService(DEVICE_POLICY_SERVICE);
                admin = dpm.isAdminActive(new android.content.ComponentName(MainActivity.this, QirvoDeviceAdminReceiver.class));
            } catch (Exception ignored) {}
            boolean dnd = false;
            try {
                android.app.NotificationManager nm = (android.app.NotificationManager) getSystemService(NOTIFICATION_SERVICE);
                dnd = nm.isNotificationPolicyAccessGranted();
            } catch (Exception ignored) {}
            return "usage=" + (usage?1:0) + ",overlay=" + (overlay?1:0) + ",notif=" + (notif?1:0) + ",battery=" + (battery?1:0)
                    + ",access=" + (access?1:0) + ",admin=" + (admin?1:0) + ",dnd=" + (dnd?1:0)
                    + ",calllog=" + (PrayerSummary.callLogGranted(MainActivity.this)?1:0)
                    + ",listener=" + (PrayerSummary.listenerGranted(MainActivity.this)?1:0);
        }
        @android.webkit.JavascriptInterface
        public void openBatterySettings() {
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(android.provider.Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
                        Uri.parse("package:" + getPackageName())));
                } catch (Exception e) {
                    try { startActivity(new Intent(android.provider.Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)); } catch (Exception ignored) {}
                }
            });
        }
        @android.webkit.JavascriptInterface
        public void openAccessibilitySettings() {
            runOnUiThread(() -> {
                try { startActivity(new Intent(android.provider.Settings.ACTION_ACCESSIBILITY_SETTINGS)); } catch (Exception ignored) {}
            });
        }
        @android.webkit.JavascriptInterface
        public void setDeviceAdmin(boolean enable) {
            runOnUiThread(() -> {
                try {
                    android.content.ComponentName comp = new android.content.ComponentName(MainActivity.this, QirvoDeviceAdminReceiver.class);
                    if (enable) {
                        Intent i = new Intent(android.app.admin.DevicePolicyManager.ACTION_ADD_DEVICE_ADMIN);
                        i.putExtra(android.app.admin.DevicePolicyManager.EXTRA_DEVICE_ADMIN, comp);
                        i.putExtra(android.app.admin.DevicePolicyManager.EXTRA_ADD_EXPLANATION,
                                "While this is ON, QirvoGlow cannot be uninstalled. Turn it OFF first (Prayer Lock page) if you ever want to delete the app.");
                        startActivity(i);
                    } else {
                        android.app.admin.DevicePolicyManager dpm = (android.app.admin.DevicePolicyManager) getSystemService(DEVICE_POLICY_SERVICE);
                        dpm.removeActiveAdmin(comp);
                    }
                } catch (Exception ignored) {}
            });
        }
        @android.webkit.JavascriptInterface
        public void openOverlay() {
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(android.provider.Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                        Uri.parse("package:" + getPackageName())));
                } catch (Exception ignored) {}
            });
        }
    }

    private String mimeFor(String path) {
        if (path.endsWith(".html")) return "text/html";
        if (path.endsWith(".js")) return "application/javascript";
        if (path.endsWith(".css")) return "text/css";
        if (path.endsWith(".json") || path.endsWith(".webmanifest")) return "application/json";
        if (path.endsWith(".svg")) return "image/svg+xml";
        if (path.endsWith(".png")) return "image/png";
        if (path.endsWith(".jpg") || path.endsWith(".jpeg")) return "image/jpeg";
        if (path.endsWith(".woff2")) return "font/woff2";
        if (path.endsWith(".woff")) return "font/woff";
        if (path.endsWith(".ttf")) return "font/ttf";
        if (path.endsWith(".mp3")) return "audio/mpeg";
        return "application/octet-stream";
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == 42 && pendingGeoCallback != null) {
            boolean granted = false;
            for (int r : grantResults) if (r == PackageManager.PERMISSION_GRANTED) granted = true;
            pendingGeoCallback.invoke(pendingGeoOrigin, granted, false);
            pendingGeoCallback = null;
            pendingGeoOrigin = null;
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if ((requestCode != 71 && requestCode != 72) || resultCode != RESULT_OK || data == null) return;
        final Uri uri = requestCode == 71
                ? (Uri) data.getParcelableExtra(android.media.RingtoneManager.EXTRA_RINGTONE_PICKED_URI)
                : data.getData();
        final String id = getSharedPreferences("qirvoglow", MODE_PRIVATE).getString("sound_for", "");
        if (uri == null || id.isEmpty()) return;
        final boolean tone = requestCode == 71;
        new Thread(() -> keepSound(id, uri, tone)).start();
    }

    /** Copies the chosen audio into the app, so it still rings if the original moves. */
    private void keepSound(String id, Uri uri, boolean tone) {
        String name = "";
        try {
            if (tone) {
                name = android.media.RingtoneManager.getRingtone(this, uri).getTitle(this);
            } else {
                android.database.Cursor c = getContentResolver().query(uri,
                        new String[]{android.provider.OpenableColumns.DISPLAY_NAME}, null, null, null);
                if (c != null) {
                    if (c.moveToFirst()) name = c.getString(0);
                    c.close();
                }
            }
        } catch (Exception ignored) {}
        String saved = uri.toString();
        try {
            java.io.File dir = new java.io.File(getFilesDir(), "alarm_sounds");
            dir.mkdirs();
            String safe = id.replaceAll("[^A-Za-z0-9-]", "_");
            java.io.File out = new java.io.File(dir, safe + "_" + System.currentTimeMillis());
            try (InputStream in = getContentResolver().openInputStream(uri);
                 java.io.OutputStream os = new java.io.FileOutputStream(out)) {
                byte[] buf = new byte[65536];
                long total = 0;
                int n;
                while ((n = in.read(buf)) > 0) {
                    total += n;
                    if (total > 30L * 1024 * 1024) throw new IOException("too large");
                    os.write(buf, 0, n);
                }
            } catch (Exception e) {
                out.delete();
                throw e;
            }
            java.io.File[] old = dir.listFiles();
            if (old != null) for (java.io.File f : old) {
                if (f.getName().startsWith(safe + "_") && !f.equals(out)) f.delete();
            }
            saved = Uri.fromFile(out).toString();
        } catch (Exception e) {
            if (!tone) {
                runOnUiThread(() -> android.widget.Toast.makeText(this, "\u26a0 " + uri.getLastPathSegment(), android.widget.Toast.LENGTH_LONG).show());
                return;
            }
        }
        try {
            String json = new org.json.JSONObject().put("id", id).put("sound", saved).put("name", name == null ? "" : name).toString();
            getSharedPreferences("qirvoglow", MODE_PRIVATE).edit().putString("sound_picked", json).commit();
            runOnUiThread(() -> {
                if (webView != null) webView.evaluateJavascript("window.__qgSoundPicked && window.__qgSoundPicked()", null);
            });
        } catch (Exception ignored) {}
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (intent != null && "prayer-lock".equals(intent.getStringExtra("qg_open")) && webView != null) {
            webView.evaluateJavascript("window.__qgOpenPrayerLock && window.__qgOpenPrayerLock()", null);
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) webView.saveState(outState);
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onPause() {
        unregisterCompass();
        if (webView != null) webView.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (compassWanted) registerCompass();
        QirvoAlarm.scheduleAll(this);
        try {
            android.content.SharedPreferences p = getSharedPreferences("qirvoglow", MODE_PRIVATE);
            if (p.getBoolean("lock_enabled", false) || p.getBoolean("lock_dnd", false)
                    || p.getBoolean("summary_enabled", false)
                    || PrayerSilent.isApplied(this)
                    || !p.getString("daily_limits", "").trim().isEmpty()
                    || p.getLong("lock_test_until", 0) > System.currentTimeMillis()) {
                Intent svc = new Intent(this, PrayerLockService.class);
                if (android.os.Build.VERSION.SDK_INT >= 26) startForegroundService(svc); else startService(svc);
            }
        } catch (Exception ignored) {}
        if (webView != null) webView.onResume();
    }

    @Override
    protected void onDestroy() {
        try {
            if (compassListener != null) {
                android.hardware.SensorManager sm = (android.hardware.SensorManager) getSystemService(SENSOR_SERVICE);
                if (sm != null) sm.unregisterListener(compassListener);
                compassListener = null;
            }
        } catch (Exception ignored) {}
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
