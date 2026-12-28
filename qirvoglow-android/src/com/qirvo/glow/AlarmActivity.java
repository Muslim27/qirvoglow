package com.qirvo.glow;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.Shader;
import android.graphics.Typeface;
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
import android.widget.FrameLayout;
import android.widget.ScrollView;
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
    private TextView prompt, dots;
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
        dots = null;
        Typeface arabicFont;
        try { arabicFont = Typeface.createFromAsset(getAssets(), "www/fonts/ScheherazadeNew-Bold.ttf"); }
        catch (Exception e) { arabicFont = Typeface.SERIF; }

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER_HORIZONTAL);
        root.setPadding(dp(30), dp(54), dp(30), dp(34));

        TextView arabic = label(alarm.optString("arabic", "\u0628\u0650\u0633\u0652\u0645\u0650 \u0627\u0644\u0644\u0651\u064E\u0647\u0650"), 30, "#e9c97c");
        arabic.setTypeface(arabicFont);
        root.addView(arabic);

        LinearLayout time = new LinearLayout(this);
        time.setGravity(Gravity.CENTER_HORIZONTAL);
        boolean h24 = android.text.format.DateFormat.is24HourFormat(this);
        TextClock clock = new TextClock(this);
        clock.setFormat12Hour("h:mm");
        clock.setFormat24Hour("HH:mm");
        style(clock, 74, "#fff8e6");
        clock.setTypeface(Typeface.create("sans-serif-medium", Typeface.BOLD));
        clock.setShadowLayer(dp(14), 0, 0, 0x88ffd678);
        time.addView(clock);
        if (!h24) {
            TextClock ampm = new TextClock(this);
            ampm.setFormat12Hour("a");
            ampm.setFormat24Hour("a");
            style(ampm, 20, "#e9c97c");
            ampm.setPadding(dp(8), 0, 0, 0);
            time.addView(ampm);
        }
        root.addView(time);

        TextView title = label(alarm.optString("ringTitle", alarm.optString("label", t("alarm", "Alarm"))), 26, "#ffe7a6");
        title.setTypeface(Typeface.DEFAULT_BOLD);
        root.addView(title);
        root.addView(label(alarm.optString("ringBody", t("wake", "Wake up")), 16, "#cdd6f5"));

        View space = new View(this);
        root.addView(space, new LinearLayout.LayoutParams(1, 0, 1f));

        prompt = label("", 17, "#ffffff");
        prompt.setTypeface(Typeface.DEFAULT_BOLD);
        prompt.setPadding(0, dp(18), 0, dp(4));
        root.addView(prompt);

        boolean shake = "shake".equals(challenge);
        if ("math".equals(challenge)) {
            Random r = new Random();
            a = 4 + r.nextInt(8);
            b = 3 + r.nextInt(8);
            prompt.setText(t("mathTitle", "Solve this to stop"));
            TextView sum = label(a + " + " + b + " = ?", 34, "#fff8e6");
            sum.setTypeface(Typeface.DEFAULT_BOLD);
            root.addView(sum);
            input = field(InputType.TYPE_CLASS_NUMBER);
            root.addView(input);
        } else if ("phrase".equals(challenge)) {
            prompt.setText(t("phraseTitle", "Type this word to stop"));
            TextView word = label("Alhamdulillah", 28, "#ffe7a6");
            word.setTypeface(Typeface.DEFAULT_BOLD);
            root.addView(word);
            input = field(InputType.TYPE_CLASS_TEXT);
            root.addView(input);
        } else if (shake) {
            prompt.setText(t("shakeTitle", "Shake the phone 5 times to stop"));
            dots = label("", 34, "#e9c97c");
            root.addView(dots);
            showShakes();
            Button tap = button(t("shakeTap", "Or tap here 5 times"), GOLD, "#14204a", null);
            tap.setOnClickListener(v -> countShake());
            root.addView(tap, row());
        }

        if (!shake) {
            Button stop = button("\u2713  " + t("dismiss", "Dismiss"), GOLD, "#14204a", null);
            stop.setTextSize(19);
            stop.setMinHeight(dp(66));
            stop.setOnClickListener(v -> tryDismiss());
            root.addView(stop, row());
        }

        Button snooze = button("\uD83D\uDE34  " + t("snooze", "Snooze 5 min"), new int[]{0x22ffffff, 0x11ffffff}, "#e8ecfb", "#99d8b268");
        snooze.setOnClickListener(v -> {
            String base = id.startsWith(QirvoAlarm.SNOOZE_PREFIX) ? id.substring(QirvoAlarm.SNOOZE_PREFIX.length()) : id;
            QirvoAlarm.setExact(this, QirvoAlarm.SNOOZE_PREFIX + base, System.currentTimeMillis() + 5 * 60000L);
            close();
        });
        root.addView(snooze, row());

        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        scroll.addView(root, new ScrollView.LayoutParams(ScrollView.LayoutParams.MATCH_PARENT, ScrollView.LayoutParams.WRAP_CONTENT));
        FrameLayout page = new FrameLayout(this);
        page.addView(new Backdrop(this, arabicFont));
        page.addView(scroll);
        setContentView(page);
        getWindow().setStatusBarColor(Color.parseColor("#1b2858"));
        getWindow().setNavigationBarColor(Color.parseColor("#05081a"));
    }

    private static final int[] GOLD = {0xfffdeec0, 0xffd3a84a};

    /** Night-blue sky, gold mihrab arch, star lattice and faint calligraphy. */
    private static final class Backdrop extends View {
        private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Typeface arabic;
        Backdrop(Context c, Typeface arabic) { super(c); this.arabic = arabic; }

        @Override protected void onDraw(Canvas c) {
            float w = getWidth(), h = getHeight(), d = getResources().getDisplayMetrics().density;
            p.setStyle(Paint.Style.FILL);
            p.setShader(new LinearGradient(0, 0, 0, h, new int[]{0xff1b2858, 0xff0c1232, 0xff05081a}, null, Shader.TileMode.CLAMP));
            c.drawRect(0, 0, w, h, p);
            p.setShader(new RadialGradient(w / 2, h * 0.2f, w * 0.75f, 0x555f7fe0, 0x00000000, Shader.TileMode.CLAMP));
            c.drawRect(0, 0, w, h, p);
            p.setShader(null);

            // Eight-pointed star lattice.
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(d);
            p.setColor(0x17e6c67c);
            float step = w / 5f, r = step * 0.3f;
            for (float y = 0; y < h + step; y += step) {
                for (float x = 0; x < w + step; x += step) {
                    c.drawRect(x - r, y - r, x + r, y + r, p);
                    c.save();
                    c.rotate(45, x, y);
                    c.drawRect(x - r, y - r, x + r, y + r, p);
                    c.restore();
                }
            }

            // Large faint calligraphy.
            p.setStyle(Paint.Style.FILL);
            p.setTypeface(arabic);
            p.setTextAlign(Paint.Align.CENTER);
            p.setColor(0x14f2d89d);
            p.setTextSize(w * 0.2f);
            c.drawText("\u0633\u064F\u0628\u0652\u062D\u064E\u0627\u0646\u064E \u0627\u0644\u0644\u0651\u064E\u0647\u0650", w / 2, h * 0.56f, p);

            // Mihrab arch frame.
            p.setStyle(Paint.Style.STROKE);
            for (int k = 0; k < 2; k++) {
                float m = (10 + k * 7) * d;
                Path arch = new Path();
                arch.moveTo(m, h - m);
                arch.lineTo(m, h * 0.2f);
                arch.cubicTo(m, h * 0.09f, w * 0.34f, h * 0.075f, w / 2, m);
                arch.cubicTo(w * 0.66f, h * 0.075f, w - m, h * 0.09f, w - m, h * 0.2f);
                arch.lineTo(w - m, h - m);
                arch.close();
                p.setStrokeWidth(k == 0 ? 2 * d : d);
                p.setColor(k == 0 ? 0xbbd8b268 : 0x66d8b268);
                c.drawPath(arch, p);
            }
        }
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
        v.setPadding(0, dp(4), 0, 0);
        return v;
    }

    private GradientDrawable round(int[] colors, String border) {
        GradientDrawable g = new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, colors);
        g.setCornerRadius(dp(30));
        if (border != null) g.setStroke(dp(1) + 1, Color.parseColor(border));
        return g;
    }

    private EditText field(int type) {
        EditText e = new EditText(this);
        e.setInputType(type);
        style(e, 24, "#ffffff");
        e.setBackground(round(new int[]{0x26ffffff, 0x14ffffff}, "#ccd8b268"));
        e.setPadding(dp(12), dp(14), dp(12), dp(14));
        e.setLayoutParams(row());
        return e;
    }

    private Button button(String s, int[] bg, String fg, String border) {
        Button v = new Button(this);
        v.setText(s);
        v.setAllCaps(false);
        style(v, 16, fg);
        v.setTypeface(Typeface.DEFAULT_BOLD);
        v.setBackground(round(bg, border == null ? "#fff0c2" : border));
        v.setStateListAnimator(null);
        v.setMinHeight(dp(58));
        v.setPadding(dp(14), dp(10), dp(14), dp(10));
        return v;
    }

    private LinearLayout.LayoutParams row() {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        p.topMargin = dp(12);
        return p;
    }

    private void showShakes() {
        if (dots == null) return;
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < SHAKES; i++) b.append(i < shakes ? "\u25C6  " : "\u25C7  ");
        dots.setText(b.toString().trim());
    }

    private void countShake() {
        if (shakes >= SHAKES) return;
        shakes++;
        showShakes();
        if (shakes >= SHAKES) tryDismiss();
    }

    /** Accepts Bangla, Arabic or English digits. */
    private static String ascii(String s) {
        StringBuilder b = new StringBuilder();
        for (char ch : s.toCharArray()) b.append(Character.isDigit(ch) ? String.valueOf(Character.digit(ch, 10)) : String.valueOf(ch));
        return b.toString();
    }

    private void tryDismiss() {
        boolean ok = true;
        if (input != null) {
            String typed = input.getText().toString().trim();
            ok = "math".equals(challenge) ? ascii(typed).equals(String.valueOf(a + b)) : typed.equalsIgnoreCase("alhamdulillah");
        } else if ("shake".equals(challenge)) {
            ok = shakes >= SHAKES;
        }
        if (!ok) {
            if (input != null) { input.setText(""); input.setError(t("wrong", "Try again")); }
            return;
        }
        if (id.endsWith("fajr") && !id.startsWith(QirvoAlarm.TEST_PREFIX)) {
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
