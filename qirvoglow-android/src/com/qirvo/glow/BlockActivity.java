package com.qirvo.glow;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.view.Gravity;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import java.util.Calendar;

/** Preview lock screens (chooser with 3 templates) and fallback block screen.
 *  Real blocking uses the WindowManager overlay in PrayerLockService. */
public class BlockActivity extends Activity {

    private boolean preview;
    private boolean showingTemplate;

    @Override protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        preview = getIntent() != null && getIntent().getBooleanExtra("preview", false);
        String mode = getIntent().getStringExtra("mode");
        if (preview && mode == null) {
            showChooser();
        } else {
            showTemplate(mode == null ? "prayer" : mode,
                    getIntent().getStringExtra("app"),
                    getIntent().getIntExtra("limitMin", 0));
        }
    }

    private void showChooser() {
        showingTemplate = false;
        LockView.S L = LockView.strings(this);
        float d = getResources().getDisplayMetrics().density;
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER_HORIZONTAL);
        root.setPadding((int) (24 * d), (int) (36 * d), (int) (24 * d), (int) (36 * d));
        root.setBackground(new GradientDrawable(GradientDrawable.Orientation.TL_BR,
                new int[]{Color.parseColor("#06351f"), Color.parseColor("#02120c"), Color.parseColor("#0a2e3a")}));

        TextView title = new TextView(this);
        title.setText(L.chooserTitle);
        title.setTextSize(26);
        title.setTextColor(Color.parseColor("#f5f1e6"));
        title.setTypeface(LockView.serif(this)); title.setIncludeFontPadding(false); title.setLineSpacing(0f,1.22f);
        title.setGravity(Gravity.CENTER);
        root.addView(title);

        TextView sub = new TextView(this);
        sub.setText(L.chooserSub);
        sub.setTextSize(14.5f); sub.setTypeface(LockView.sansM(this)); sub.setLineSpacing(0f,1.34f); sub.setIncludeFontPadding(false);
        sub.setTextColor(Color.parseColor("#a8c4b5"));
        sub.setGravity(Gravity.CENTER);
        sub.setPadding(0, (int) (10 * d), 0, (int) (24 * d));
        root.addView(sub);

        android.view.View[] cards = {
            card(d, "🕌", L.cardT[0], L.cardS[0], "#3dff9e", () -> showTemplate("prayer", null, 0)),
            card(d, "🎯", L.cardT[1], L.cardS[1], "#b18cff", () -> showTemplate("manual", null, 0)),
            card(d, "⏳", L.cardT[2], L.cardS[2], "#ffb84d", () -> showTemplate("limit", null, 0))};
        for (android.view.View c : cards) root.addView(c);

        Button close = new Button(this);
        close.setText(L.close);
        close.setTextColor(Color.parseColor("#041410"));
        close.setTypeface(LockView.sansB(this)); close.setTextSize(15.5f); close.setLetterSpacing(0.05f);
        GradientDrawable bg = new GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT,
                new int[]{Color.parseColor("#3dff9e"), Color.parseColor("#d8b268")});
        bg.setCornerRadius(40f);
        close.setBackground(bg);
        close.setOnClickListener(v -> finish());
        LinearLayout.LayoutParams cp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, (int) (54 * d));
        cp.topMargin = (int) (20 * d);
        root.addView(close, cp);

        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        scroll.addView(root);
        android.widget.FrameLayout wrap = new android.widget.FrameLayout(this);
        wrap.setBackground(root.getBackground());
        root.setBackground(null);
        wrap.addView(new LockView.GlowView(this, "#3dff9e"), new android.widget.FrameLayout.LayoutParams(
                android.widget.FrameLayout.LayoutParams.MATCH_PARENT, android.widget.FrameLayout.LayoutParams.MATCH_PARENT));
        wrap.addView(scroll, new android.widget.FrameLayout.LayoutParams(
                android.widget.FrameLayout.LayoutParams.MATCH_PARENT, android.widget.FrameLayout.LayoutParams.MATCH_PARENT));
        wrap.addView(new LockView.ParticleView(this, "#3dff9e"), new android.widget.FrameLayout.LayoutParams(
                android.widget.FrameLayout.LayoutParams.MATCH_PARENT, android.widget.FrameLayout.LayoutParams.MATCH_PARENT));
        wrap.addView(new LockView.SweepView(this, "#3dff9e"), new android.widget.FrameLayout.LayoutParams(
                android.widget.FrameLayout.LayoutParams.MATCH_PARENT, android.widget.FrameLayout.LayoutParams.MATCH_PARENT));
        android.view.View[] blocks = {title, sub, cards[0], cards[1], cards[2], close};
        for (int i = 0; i < blocks.length; i++) {
            blocks[i].setAlpha(0f); blocks[i].setTranslationY(26f * d);
            blocks[i].animate().alpha(1f).translationY(0f).setStartDelay(i * 130L).setDuration(620)
                    .setInterpolator(new android.view.animation.DecelerateInterpolator(1.6f)).start();
        }
        setContentView(wrap);
    }

    private LinearLayout card(float d, String icon, String bn, String en,
                              String accent, Runnable onTap) {
        LinearLayout c = new LinearLayout(this);
        c.setOrientation(LinearLayout.HORIZONTAL);
        c.setGravity(Gravity.CENTER_VERTICAL);
        c.setPadding((int) (22 * d), (int) (20 * d), (int) (22 * d), (int) (20 * d));
        GradientDrawable glass = new GradientDrawable(GradientDrawable.Orientation.TL_BR,
                new int[]{Color.parseColor("#2b5ef2a5"), Color.parseColor("#143d2a"), Color.parseColor("#2bd8b268")});
        glass.setCornerRadius(36f);
        glass.setStroke(2, Color.parseColor(accent));
        c.setBackground(glass);
        c.setClickable(true);
        c.setOnClickListener(v -> onTap.run());

        TextView ic = new TextView(this);
        ic.setText(icon);
        ic.setTextSize(34);
        c.addView(ic);

        LinearLayout texts = new LinearLayout(this);
        texts.setOrientation(LinearLayout.VERTICAL);
        texts.setPadding((int) (16 * d), 0, 0, 0);
        TextView t1 = new TextView(this);
        t1.setText(bn);
        t1.setTextSize(20); t1.setIncludeFontPadding(false);
        t1.setTextColor(Color.parseColor("#f5f1e6"));
        t1.setTypeface(LockView.serif(this));
        texts.addView(t1);
        TextView t2 = new TextView(this);
        t2.setText(en);
        t2.setTextSize(13.5f); t2.setTypeface(LockView.sansB(this)); t2.setLetterSpacing(0.02f); t2.setPadding(0,(int)(4*d),0,0);
        t2.setTextColor(Color.parseColor(accent));
        texts.addView(t2);
        c.addView(texts, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f));

        TextView arrow = new TextView(this);
        arrow.setText("›");
        arrow.setTextSize(30);
        arrow.setTextColor(Color.parseColor(accent));
        c.addView(arrow);

        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.bottomMargin = (int) (16 * d);
        c.setLayoutParams(lp);
        return c;
    }

    private void showTemplate(String mode, String app, int limitMin) {
        showingTemplate = true;
        long endAt;
        if ("limit".equals(mode)) {
            Calendar cal = Calendar.getInstance();
            cal.set(Calendar.HOUR_OF_DAY, 0);
            cal.set(Calendar.MINUTE, 0);
            cal.set(Calendar.SECOND, 0);
            cal.set(Calendar.MILLISECOND, 0);
            cal.add(Calendar.DAY_OF_YEAR, 1);
            endAt = cal.getTimeInMillis();
        } else if (!preview && getIntent().getLongExtra("endAt", 0) > System.currentTimeMillis()) {
            // Real window end from the service (prayer window / manual lock).
            endAt = getIntent().getLongExtra("endAt", 0);
        } else if (!preview && "manual".equals(mode)) {
            long until = getSharedPreferences("qirvoglow", MODE_PRIVATE)
                    .getLong("lock_test_until", 0);
            endAt = until > System.currentTimeMillis() ? until
                    : System.currentTimeMillis() + 20 * 60 * 1000;
        } else {
            endAt = System.currentTimeMillis() + 20 * 60 * 1000;
        }
        String pkgs = getIntent().getStringExtra("pkgs");
        String mins = getIntent().getStringExtra("mins");
        android.content.SharedPreferences pref = getSharedPreferences("qirvoglow", MODE_PRIVATE);
        if (preview && "limit".equals(mode)) {
            StringBuilder pk = new StringBuilder(), mn = new StringBuilder();
            for (String part : pref.getString("daily_limits", "").split(",")) {
                String[] kv = part.trim().split(":");
                if (kv.length == 2) { if (pk.length()>0){pk.append(",");mn.append(",");}
                    pk.append(kv[0].trim()); mn.append(kv[1].trim());
                    if (limitMin == 0) { try { limitMin = Integer.parseInt(kv[1].trim()); } catch (Exception e) {} } }
            }
            if (pk.length() > 0) { pkgs = pk.toString(); mins = mn.toString(); app = LockView.appName(this, pkgs.split(",")[0]); }
            else { pkgs = "com.facebook.katana"; mins = "20"; limitMin = 20; app = "Facebook"; }
        }
        if (preview && "manual".equals(mode)) {
            int mm = pref.getInt("lock_manual_minutes", 20);
            StringBuilder pk = new StringBuilder(), mn = new StringBuilder();
            for (String a : pref.getString("lock_apps", "").split(",")) {
                a = a.trim(); if (a.isEmpty() || "com.facebook.lite".equals(a)) continue;
                if (pk.length()>0){pk.append(",");mn.append(",");} pk.append(a); mn.append(mm);
            }
            if (pk.length() > 0) { pkgs = pk.toString(); mins = mn.toString(); }
            else { pkgs = "com.facebook.katana,com.google.android.youtube"; mins = mm + "," + mm; }
            limitMin = mm; app = LockView.appName(this, pkgs.split(",")[0]);
            endAt = System.currentTimeMillis() + mm * 60L * 1000L;
        }
        if (preview) {
            setContentView(LockView.build(this, mode, app, limitMin, endAt,
                    this::showChooser, false, LockView.strings(this).back, pkgs, mins, true));
        } else {
            setContentView(LockView.build(this, mode, app, limitMin, endAt,
                    this::exitToPrayerLock, true, null, pkgs, mins));
        }
    }

    private void exitToPrayerLock() {
        startActivity(new Intent(this, MainActivity.class)
                .putExtra("qg_open", "prayer-lock")
                .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP));
        finish();
    }

    @Override public void onBackPressed() {
        if (preview && showingTemplate) showChooser();
        else if (preview) finish();
        else moveTaskToBack(true);
    }
}
