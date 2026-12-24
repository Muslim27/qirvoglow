package com.qirvo.glow;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import android.os.Bundle;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextClock;
import android.widget.TextView;
import org.json.JSONObject;
import java.util.Random;

/** Full screen "wake up" page with the chosen dismiss challenge. */
public class AlarmActivity extends Activity implements SensorEventListener {
    private static final int SHAKES = 5;
    private String id;
    private String challenge;
    private JSONObject text;
    private EditText input;
    private TextView prompt;
    private int a, b, shakes;
    private long lastShake;
    private SensorManager sensors;

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true); }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
                | WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        build(getIntent());
    }

    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        build(i);
    }

    private String t(String key, String fallback) {
        return text == null ? fallback : text.optString(key, fallback);
    }

    private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    private void build(Intent intent) {
        id = intent.getStringExtra(QirvoAlarm.EXTRA_ID);
        if (id == null) { finish(); return; }
        JSONObject alarm = QirvoAlarm.find(this, id);
        text = QirvoAlarm.config(this).optJSONObject("text");
        challenge = alarm.optString("challenge", "none");
        shakes = 0;
        input = null;

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER);
        root.setPadding(dp(28), dp(36), dp(28), dp(36));
        root.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,
                new int[]{Color.parseColor("#0f5c41"), Color.parseColor("#03150f")}));

        TextClock clock = new TextClock(this);
        clock.setFormat12Hour("h:mm");
        clock.setFormat24Hour("HH:mm");
        style(clock, 76, "#fff6dc");
        root.addView(clock);
        root.addView(label(alarm.optString("label", t("alarm", "Alarm")), 26, "#f6dc93"));
        root.addView(label(t("wake", "Wake up"), 15, "#b7d8ca"));

        prompt = label("", 18, "#ffffff");
        prompt.setPadding(0, dp(30), 0, dp(10));
        root.addView(prompt);

        if ("math".equals(challenge)) {
            Random r = new Random();
            a = 4 + r.nextInt(8);
            b = 3 + r.nextInt(8);
            prompt.setText(a + " + " + b + " = ?");
            input = field(InputType.TYPE_CLASS_NUMBER);
            root.addView(input);
        } else if ("phrase".equals(challenge)) {
            prompt.setText(t("phrase", "Type: Alhamdulillah"));
            input = field(InputType.TYPE_CLASS_TEXT);
            root.addView(input);
        } else if ("shake".equals(challenge)) {
            showShakes();
            Button tap = button(t("shake", "Shake / Tap"), "#1f8f62", "#ffffff");
            tap.setOnClickListener(v -> countShake());
            root.addView(tap, row());
        }

        Button stop = button(t("dismiss", "Dismiss"), "#e8c877", "#1c1403");
        stop.setOnClickListener(v -> tryDismiss());
        root.addView(stop, row());

        Button snooze = button(t("snooze", "Snooze 5 min"), "#163d30", "#e6f4ee");
        snooze.setOnClickListener(v -> {
            String base = id.startsWith(QirvoAlarm.SNOOZE_PREFIX) ? id.substring(QirvoAlarm.SNOOZE_PREFIX.length()) : id;
            QirvoAlarm.setExact(this, QirvoAlarm.SNOOZE_PREFIX + base, System.currentTimeMillis() + 5 * 60000L);
            close();
        });
        root.addView(snooze, row());
        setContentView(root);
    }

    private void style(TextView v, int sp, String color) {
        v.setTextSize(sp);
        v.setTextColor(Color.parseColor(color));
        v.setGravity(Gravity.CENTER);
    }

    private TextView label(String s, int sp, String color) {
        TextView v = new TextView(this);
        v.setText(s);
        style(v, sp, color);
        v.setPadding(0, dp(6), 0, 0);
        return v;
    }

    private GradientDrawable round(String color) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(Color.parseColor(color));
        g.setCornerRadius(dp(18));
        return g;
    }

    private EditText field(int type) {
        EditText e = new EditText(this);
        e.setInputType(type);
        style(e, 22, "#ffffff");
        e.setBackground(round("#1b4a3a"));
        e.setPadding(dp(12), dp(14), dp(12), dp(14));
        e.setLayoutParams(row());
        return e;
    }

    private Button button(String s, String bg, String fg) {
        Button v = new Button(this);
        v.setText(s);
        v.setAllCaps(false);
        style(v, 17, fg);
        v.setBackground(round(bg));
        v.setMinHeight(dp(56));
        return v;
    }

    private LinearLayout.LayoutParams row() {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        p.topMargin = dp(12);
        return p;
    }

    private void showShakes() { prompt.setText(t("shake", "Shake / Tap") + "  " + shakes + " / " + SHAKES); }

    private void countShake() {
        if (shakes < SHAKES) shakes++;
        showShakes();
    }

    private void tryDismiss() {
        boolean ok = true;
        if (input != null) {
            String typed = input.getText().toString().trim();
            ok = "math".equals(challenge) ? typed.equals(String.valueOf(a + b)) : typed.equalsIgnoreCase("alhamdulillah");
        } else if ("shake".equals(challenge)) {
            ok = shakes >= SHAKES;
        }
        if (!ok) {
            if (input != null) { input.setText(""); input.setError(t("wrong", "Try again")); }
            return;
        }
        if (id.endsWith("fajr")) {
            QirvoAlarm.prefs(this).edit().putBoolean("fajr_woke", true).apply();
        }
        close();
    }

    private void close() {
        stopService(new Intent(this, AlarmRingService.class));
        finish();
    }

    @Override public void onBackPressed() { /* finish the challenge or snooze */ }

    @Override protected void onResume() {
        super.onResume();
        sensors = (SensorManager) getSystemService(SENSOR_SERVICE);
        Sensor s = sensors.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
        if (s != null) sensors.registerListener(this, s, SensorManager.SENSOR_DELAY_UI);
    }

    @Override protected void onPause() {
        if (sensors != null) sensors.unregisterListener(this);
        super.onPause();
    }

    @Override public void onSensorChanged(SensorEvent e) {
        if (!"shake".equals(challenge)) return;
        float x = e.values[0], y = e.values[1], z = e.values[2];
        double g = Math.sqrt(x * x + y * y + z * z) / SensorManager.GRAVITY_EARTH;
        long now = System.currentTimeMillis();
        if (g > 2.0 && now - lastShake > 450) { lastShake = now; countShake(); }
    }

    @Override public void onAccuracyChanged(Sensor s, int accuracy) {}
}
