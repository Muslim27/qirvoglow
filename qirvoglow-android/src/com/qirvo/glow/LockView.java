package com.qirvo.glow;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.RectF;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Path;
import android.graphics.LinearGradient;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.media.AudioManager;
import android.media.ToneGenerator;
import android.os.Handler;
import android.os.Looper;
import android.os.Vibrator;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.content.pm.PackageManager;
import android.graphics.drawable.Drawable;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import java.util.Calendar;
import java.util.Locale;

/** Shared lock-screen UI used by BlockActivity (preview) and the
 *  WindowManager overlay drawn on top of a blocked app. */
public class LockView {

    static class RingView extends View {
        float fraction = 1f;
        String accent = "#3dff9e";
        boolean running = true;
        final Paint track = new Paint(Paint.ANTI_ALIAS_FLAG);
        final Paint arc = new Paint(Paint.ANTI_ALIAS_FLAG);
        final Paint halo = new Paint(Paint.ANTI_ALIAS_FLAG);
        final Paint sweep = new Paint(Paint.ANTI_ALIAS_FLAG);
        RingView(Context c) { super(c); setLayerType(View.LAYER_TYPE_SOFTWARE, null); }
        @Override protected void onDraw(Canvas canvas) {
            super.onDraw(canvas);
            float size = Math.min(getWidth(), getHeight());
            if (size == 0) return;
            float stroke = size * 0.022f;
            float cx = getWidth() / 2f, cy = getHeight() / 2f;
            RectF rect = new RectF(cx - size / 2f + stroke * 2, cy - size / 2f + stroke * 2,
                    cx + size / 2f - stroke * 2, cy + size / 2f - stroke * 2);
            int col = Color.parseColor(accent);
            long now = System.currentTimeMillis();
            float breath = 0.5f + 0.5f * (float) Math.sin(now / 900.0);
            // soft breathing halo behind the ring
            halo.setStyle(Paint.Style.STROKE);
            halo.setStrokeWidth(stroke * (2.6f + breath * 1.6f));
            halo.setColor(col);
            halo.setAlpha((int) (26 + breath * 34));
            canvas.drawArc(rect, 0, 360, false, halo);
            track.setStyle(Paint.Style.STROKE);
            track.setStrokeWidth(stroke);
            track.setColor(Color.parseColor("#2a4a3a"));
            track.setAlpha(255);
            canvas.drawArc(rect, 0, 360, false, track);
            arc.setStyle(Paint.Style.STROKE);
            arc.setStrokeWidth(stroke * 1.4f);
            arc.setStrokeCap(Paint.Cap.ROUND);
            arc.setColor(col);
            arc.setAlpha(255);
            arc.setShadowLayer(18f + breath * 16f, 0, 0, col);
            float sweepAngle = 360 * Math.max(0f, Math.min(1f, fraction));
            canvas.drawArc(rect, -90, sweepAngle, false, arc);
            // travelling light: bright comet head running along the lit arc
            if (sweepAngle > 4f) {
                float head = -90 + ((now / 14f) % sweepAngle);
                sweep.setStyle(Paint.Style.STROKE);
                sweep.setStrokeWidth(stroke * 1.9f);
                sweep.setStrokeCap(Paint.Cap.ROUND);
                sweep.setColor(Color.WHITE);
                sweep.setAlpha(200);
                sweep.setShadowLayer(26f, 0, 0, col);
                canvas.drawArc(rect, head - 26f, 26f, false, sweep);
                sweep.setAlpha(90);
                canvas.drawArc(rect, head - 58f, 30f, false, sweep);
            }
            if (running) postInvalidateDelayed(33);
        }
        @Override protected void onDetachedFromWindow() { running = false; super.onDetachedFromWindow(); }
    }

    /** Slow aurora glows behind the content, in the template colour + gold. */
    static class GlowView extends View {
        final String accent; boolean running = true;
        final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        GlowView(Context c, String accent) { super(c); this.accent = accent; setClickable(false); }
        @Override protected void onDraw(Canvas canvas) {
            super.onDraw(canvas);
            float w = getWidth(), h = getHeight();
            if (w == 0 || h == 0) return;
            long now = System.currentTimeMillis();
            float t = now / 1000f;
            drawGlow(canvas, w * (0.22f + 0.10f * (float) Math.sin(t * 0.23f)),
                    h * (0.16f + 0.05f * (float) Math.cos(t * 0.19f)), w * 0.62f, Color.parseColor(accent), 52);
            drawGlow(canvas, w * (0.85f + 0.08f * (float) Math.cos(t * 0.17f)),
                    h * (0.72f + 0.06f * (float) Math.sin(t * 0.21f)), w * 0.58f, Color.parseColor("#d8b268"), 40);
            if (running) postInvalidateDelayed(50);
        }
        private void drawGlow(Canvas canvas, float x, float y, float r, int col, int alpha) {
            p.setShader(new android.graphics.RadialGradient(x, y, r,
                    Color.argb(alpha, Color.red(col), Color.green(col), Color.blue(col)),
                    Color.argb(0, Color.red(col), Color.green(col), Color.blue(col)),
                    Shader.TileMode.CLAMP));
            canvas.drawCircle(x, y, r, p);
            p.setShader(null);
        }
        @Override protected void onDetachedFromWindow() { running = false; super.onDetachedFromWindow(); }
    }

    /** Diagonal light band sweeping across the whole screen every few seconds. */
    static class SweepView extends View {
        final String accent; boolean running = true;
        final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        SweepView(Context c, String accent) { super(c); this.accent = accent; setClickable(false); }
        @Override protected void onDraw(Canvas canvas) {
            super.onDraw(canvas);
            float w = getWidth(), h = getHeight();
            if (w == 0 || h == 0) return;
            float cycle = (System.currentTimeMillis() % 5200) / 5200f;
            if (cycle < 0.32f) {
                float prog = cycle / 0.32f;
                float bandW = w * 0.42f;
                float x = -bandW + prog * (w + bandW * 2);
                int col = Color.parseColor(accent);
                p.setShader(new LinearGradient(x, 0, x + bandW, h * 0.35f,
                        new int[]{Color.argb(0, 255, 255, 255),
                                Color.argb(34, Color.red(col), Color.green(col), Color.blue(col)),
                                Color.argb(0, 255, 255, 255)},
                        null, Shader.TileMode.CLAMP));
                canvas.drawRect(0, 0, w, h, p);
                p.setShader(null);
            }
            if (running) postInvalidateDelayed(50);
        }
        @Override protected void onDetachedFromWindow() { running = false; super.onDetachedFromWindow(); }
    }


    /** Circular glass badge: real app icon clipped into a circle with a
     *  glass shine + accent ring; drawn brand badge if app not installed. */
    static class GlassIconView extends View {
        String pkg; String accent; boolean lockBadge;
        GlassIconView(Context c, String pkg, String accent, boolean lockBadge) {
            super(c); this.pkg=pkg; this.accent=accent; this.lockBadge=lockBadge;
            setElevation(10f);
        }
        @Override protected void onDraw(Canvas canvas) {
            float w=getWidth(), h=getHeight(), r=Math.min(w,h)/2f-3f, cx=w/2f, cy=h/2f;
            Paint ring=new Paint(Paint.ANTI_ALIAS_FLAG);
            ring.setStyle(Paint.Style.STROKE); ring.setStrokeWidth(Math.max(2f,r*0.055f));
            ring.setColor(Color.parseColor(accent));
            ring.setShadowLayer(r*0.35f,0,0,Color.parseColor(accent));
            canvas.drawCircle(cx,cy,r,ring);
            Path clip=new Path(); clip.addCircle(cx,cy,r-ring.getStrokeWidth()/2f,Path.Direction.CW);
            canvas.save(); canvas.clipPath(clip);
            boolean drawn=false;
            if (lockBadge) {
                try { java.io.InputStream in=getContext().getAssets().open("www/icons/lock.png");
                    Bitmap bm=BitmapFactory.decodeStream(in); in.close();
                    if (bm!=null){ Paint bp=new Paint(Paint.ANTI_ALIAS_FLAG|Paint.FILTER_BITMAP_FLAG);
                        canvas.drawBitmap(bm,null,new RectF(cx-r,cy-r,cx+r,cy+r),bp); drawn=true; }
                } catch(Exception ignored){}
                if(!drawn){ Paint bg=new Paint(Paint.ANTI_ALIAS_FLAG);
                    bg.setShader(new LinearGradient(cx-r,cy-r,cx+r,cy+r,Color.parseColor("#0b5c3a"),Color.parseColor("#d8b268"),Shader.TileMode.CLAMP));
                    canvas.drawCircle(cx,cy,r,bg);
                    Paint t=new Paint(Paint.ANTI_ALIAS_FLAG); t.setColor(Color.WHITE); t.setTextAlign(Paint.Align.CENTER);
                    t.setTextSize(r*0.95f); canvas.drawText("\uD83D\uDD12",cx,cy+r*0.35f,t); }
            } else {
                Drawable ic=null;
                try { ic=getContext().getPackageManager().getApplicationIcon(pkg); } catch(Exception ignored){}
                if (ic!=null) {
                    // inset slightly inside the glass so it never looks pasted square
                    float inset=r*0.06f;
                    ic.setBounds((int)(cx-r+inset),(int)(cy-r+inset),(int)(cx+r-inset),(int)(cy+r-inset));
                    ic.setAlpha(242); ic.draw(canvas); drawn=true;
                }
                if(!drawn) drawBrand(canvas,cx,cy,r);
            }
            // glass shine: soft white gradient top-left, fading down
            Paint shine=new Paint(Paint.ANTI_ALIAS_FLAG);
            shine.setShader(new LinearGradient(cx-r,cy-r,cx,cy+r*0.55f,
                Color.parseColor("#66ffffff"),Color.parseColor("#00ffffff"),Shader.TileMode.CLAMP));
            canvas.drawCircle(cx,cy,r,shine);
            // inner soft shadow at bottom for depth
            Paint shade=new Paint(Paint.ANTI_ALIAS_FLAG);
            shade.setShader(new LinearGradient(cx,cy+r*0.2f,cx,cy+r,
                Color.parseColor("#00000000"),Color.parseColor("#38000000"),Shader.TileMode.CLAMP));
            canvas.drawCircle(cx,cy,r,shade);
            canvas.restore();
        }
        private void drawBrand(Canvas c,float cx,float cy,float r){
            String bg="#111111", glyph="?"; int fg=Color.WHITE;
            switch(pkg==null?"":pkg){
                case "com.facebook.katana": case "com.facebook.lite": bg="#1877f2"; glyph="f"; break;
                case "com.google.android.youtube": bg="#ff0000"; glyph="\u25B6"; break;
                case "com.zhiliaoapp.musically": bg="#010101"; glyph="\u266B"; break;
                case "com.instagram.android": bg="#c13584"; glyph="\u25CE"; break;
                case "org.telegram.messenger": bg="#229ed9"; glyph="\u2708"; break;
                case "com.whatsapp": bg="#25d366"; glyph="\u260E"; break;
                case "com.facebook.orca": bg="#a033ff"; glyph="\u26A1"; break;
            }
            Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);
            if("com.instagram.android".equals(pkg))
                p.setShader(new LinearGradient(cx-r,cy+r,cx+r,cy-r,Color.parseColor("#feda75"),Color.parseColor("#d62976"),Shader.TileMode.CLAMP));
            else if("com.facebook.orca".equals(pkg))
                p.setShader(new LinearGradient(cx-r,cy+r,cx+r,cy-r,Color.parseColor("#00b2ff"),Color.parseColor("#a033ff"),Shader.TileMode.CLAMP));
            else p.setColor(Color.parseColor(bg));
            c.drawCircle(cx,cy,r,p);
            Paint t=new Paint(Paint.ANTI_ALIAS_FLAG); t.setColor(fg); t.setTextAlign(Paint.Align.CENTER);
            t.setTypeface(Typeface.DEFAULT_BOLD); t.setTextSize(r*1.05f);
            if("com.zhiliaoapp.musically".equals(pkg)){ // cyan/magenta echo like TikTok
                t.setColor(Color.parseColor("#25f4ee")); c.drawText(glyph,cx-r*0.07f,cy+r*0.38f,t);
                t.setColor(Color.parseColor("#fe2c55")); c.drawText(glyph,cx+r*0.07f,cy+r*0.38f,t);
                t.setColor(Color.WHITE);
            }
            c.drawText(glyph,cx,cy+r*0.38f,t);
        }
    }


    /** Language rule (Sheikh): Bengali selected = Bengali+English both;
     *  English or any other language = ONLY that language, no Bengali. */
    public static String lang(Context ctx){
        try{ String l=ctx.getSharedPreferences("qirvoglow",Context.MODE_PRIVATE).getString("app_language","bn");
            return l==null||l.isEmpty()?"bn":l; }catch(Exception e){ return "bn"; }
    }
    static class S{
        String pillLimit,pillManual,pillPrayer,prevLimit,prevManual,focus,newDay,remaining;
        String headLimit,headManual,headPrayer,detLimit,detManual,detPrayer,verse,verseRef;
        String[] dhikr; String durood,astagh,count,open,back,minutes,complete,thisApp;
        String chooserTitle,chooserSub,close; String[] cardT,cardS,prayers; String prayerWord;
    }
    public static S strings(Context ctx){
        S s=new S(); String l=lang(ctx);
        switch(l){
        case "bn":
            s.pillLimit="⏱️ Daily Limit · দৈনিক লিমিট"; s.pillManual="🔒 Manual Lock · নিজে লক করেছেন"; s.pillPrayer="🔒 Focus Active · চালু";
            s.prevLimit="Daily Limit · দৈনিক লিমিট"; s.prevManual="Manual Lock · নিজে লক"; s.focus="FOCUS · মনোযোগ";
            s.newDay="New day starts in · নতুন দিন শুরু হতে বাকি"; s.remaining="Time remaining · বাকি সময়";
            s.headLimit="Today's Time is Finished\nআজকের সময় শেষ"; s.headManual="Focus Time\nমনোযোগের সময়"; s.headPrayer="It is Time for Prayer\nনামাজের সময় হয়েছে";
            s.detLimit="%s — আজকের সময় শেষ। রাত ১২টায় আবার চলবে, ইনশাআল্লাহ।\nToday's time is finished. It opens again after midnight, in shaa Allah.";
            s.detManual="You locked %s yourself. Stay focused — it will open when the time ends, in shaa Allah.\nআপনি নিজে %s লক করেছেন। মনোযোগ ধরে রাখুন — সময় শেষ হলেই খুলবে, ইনশাআল্লাহ।";
            s.detPrayer="Pause your apps, take a quiet breath, perform wudu, and stand calmly before Allah.\nঅ্যাপ বন্ধ রাখুন, অজু করুন, মনোযোগ দিয়ে নামাজ পড়ুন।";
            s.verse="\"Unquestionably, by the remembrance of Allah hearts are assured.\"\n\"জেনে রাখো, আল্লাহর যিকিরেই অন্তর প্রশান্ত হয়।\"";
            s.verseRef="✨ Quran 13:28 · সূরা আর-রাদ ১৩:২৮";
            s.dhikr=new String[]{"আল্লাহু আকবার","সুবহানাল্লাহ","আলহামদুলিল্লাহ"};
            s.durood="সাল্লাল্লাহু আলাইহি ওয়াসাল্লাম"; s.astagh="আস্তাগফিরুল্লাহ"; s.count="Count · গুনুন";
            s.open="QirvoGlow খুলুন · Open QirvoGlow"; s.back="← ফিরে যান · Back"; s.minutes="মিনিট";
            s.complete="সম্পূর্ণ — আবার শুরু করতে Count চাপুন"; s.thisApp="এই অ্যাপ";
            s.chooserTitle="লক প্রিভিউ · Lock Preview"; s.chooserSub="কোন লক পর্দা দেখতে চান বেছে নিন\nChoose a lock screen to preview"; s.close="বন্ধ করুন · Close";
            s.cardT=new String[]{"নামাজের লক","ম্যানুয়াল লক","দৈনিক অ্যাপ লিমিট"};
            s.cardS=new String[]{"Prayer Lock · নামাজের সময় হয়েছে","Manual Lock · মনোযোগের সময়","Daily Limit · আজকের সময় শেষ"};
            s.prayers=new String[]{"FAJR · ফজর","DHUHR · যোহর","ASR · আসর","MAGHRIB · মাগরিব","ISHA · এশা"}; s.prayerWord="PRAYER · নামাজ";
            break;
        case "ru":
            s.pillLimit="⏱️ Дневной лимит"; s.pillManual="🔒 Ручная блокировка"; s.pillPrayer="🔒 Фокус включён";
            s.prevLimit="Дневной лимит"; s.prevManual="Ручная блокировка"; s.focus="ФОКУС";
            s.newDay="Новый день через"; s.remaining="Осталось времени";
            s.headLimit="Время на сегодня закончилось"; s.headManual="Время фокуса"; s.headPrayer="Наступило время молитвы";
            s.detLimit="%s — время на сегодня закончилось. Откроется после полуночи, ин ша Аллах.";
            s.detManual="Вы сами заблокировали %s. Сохраняйте фокус — откроется по окончании времени, ин ша Аллах.";
            s.detPrayer="Отложите приложения, спокойно вдохните, совершите омовение и встаньте перед Аллахом.";
            s.verse="\"Воистину, поминанием Аллаха утешаются сердца.\""; s.verseRef="✨ Коран 13:28";
            s.dhikr=new String[]{"Аллаху Акбар","Субханаллах","Альхамдулиллях"};
            s.durood="Саллаллаху алейхи ва саллям"; s.astagh="Астагфируллах"; s.count="Считать";
            s.open="Открыть QirvoGlow"; s.back="← Назад"; s.minutes="мин";
            s.complete="Завершено — нажмите, чтобы начать снова"; s.thisApp="это приложение";
            s.chooserTitle="Предпросмотр блокировки"; s.chooserSub="Выберите экран блокировки"; s.close="Закрыть";
            s.cardT=new String[]{"Блокировка молитвы","Ручная блокировка","Дневной лимит"};
            s.cardS=new String[]{"Время молитвы","Время фокуса","Время на сегодня закончилось"};
            s.prayers=new String[]{"ФАДЖР","ЗУХР","АСР","МАГРИБ","ИША"}; s.prayerWord="МОЛИТВА";
            break;
        case "es":
            s.pillLimit="⏱️ Límite diario"; s.pillManual="🔒 Bloqueo manual"; s.pillPrayer="🔒 Concentración activa";
            s.prevLimit="Límite diario"; s.prevManual="Bloqueo manual"; s.focus="CONCENTRACIÓN";
            s.newDay="El nuevo día comienza en"; s.remaining="Tiempo restante";
            s.headLimit="El tiempo de hoy ha terminado"; s.headManual="Tiempo de concentración"; s.headPrayer="Es hora de orar";
            s.detLimit="%s — el tiempo de hoy ha terminado. Se abrirá después de medianoche, in shaa Allah.";
            s.detManual="Bloqueaste %s tú mismo. Mantén la concentración — se abrirá al terminar el tiempo, in shaa Allah.";
            s.detPrayer="Pausa tus aplicaciones, respira con calma, haz el wudu y ponte ante Allah.";
            s.verse="\"Ciertamente, con el recuerdo de Allah se tranquilizan los corazones.\""; s.verseRef="✨ Corán 13:28";
            s.dhikr=new String[]{"Allahu Akbar","SubhanAllah","Alhamdulillah"};
            s.durood="Sallallahu alaihi wasallam"; s.astagh="Astaghfirullah"; s.count="Contar";
            s.open="Abrir QirvoGlow"; s.back="← Atrás"; s.minutes="min";
            s.complete="Completo — toca para empezar de nuevo"; s.thisApp="esta aplicación";
            s.chooserTitle="Vista previa del bloqueo"; s.chooserSub="Elige una pantalla de bloqueo"; s.close="Cerrar";
            s.cardT=new String[]{"Bloqueo de oración","Bloqueo manual","Límite diario"};
            s.cardS=new String[]{"Es hora de orar","Tiempo de concentración","El tiempo de hoy ha terminado"};
            s.prayers=new String[]{"FAJR","DHUHR","ASR","MAGHRIB","ISHA"}; s.prayerWord="ORACIÓN";
            break;
        case "ur":
            s.pillLimit="⏱️ روزانہ حد"; s.pillManual="🔒 دستی لاک"; s.pillPrayer="🔒 توجہ جاری ہے";
            s.prevLimit="روزانہ حد"; s.prevManual="دستی لاک"; s.focus="توجہ";
            s.newDay="نیا دن شروع ہونے میں باقی"; s.remaining="باقی وقت";
            s.headLimit="آج کا وقت ختم ہو گیا"; s.headManual="توجہ کا وقت"; s.headPrayer="نماز کا وقت ہو گیا ہے";
            s.detLimit="%s — آج کا وقت ختم ہو گیا۔ آدھی رات کے بعد دوبارہ کھلے گا، ان شاء اللہ۔";
            s.detManual="آپ نے خود %s لاک کیا ہے۔ توجہ رکھیں — وقت ختم ہوتے ہی کھل جائے گا، ان شاء اللہ۔";
            s.detPrayer="ایپس بند کریں، سکون سے سانس لیں، وضو کریں اور اللہ کے سامنے کھڑے ہوں۔";
            s.verse="\"خبردار! اللہ کے ذکر سے ہی دلوں کو اطمینان ملتا ہے۔\""; s.verseRef="✨ قرآن 13:28";
            s.dhikr=new String[]{"اللہ اکبر","سبحان اللہ","الحمدللہ"};
            s.durood="صلی اللہ علیہ وسلم"; s.astagh="استغفر اللہ"; s.count="گنیں";
            s.open="QirvoGlow کھولیں"; s.back="← واپس"; s.minutes="منٹ";
            s.complete="مکمل — دوبارہ شروع کرنے کے لیے دبائیں"; s.thisApp="یہ ایپ";
            s.chooserTitle="لاک کا جائزہ"; s.chooserSub="لاک اسکرین منتخب کریں"; s.close="بند کریں";
            s.cardT=new String[]{"نماز لاک","دستی لاک","روزانہ ایپ حد"};
            s.cardS=new String[]{"نماز کا وقت ہو گیا ہے","توجہ کا وقت","آج کا وقت ختم ہو گیا"};
            s.prayers=new String[]{"فجر","ظہر","عصر","مغرب","عشاء"}; s.prayerWord="نماز";
            break;
        case "hi":
            s.pillLimit="⏱️ दैनिक सीमा"; s.pillManual="🔒 मैन्युअल लॉक"; s.pillPrayer="🔒 ध्यान चालू है";
            s.prevLimit="दैनिक सीमा"; s.prevManual="मैन्युअल लॉक"; s.focus="ध्यान";
            s.newDay="नया दिन शुरू होने में बाकी"; s.remaining="बाकी समय";
            s.headLimit="आज का समय खत्म हो गया"; s.headManual="ध्यान का समय"; s.headPrayer="नमाज़ का समय हो गया है";
            s.detLimit="%s — आज का समय खत्म हो गया। आधी रात के बाद फिर खुलेगा, इंशाअल्लाह।";
            s.detManual="आपने खुद %s लॉक किया है। ध्यान रखें — समय खत्म होते ही खुलेगा, इंशाअल्लाह।";
            s.detPrayer="ऐप्स बंद करें, शांत सांस लें, वुज़ू करें और अल्लाह के सामने खड़े हों।";
            s.verse="\"सुन लो, अल्लाह के ज़िक्र से ही दिलों को सुकून मिलता है।\""; s.verseRef="✨ क़ुरआन 13:28";
            s.dhikr=new String[]{"अल्लाहु अकबर","सुब्हानल्लाह","अल्हम्दुलिल्लाह"};
            s.durood="सल्लल्लाहु अलैहि वसल्लम"; s.astagh="अस्तग़फ़िरुल्लाह"; s.count="गिनें";
            s.open="QirvoGlow खोलें"; s.back="← वापस"; s.minutes="मिनट";
            s.complete="पूरा — फिर शुरू करने के लिए दबाएं"; s.thisApp="यह ऐप";
            s.chooserTitle="लॉक प्रीव्यू"; s.chooserSub="लॉक स्क्रीन चुनें"; s.close="बंद करें";
            s.cardT=new String[]{"नमाज़ लॉक","मैन्युअल लॉक","दैनिक ऐप सीमा"};
            s.cardS=new String[]{"नमाज़ का समय हो गया है","ध्यान का समय","आज का समय खत्म हो गया"};
            s.prayers=new String[]{"फ़ज्र","ज़ुहर","अस्र","मग़रिब","इशा"}; s.prayerWord="नमाज़";
            break;
        case "id": case "ms":
            s.pillLimit="⏱️ Had Harian"; s.pillManual="🔒 Kunci Manual"; s.pillPrayer="🔒 Fokus Aktif";
            s.prevLimit="Had Harian"; s.prevManual="Kunci Manual"; s.focus="FOKUS";
            s.newDay="Hari baharu bermula dalam"; s.remaining="Masa berbaki";
            s.headLimit="Masa Hari Ini Tamat"; s.headManual="Masa Fokus"; s.headPrayer="Sudah Masuk Waktu Solat";
            s.detLimit="%s — masa hari ini tamat. Ia dibuka semula selepas tengah malam, in shaa Allah.";
            s.detManual="Anda sendiri mengunci %s. Kekal fokus — ia akan dibuka apabila masa tamat, in shaa Allah.";
            s.detPrayer="Hentikan aplikasi, tarik nafas tenang, berwuduk dan berdirilah di hadapan Allah.";
            s.verse="\"Ketahuilah, dengan mengingati Allah hati menjadi tenang.\""; s.verseRef="✨ Quran 13:28";
            s.dhikr=new String[]{"Allahu Akbar","SubhanAllah","Alhamdulillah"};
            s.durood="Sallallahu alaihi wasallam"; s.astagh="Astaghfirullah"; s.count="Kira";
            s.open="Buka QirvoGlow"; s.back="← Kembali"; s.minutes="minit";
            s.complete="Selesai — ketik untuk mula semula"; s.thisApp="aplikasi ini";
            s.chooserTitle="Pratonton Kunci"; s.chooserSub="Pilih skrin kunci"; s.close="Tutup";
            s.cardT=new String[]{"Kunci Solat","Kunci Manual","Had Aplikasi Harian"};
            s.cardS=new String[]{"Sudah masuk waktu solat","Masa fokus","Masa hari ini tamat"};
            s.prayers=new String[]{"SUBUH","ZOHOR","ASAR","MAGHRIB","ISYAK"}; s.prayerWord="SOLAT";
            break;
        case "tr":
            s.pillLimit="⏱️ Günlük Sınır"; s.pillManual="🔒 Manuel Kilit"; s.pillPrayer="🔒 Odak Aktif";
            s.prevLimit="Günlük Sınır"; s.prevManual="Manuel Kilit"; s.focus="ODAK";
            s.newDay="Yeni günün başlamasına"; s.remaining="Kalan süre";
            s.headLimit="Bugünkü Süre Doldu"; s.headManual="Odak Zamanı"; s.headPrayer="Namaz Vakti Geldi";
            s.detLimit="%s — bugünkü süre doldu. Gece yarısından sonra tekrar açılır, inşallah.";
            s.detManual="%s uygulamasını kendiniz kilitlediniz. Odaklanın — süre bitince açılır, inşallah.";
            s.detPrayer="Uygulamaları durdurun, sakin nefes alın, abdest alın ve Allah'ın huzurunda durun.";
            s.verse="\"Bilin ki kalpler ancak Allah'ı anmakla huzur bulur.\""; s.verseRef="✨ Kur'an 13:28";
            s.dhikr=new String[]{"Allahu Ekber","Sübhanallah","Elhamdülillah"};
            s.durood="Sallallahu aleyhi ve sellem"; s.astagh="Estağfirullah"; s.count="Say";
            s.open="QirvoGlow'u Aç"; s.back="← Geri"; s.minutes="dakika";
            s.complete="Tamamlandı — yeniden başlamak için dokunun"; s.thisApp="bu uygulama";
            s.chooserTitle="Kilit Önizleme"; s.chooserSub="Bir kilit ekranı seçin"; s.close="Kapat";
            s.cardT=new String[]{"Namaz Kilidi","Manuel Kilit","Günlük Uygulama Sınırı"};
            s.cardS=new String[]{"Namaz vakti geldi","Odak zamanı","Bugünkü süre doldu"};
            s.prayers=new String[]{"SABAH","ÖĞLE","İKİNDİ","AKŞAM","YATSI"}; s.prayerWord="NAMAZ";
            break;
        case "fr":
            s.pillLimit="⏱️ Limite quotidienne"; s.pillManual="🔒 Verrouillage manuel"; s.pillPrayer="🔒 Concentration active";
            s.prevLimit="Limite quotidienne"; s.prevManual="Verrouillage manuel"; s.focus="CONCENTRATION";
            s.newDay="Le nouveau jour commence dans"; s.remaining="Temps restant";
            s.headLimit="Le temps d'aujourd'hui est terminé"; s.headManual="Temps de concentration"; s.headPrayer="C'est l'heure de la prière";
            s.detLimit="%s — le temps d'aujourd'hui est terminé. Il rouvrira après minuit, in shaa Allah.";
            s.detManual="Vous avez verrouillé %s vous-même. Restez concentré — il s'ouvrira à la fin du temps, in shaa Allah.";
            s.detPrayer="Mettez vos applications en pause, respirez calmement, faites le wudu et tenez-vous devant Allah.";
            s.verse="\"C'est par le rappel d'Allah que les cœurs se tranquillisent.\""; s.verseRef="✨ Coran 13:28";
            s.dhikr=new String[]{"Allahu Akbar","SubhanAllah","Alhamdulillah"};
            s.durood="Sallallahu alaihi wasallam"; s.astagh="Astaghfirullah"; s.count="Compter";
            s.open="Ouvrir QirvoGlow"; s.back="← Retour"; s.minutes="min";
            s.complete="Terminé — touchez pour recommencer"; s.thisApp="cette application";
            s.chooserTitle="Aperçu du verrouillage"; s.chooserSub="Choisissez un écran de verrouillage"; s.close="Fermer";
            s.cardT=new String[]{"Verrouillage prière","Verrouillage manuel","Limite quotidienne"};
            s.cardS=new String[]{"C'est l'heure de la prière","Temps de concentration","Le temps d'aujourd'hui est terminé"};
            s.prayers=new String[]{"FAJR","DHUHR","ASR","MAGHRIB","ISHA"}; s.prayerWord="PRIÈRE";
            break;
        case "ar":
            s.pillLimit="⏱️ الحد اليومي"; s.pillManual="🔒 قفل يدوي"; s.pillPrayer="🔒 التركيز مفعّل";
            s.prevLimit="الحد اليومي"; s.prevManual="قفل يدوي"; s.focus="التركيز";
            s.newDay="يبدأ اليوم الجديد بعد"; s.remaining="الوقت المتبقي";
            s.headLimit="انتهى وقت اليوم"; s.headManual="وقت التركيز"; s.headPrayer="حان وقت الصلاة";
            s.detLimit="%s — انتهى وقت اليوم. سيُفتح بعد منتصف الليل، إن شاء الله.";
            s.detManual="لقد قفلت %s بنفسك. حافظ على تركيزك — سيُفتح عند انتهاء الوقت، إن شاء الله.";
            s.detPrayer="أوقف تطبيقاتك، خذ نفسًا هادئًا، توضأ، وقف بهدوء أمام الله.";
            s.verse="\"أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ\""; s.verseRef="✨ القرآن 13:28";
            s.dhikr=new String[]{"الله أكبر","سبحان الله","الحمد لله"};
            s.durood="صلى الله عليه وسلم"; s.astagh="أستغفر الله"; s.count="عُدّ";
            s.open="افتح QirvoGlow"; s.back="← رجوع"; s.minutes="دقيقة";
            s.complete="اكتمل — اضغط للبدء من جديد"; s.thisApp="هذا التطبيق";
            s.chooserTitle="معاينة القفل"; s.chooserSub="اختر شاشة قفل لمعاينتها"; s.close="إغلاق";
            s.cardT=new String[]{"قفل الصلاة","القفل اليدوي","الحد اليومي للتطبيقات"};
            s.cardS=new String[]{"حان وقت الصلاة","وقت التركيز","انتهى وقت اليوم"};
            s.prayers=new String[]{"الفجر","الظهر","العصر","المغرب","العشاء"}; s.prayerWord="الصلاة";
            break;
        default: // en and anything else: English only
            s.pillLimit="⏱️ Daily Limit"; s.pillManual="🔒 Manual Lock"; s.pillPrayer="🔒 Focus Active";
            s.prevLimit="Daily Limit"; s.prevManual="Manual Lock"; s.focus="FOCUS";
            s.newDay="New day starts in"; s.remaining="Time remaining";
            s.headLimit="Today's Time is Finished"; s.headManual="Focus Time"; s.headPrayer="It is Time for Prayer";
            s.detLimit="%s — today's time is finished. It opens again after midnight, in shaa Allah.";
            s.detManual="You locked %s yourself. Stay focused — it will open when the time ends, in shaa Allah.";
            s.detPrayer="Pause your apps, take a quiet breath, perform wudu, and stand calmly before Allah.";
            s.verse="\"Unquestionably, by the remembrance of Allah hearts are assured.\""; s.verseRef="✨ Quran 13:28";
            s.dhikr=new String[]{"Allahu Akbar","SubhanAllah","Alhamdulillah"};
            s.durood="Sallallahu Alaihi Wasallam"; s.astagh="Astaghfirullah"; s.count="Count";
            s.open="Open QirvoGlow"; s.back="← Back"; s.minutes="minutes";
            s.complete="Complete — tap Count to start again"; s.thisApp="this app";
            s.chooserTitle="Lock Preview"; s.chooserSub="Choose a lock screen to preview"; s.close="Close";
            s.cardT=new String[]{"Prayer Lock","Manual Lock","Daily App Limit"};
            s.cardS=new String[]{"It is time for prayer","Focus time","Today's time is finished"};
            s.prayers=new String[]{"FAJR","DHUHR","ASR","MAGHRIB","ISHA"}; s.prayerWord="PRAYER";
            break;
        }
        return s;
    }

    /** Floating particles rising in the template colour: glowing motes,
     *  gold dust and twinkling four-point sparkles, gently swaying. */
    static class ParticleView extends View {
        final String accent; final float[][] p=new float[72][6]; final java.util.Random rnd=new java.util.Random(7);
        final Paint paint=new Paint(Paint.ANTI_ALIAS_FLAG);
        final Paint line=new Paint(Paint.ANTI_ALIAS_FLAG);
        boolean running=true; long last=0;
        ParticleView(Context c,String accent){ super(c); this.accent=accent; setClickable(false);
            setLayerType(View.LAYER_TYPE_SOFTWARE,null);
            for(float[] a:p){ a[0]=rnd.nextFloat(); a[1]=rnd.nextFloat(); a[2]=0.008f+rnd.nextFloat()*0.024f;
                a[3]=1.4f+rnd.nextFloat()*3.8f; a[4]=rnd.nextFloat()*6.28f; a[5]=rnd.nextFloat(); } }
        @Override protected void onDraw(Canvas canvas){
            super.onDraw(canvas); float w=getWidth(),h=getHeight(); if(w==0||h==0) return;
            long now=System.currentTimeMillis(); float dt=last==0?0.016f:Math.min(0.05f,(now-last)/1000f); last=now;
            int base=Color.parseColor(accent);
            int gold=Color.parseColor("#e9c979");
            for(float[] a:p){
                a[1]-=a[2]*dt*3f; a[4]+=dt*(1.2f+a[5]);
                if(a[1]<-0.03f){ a[1]=1.03f; a[0]=rnd.nextFloat(); }
                float x=(a[0]+(float)Math.sin(a[4])*0.014f)*w, y=a[1]*h;
                float tw=0.35f+0.65f*(0.5f+0.5f*(float)Math.sin(a[4]*2.4f));
                int col=a[5]>0.72f?gold:base;
                if(a[5]>0.86f){
                    // four-point sparkle star, pulsing
                    float r=a[3]*(2.6f+1.8f*tw);
                    line.setColor(col); line.setAlpha((int)(210*tw));
                    line.setStrokeWidth(Math.max(1.2f,a[3]*0.55f)); line.setStrokeCap(Paint.Cap.ROUND);
                    line.setShadowLayer(r*0.9f,0,0,col);
                    canvas.drawLine(x-r,y,x+r,y,line);
                    canvas.drawLine(x,y-r,x,y+r,line);
                    paint.setColor(Color.WHITE); paint.setAlpha((int)(230*tw)); paint.setShadowLayer(0,0,0,0);
                    canvas.drawCircle(x,y,a[3]*0.55f,paint);
                } else {
                    paint.setColor(col); paint.setAlpha((int)(165*tw));
                    paint.setShadowLayer(a[3]*3.4f,0,0,col);
                    canvas.drawCircle(x,y,a[3]*(0.8f+0.35f*tw),paint);
                }
            }
            if(running) postInvalidateDelayed(33);
        }
        @Override protected void onDetachedFromWindow(){ running=false; super.onDetachedFromWindow(); }
    }

    /** Staggered premium entrance: fade + rise. */
    private static void animateIn(View v, long delay, float d) {
        v.setAlpha(0f);
        v.setTranslationY(26f * d);
        v.animate().alpha(1f).translationY(0f).setStartDelay(delay).setDuration(620)
                .setInterpolator(new android.view.animation.DecelerateInterpolator(1.6f)).start();
    }

    /** Gentle endless float for the icon in the ring. */
    private static void floatForever(View v, float d) {
        android.animation.ObjectAnimator a = android.animation.ObjectAnimator.ofFloat(
                v, "translationY", 0f, -6f * d);
        a.setDuration(1900);
        a.setInterpolator(new android.view.animation.AccelerateDecelerateInterpolator());
        a.setRepeatMode(android.animation.ValueAnimator.REVERSE);
        a.setRepeatCount(android.animation.ValueAnimator.INFINITE);
        a.start();
    }

    /** Premium bundled fonts (OFL Noto): same beautiful type on every phone.
     *  serif = elegant display (Latin+Bengali), sans = clean UI (Latin+Bengali),
     *  arabic = Naskh for Quran/dhikr, digits = display sans for countdown. */
    private static final java.util.Map<String, Typeface> FONTS = new java.util.HashMap<>();
    public static Typeface font(Context ctx, String name) {
        Typeface f = FONTS.get(name);
        if (f == null) {
            try { f = Typeface.createFromAsset(ctx.getAssets(), "fonts/" + name + ".ttf"); }
            catch (Exception e) { f = Typeface.DEFAULT; }
            FONTS.put(name, f);
        }
        return f;
    }
    public static Typeface serif(Context c)  { return font(c, "serif-bn-bold"); }
    public static Typeface sansB(Context c)  { return font(c, "sans-bn-semibold"); }
    public static Typeface sansM(Context c)  { return font(c, "sans-bn-medium"); }
    public static Typeface arabic(Context c) { return font(c, "naskh-bold"); }
    public static Typeface digits(Context c) { return font(c, "sans-display-bold"); }

    private static TextView tv(Context ctx, String text, float size, String color, boolean bold) {
        TextView t = new TextView(ctx);
        t.setText(text);
        t.setTextSize(size);
        t.setTextColor(Color.parseColor(color));
        t.setGravity(Gravity.CENTER);
        t.setTypeface(bold ? serif(ctx) : sansM(ctx));
        t.setIncludeFontPadding(false);
        t.setLineSpacing(0f, 1.18f);
        return t;
    }
    private static TextView styled(Context ctx, TextView t, Typeface f, float ls) {
        t.setTypeface(f);
        if (ls != 0f) t.setLetterSpacing(ls);
        return t;
    }

    public static String prayerName(Context ctx) {
        S s = strings(ctx);
        try {
            String times = ctx.getSharedPreferences("qirvoglow", Context.MODE_PRIVATE)
                    .getString("lock_times", "");
            String[] parts = times.split(",");
            Calendar now = Calendar.getInstance();
            int nowMin = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE);
            int best = -1;
            for (int i = 0; i < Math.min(5, parts.length); i++) {
                String[] hm = parts[i].trim().split(":");
                if (hm.length == 2) {
                    int m = Integer.parseInt(hm[0]) * 60 + Integer.parseInt(hm[1]);
                    if (m <= nowMin) best = i;
                }
            }
            if (best >= 0) return s.prayers[best];
        } catch (Exception ignored) {}
        return s.prayerWord;
    }

    public static String appName(Context ctx, String pkg) {
        switch (pkg) {
            case "com.facebook.katana": case "com.facebook.lite": return "Facebook";
            case "com.google.android.youtube": return "YouTube";
            case "com.zhiliaoapp.musically": return "TikTok";
            case "com.instagram.android": return "Instagram";
            case "org.telegram.messenger": return "Telegram";
            case "com.whatsapp": return "WhatsApp";
            case "com.facebook.orca": return "Messenger";
            default:
                try { PackageManager pm = ctx.getPackageManager();
                    return pm.getApplicationLabel(pm.getApplicationInfo(pkg, 0)).toString();
                } catch (Exception e) { return pkg; }
        }
    }
    /** mode: "prayer" = auto prayer lock, "manual" = lock-now by user,
     *  "limit" = daily app limit. Each has its own design and wording.
     *  endAt: epoch ms when the lock ends. onExit: exit button action. */
    public static View build(final Context ctx, final String mode, final String app,
                             final int limitMin, final long endAt, final Runnable onExit, final boolean exitOnFinish) {
        return build(ctx, mode, app, limitMin, endAt, onExit, exitOnFinish, null);
    }

    public static View build(final Context ctx, final String mode, final String app,
                             final int limitMin, final long endAt, final Runnable onExit,
                             final boolean exitOnFinish, final String exitLabel) {
        return build(ctx, mode, app, limitMin, endAt, onExit, exitOnFinish, exitLabel, null, null);
    }
    // pkgsCsv/minsCsv: parallel lists for limit/manual (actual minutes + real icons, stacked)
    public static View build(final Context ctx, final String mode, final String app,
                             final int limitMin, final long endAt, final Runnable onExit,
                             final boolean exitOnFinish, final String exitLabel,
                             final String pkgsCsv, final String minsCsv) {
        return build(ctx, mode, app, limitMin, endAt, onExit, exitOnFinish, exitLabel, pkgsCsv, minsCsv, false);
    }
    public static View build(final Context ctx, final String mode, final String app,
                             final int limitMin, final long endAt, final Runnable onExit,
                             final boolean exitOnFinish, final String exitLabel,
                             final String pkgsCsv, final String minsCsv, final boolean preview) {
        final S L = strings(ctx);
        final boolean limitMode = "limit".equals(mode);
        final boolean manualMode = "manual".equals(mode);
        final String accent = limitMode ? "#ffb84d" : manualMode ? "#b18cff" : "#3dff9e";
        final String limitApp = app == null ? "" : app;
        float d = ctx.getResources().getDisplayMetrics().density;

        LinearLayout root = new LinearLayout(ctx);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER_HORIZONTAL);
        root.setPadding((int) (24 * d), (int) (28 * d), (int) (24 * d), (int) (28 * d));
        root.setBackground(new GradientDrawable(GradientDrawable.Orientation.TL_BR,
                limitMode ? new int[]{Color.parseColor("#3a2405"), Color.parseColor("#170e02"), Color.parseColor("#2e1a0a")}
                : manualMode ? new int[]{Color.parseColor("#241245"), Color.parseColor("#0d0620"), Color.parseColor("#12203a")}
                : new int[]{Color.parseColor("#06351f"), Color.parseColor("#02120c"), Color.parseColor("#0a2e3a")}));

        LinearLayout top = new LinearLayout(ctx);
        top.setOrientation(LinearLayout.HORIZONTAL);
        top.setGravity(Gravity.CENTER_VERTICAL);
        TextView brand = styled(ctx, tv(ctx, "🕌 QirvoGlow", 21, "#e9d9a6", true), font(ctx,"serif-display-bold"), 0.01f);
        brand.setGravity(Gravity.START);
        top.addView(brand, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f));
        TextView pill = styled(ctx, tv(ctx, limitMode ? L.pillLimit : manualMode ? L.pillManual : L.pillPrayer, 12.5f, accent, false), sansB(ctx), 0.02f);
        pill.setPadding((int) (14 * d), (int) (7 * d), (int) (14 * d), (int) (7 * d));
        GradientDrawable pillBg = new GradientDrawable();
        pillBg.setCornerRadius(60f);
        pillBg.setColor(Color.parseColor("#143d2a"));
        pillBg.setStroke(2, Color.parseColor(accent));
        pill.setBackground(pillBg);
        top.addView(pill);
        root.addView(top, new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));

        FrameLayout ringBox = new FrameLayout(ctx);
        int ringSize = (int) (300 * d);
        final RingView ring = new RingView(ctx);
        ring.accent = accent;
        ringBox.addView(ring, new FrameLayout.LayoutParams(ringSize, ringSize, Gravity.CENTER));
        LinearLayout center = new LinearLayout(ctx);
        center.setOrientation(LinearLayout.VERTICAL);
        center.setGravity(Gravity.CENTER);
        java.util.List<String> pkgs = new java.util.ArrayList<>();
        java.util.List<Integer> mins = new java.util.ArrayList<>();
        if (pkgsCsv != null) for (String x : pkgsCsv.split(",")) if (!x.trim().isEmpty() && !pkgs.contains(x.trim())) pkgs.add(x.trim());
        if (minsCsv != null) for (String x : minsCsv.split(",")) { try { mins.add(Integer.parseInt(x.trim())); } catch (Exception e) { mins.add(limitMin); } }
        while (mins.size() < pkgs.size()) mins.add(limitMin);
        if (preview && (limitMode || manualMode)) {
            // Preview: QirvoGlow's own lock icon in a glass circle explains the template
            GlassIconView lock = new GlassIconView(ctx, null, accent, true);
            LinearLayout lockWrap = new LinearLayout(ctx); lockWrap.setGravity(Gravity.CENTER);
            int ls = (int) (72 * d);
            lockWrap.addView(lock, new LinearLayout.LayoutParams(ls, ls));
            center.addView(lockWrap);
            floatForever(lockWrap, d);
            center.addView(styled(ctx, tv(ctx, limitMode ? L.prevLimit : L.prevManual, 15, "#d8b268", true), sansB(ctx), 0.04f));
        } else if ((limitMode || manualMode) && !pkgs.isEmpty()) {
            FrameLayout stack = new FrameLayout(ctx);
            int iconSize = (int) (58 * d); int step = (int) (40 * d);
            for (int i = 0; i < pkgs.size(); i++) {
                GlassIconView iv = new GlassIconView(ctx, pkgs.get(i), accent, false);
                FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(iconSize, iconSize);
                ip.leftMargin = i * step; stack.addView(iv, ip);
            }
            int stackW = iconSize + Math.max(0, pkgs.size()-1) * step;
            LinearLayout stackWrap = new LinearLayout(ctx); stackWrap.setGravity(Gravity.CENTER);
            stackWrap.addView(stack, new LinearLayout.LayoutParams(stackW, iconSize));
            center.addView(stackWrap);
            floatForever(stackWrap, d);
            StringBuilder names = new StringBuilder();
            for (int i = 0; i < pkgs.size(); i++) { if (i>0) names.append(" · "); names.append(appName(ctx, pkgs.get(i))); }
            center.addView(styled(ctx, tv(ctx, names.toString(), 15, "#d8b268", true), sansB(ctx), 0.03f));
        } else {
            center.addView(tv(ctx, limitMode ? "⏳" : manualMode ? "🎯" : "🕌", 34, "#d8b268", false));
            center.addView(styled(ctx, tv(ctx, limitMode ? ("⏱️ " + limitApp) : manualMode ? L.focus : prayerName(ctx), 15, "#d8b268", true), sansB(ctx), 0.06f));
        }
        final TextView countdown = tv(ctx, "00:00:00", 47, accent, true);
        countdown.setTypeface(digits(ctx));
        countdown.setFontFeatureSettings("tnum");
        countdown.setLetterSpacing(0.015f);
        countdown.setPadding(0, (int) (6 * d), 0, (int) (2 * d));
        countdown.setShadowLayer(18f, 0, 0, Color.parseColor(accent));
        center.addView(countdown);
        TextView ringSub = styled(ctx, tv(ctx, limitMode ? L.newDay : L.remaining, 11.5f, "#dcebe2", true), sansB(ctx), 0.02f);
        ringSub.setLetterSpacing(0.02f);
        ringSub.setPadding((int) (34 * d), 0, (int) (34 * d), 0);
        center.addView(ringSub);
        ringBox.addView(center, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT, Gravity.CENTER));
        LinearLayout.LayoutParams rp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, ringSize);
        rp.topMargin = (int) (28 * d);
        root.addView(ringBox, rp);

        TextView heading = tv(ctx, limitMode ? L.headLimit : manualMode ? L.headManual : L.headPrayer, 28, "#f7f2e4", true);
        heading.setLineSpacing(0f, 1.22f);
        heading.setShadowLayer(14f, 0, 2f, Color.parseColor("#66000000"));
        heading.setPadding(0, (int) (26 * d), 0, (int) (12 * d));
        root.addView(heading);
        StringBuilder detail = new StringBuilder();
        for (int i = 0; i < pkgs.size(); i++) { if (i>0) detail.append(", "); detail.append(appName(ctx,pkgs.get(i))).append(" ").append(mins.get(i)).append(" ").append(L.minutes); }
        String detailText = detail.length()>0 ? detail.toString()
                : (limitMode ? limitApp + " " + limitMin + " " + L.minutes : L.thisApp);
        TextView detailTv = tv(ctx, limitMode ? String.format(L.detLimit, detailText)
                : manualMode ? String.format(L.detManual, detailText, detailText)
                : L.detPrayer, 14.5f, "#b9d2c2", false);
        detailTv.setLineSpacing(0f, 1.32f);
        detailTv.setPadding((int) (6 * d), 0, (int) (6 * d), 0);
        root.addView(detailTv);

        LinearLayout card = new LinearLayout(ctx);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setGravity(Gravity.CENTER);
        card.setPadding((int) (22 * d), (int) (20 * d), (int) (22 * d), (int) (20 * d));
        GradientDrawable glass = new GradientDrawable(GradientDrawable.Orientation.TL_BR,
                new int[]{Color.parseColor("#2b5ef2a5"), Color.parseColor("#143d2a"), Color.parseColor("#2bd8b268")});
        glass.setCornerRadius(36f);
        glass.setStroke(2, Color.parseColor("#805ef2a5"));
        card.setBackground(glass);
        TextView verseAr = styled(ctx, tv(ctx, "أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ", 29, "#f0dfae", true), arabic(ctx), 0f);
        verseAr.setLineSpacing(0f, 1.5f);
        verseAr.setShadowLayer(12f, 0, 0, Color.parseColor("#55d8b268"));
        card.addView(verseAr);
        TextView verseTr = tv(ctx, L.verse, 14.5f, "#e2efe6", false);
        verseTr.setLineSpacing(0f, 1.34f);
        verseTr.setPadding(0, (int) (10 * d), 0, (int) (8 * d));
        card.addView(verseTr);
        card.addView(styled(ctx, tv(ctx, L.verseRef, 12.5f, "#e6c87e", false), sansB(ctx), 0.03f));
        LinearLayout.LayoutParams cp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        cp.topMargin = (int) (24 * d);
        root.addView(card, cp);

        // Dhikr sequence: Allahu Akbar x34 -> SubhanAllah x33 -> Alhamdulillah x33
        LinearLayout dhikr = new LinearLayout(ctx);
        dhikr.setOrientation(LinearLayout.VERTICAL);
        dhikr.setGravity(Gravity.CENTER_VERTICAL);
        dhikr.setPadding((int) (22 * d), (int) (18 * d), (int) (22 * d), (int) (18 * d));
        GradientDrawable dhikrBg = new GradientDrawable(GradientDrawable.Orientation.TL_BR,
                new int[]{Color.parseColor("#2b5ef2a5"), Color.parseColor("#143d2a"), Color.parseColor("#2bd8b268")});
        dhikrBg.setCornerRadius(36f);
        dhikrBg.setStroke(2, Color.parseColor("#805ef2a5"));
        dhikr.setBackground(dhikrBg);
        LinearLayout dhikrLeft = new LinearLayout(ctx);
        dhikrLeft.setOrientation(LinearLayout.VERTICAL);
        final String[] dhikrArabics = {"اللهُ أَكْبَر", "سُبْحَانَ اللَّهِ", "الْحَمْدُ لِلَّهِ"};
        final String[] dhikrNames = L.dhikr;
        final int[] dhikrTargets = {34, 33, 33};
        final int[] stage = {0};
        final int[] count = {0};
        final TextView dhikrArabic = styled(ctx, tv(ctx, dhikrArabics[0], 27, "#f0dfae", true), arabic(ctx), 0f);
        dhikrArabic.setGravity(Gravity.CENTER);
        dhikrArabic.setSingleLine(true);
        dhikrLeft.addView(dhikrArabic);
        final TextView dhikrCount = styled(ctx, tv(ctx, dhikrNames[0] + " · 0/34", 13.5f, accent, false), sansB(ctx), 0.02f);
        dhikrCount.setGravity(Gravity.CENTER);
        dhikrCount.setSingleLine(true);
        dhikrLeft.addView(dhikrCount);
        dhikr.addView(dhikrLeft, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));
        LinearLayout dhikrBtns = new LinearLayout(ctx);
        dhikrBtns.setOrientation(LinearLayout.HORIZONTAL);
        dhikrBtns.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams dbp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        dbp.topMargin = (int) (14 * d);
        dhikr.addView(dhikrBtns, dbp);
        final android.widget.ImageButton voiceBtn = new android.widget.ImageButton(ctx);
        voiceBtn.setScaleType(android.widget.ImageView.ScaleType.FIT_CENTER);
        voiceBtn.setPadding(0,0,0,0);
        voiceBtn.setBackgroundColor(android.graphics.Color.TRANSPARENT);
        final boolean[] voiceOn = {ctx.getSharedPreferences("qirvoglow", Context.MODE_PRIVATE).getBoolean("dhikr_voice", true)};
        try {
            java.io.InputStream is = ctx.getAssets().open("www/icons/voice-mic6.png");
            android.graphics.Bitmap bmp = android.graphics.BitmapFactory.decodeStream(is);
            voiceBtn.setImageBitmap(bmp);
        } catch (Exception ignored) {}
        GradientDrawable voiceBg = new GradientDrawable(GradientDrawable.Orientation.TL_BR,
                new int[]{Color.parseColor("#2bd8a0"), Color.parseColor("#0e7a52"), Color.parseColor("#043d2c")});
        voiceBg.setCornerRadius(60f);
        voiceBg.setStroke(2, Color.parseColor("#e8c97a"));
        voiceBtn.setOnClickListener(v -> {
            voiceOn[0] = !voiceOn[0];
            ctx.getSharedPreferences("qirvoglow", Context.MODE_PRIVATE).edit().putBoolean("dhikr_voice", voiceOn[0]).apply();
            try {
                java.io.InputStream is2 = ctx.getAssets().open(voiceOn[0] ? "www/icons/voice-mic6.png" : "www/icons/voice-mic6-off.png");
                voiceBtn.setImageBitmap(android.graphics.BitmapFactory.decodeStream(is2));
            } catch (Exception ignored) {}
        });
        LinearLayout.LayoutParams vbp = new LinearLayout.LayoutParams((int) (52 * d), (int) (52 * d));
        vbp.leftMargin = (int) (18 * d);
        dhikrBtns.addView(voiceBtn, vbp);
        Button reset = new Button(ctx);
        reset.setText("↻");
        reset.setTextSize(19);
        reset.setTypeface(sansB(ctx));
        reset.setTextColor(Color.parseColor("#d7e6dc"));
        GradientDrawable resetBg = new GradientDrawable();
        resetBg.setCornerRadius(60f);
        resetBg.setColor(Color.parseColor("#143d2a"));
        resetBg.setStroke(2, Color.parseColor("#805ef2a5"));
        reset.setBackground(resetBg);
        reset.setOnClickListener(v -> {
            count[0] = 0;
            if (stage[0] == 3) dhikrCount.setText(L.durood + " · 0/100");
            else if (stage[0] == 4) dhikrCount.setText(L.astagh + " · 0/100");
            else if (stage[0] < 3) dhikrCount.setText(dhikrNames[stage[0]] + " · 0/" + dhikrTargets[stage[0]]);
        });
        reset.setOnLongClickListener(v -> {
            stage[0] = 0; count[0] = 0;
            dhikrArabic.setText(dhikrArabics[0]);
            dhikrCount.setText(dhikrNames[0] + " · 0/34");
            return true;
        });
        LinearLayout.LayoutParams rsp = new LinearLayout.LayoutParams((int) (52 * d), (int) (52 * d));
        rsp.leftMargin = (int) (16 * d); rsp.rightMargin = (int) (4 * d);
        dhikrBtns.addView(reset, rsp);
        Button countBtn = new Button(ctx);
        countBtn.setText(L.count);
        countBtn.setTextColor(Color.parseColor("#041410"));
        countBtn.setTypeface(sansB(ctx));
        countBtn.setTextSize(15);
        countBtn.setLetterSpacing(0.04f);
        countBtn.setPadding((int) (20 * d), 0, (int) (20 * d), 0);
        GradientDrawable countBg = new GradientDrawable();
        countBg.setCornerRadius(36f);
        countBg.setColor(Color.parseColor(accent));
        countBtn.setBackground(countBg);
        // STREAM_ALARM, not MUSIC: media is muted while the lock is on
        // (blocked app's video sound), but the dhikr ting must still sound.
        final ToneGenerator tone = new ToneGenerator(AudioManager.STREAM_ALARM, 50);
        countBtn.setOnClickListener(v -> {
            try {
                dhikrArabic.animate().cancel();
                dhikrArabic.setScaleX(1.18f); dhikrArabic.setScaleY(1.18f);
                dhikrArabic.animate().scaleX(1f).scaleY(1f).setDuration(420)
                    .setInterpolator(new android.view.animation.OvershootInterpolator(2.2f)).start();
            } catch (Exception ignored) {}
            // Sheikh 2026-12-22: ElevenLabs voice, 3 emotions cycling 1-2-3-1...
            if (ctx.getSharedPreferences("qirvoglow", Context.MODE_PRIVATE).getBoolean("dhikr_voice", true)) try {
                String[] voiceKeys = {"allahu-akbar","subhanallah","alhamdulillah","sallallahu","astaghfirullah"};
                int st = Math.min(stage[0], 4);
                int variant = (count[0] % 3) + 1;
                android.content.res.AssetFileDescriptor afd = ctx.getAssets().openFd("www/audio/dhikr-" + voiceKeys[st] + "-" + variant + ".mp3");
                android.media.MediaPlayer mp = new android.media.MediaPlayer();
                mp.setAudioStreamType(AudioManager.STREAM_MUSIC);
                mp.setDataSource(afd.getFileDescriptor(), afd.getStartOffset(), afd.getLength());
                mp.setOnCompletionListener(m -> { try { m.release(); } catch (Exception ignored) {} });
                mp.prepare(); mp.start();
            } catch (Exception ignored) {}
            try { tone.startTone(ToneGenerator.TONE_PROP_BEEP, 90); } catch (Exception ignored) {}
            try {
                Vibrator vib = (Vibrator) ctx.getSystemService(Context.VIBRATOR_SERVICE);
                if (vib != null) vib.vibrate(18);
            } catch (Exception ignored) {}
            if (stage[0] >= 5) { stage[0] = 0; count[0] = 0; dhikrArabic.setTextSize(27); dhikrArabic.setTextColor(Color.parseColor("#e9d9a6")); dhikrArabic.setShadowLayer(0f, 0, 0, 0); }
            count[0]++;
            int target = stage[0] >= 3 ? 100 : dhikrTargets[stage[0]];
            if (count[0] >= target) {
                stage[0]++;
                count[0] = 0;
                try { tone.startTone(ToneGenerator.TONE_PROP_ACK, 220); } catch (Exception ignored) {}
                if (stage[0] == 3) {
                    dhikrArabic.setText("صَلَّى ٱللَّٰهُ عَلَيْهِ وَسَلَّمَ");
                    dhikrArabic.setTextSize(25);
                    dhikrArabic.setTextColor(Color.parseColor("#f2c542"));
                    dhikrArabic.setShadowLayer(16f, 0, 0, Color.parseColor("#5ef2a5"));
                    dhikrCount.setText(L.durood + " · 0/100");
                    try {
                        android.os.Handler h = new android.os.Handler(android.os.Looper.getMainLooper());
                        h.postDelayed(() -> { try { tone.startTone(ToneGenerator.TONE_PROP_ACK, 260); } catch (Exception ignored) {} }, 280);
                        h.postDelayed(() -> { try { tone.startTone(ToneGenerator.TONE_CDMA_ALERT_CALL_GUARD, 320); } catch (Exception ignored) {} }, 560);
                    } catch (Exception ignored) {}
                    return;
                }
                if (stage[0] == 4) {
                    dhikrArabic.setText("أَسْتَغْفِرُ ٱللَّٰهَ");
                    dhikrCount.setText(L.astagh + " · 0/100");
                    return;
                }
            }
            if (stage[0] >= 5) {
                dhikrCount.setText(L.astagh + " · 100/100 " + L.complete);
                try { tone.startTone(ToneGenerator.TONE_PROP_ACK, 320); } catch (Exception ignored) {}
                return;
            }
            if (stage[0] == 3) {
                dhikrCount.setText(L.durood + " · " + count[0] + "/100");
                return;
            }
            if (stage[0] == 4) {
                dhikrCount.setText(L.astagh + " · " + count[0] + "/100");
                return;
            }
            dhikrArabic.setText(dhikrArabics[stage[0]]);
            dhikrCount.setText(dhikrNames[stage[0]] + " · " + count[0] + "/" + dhikrTargets[stage[0]]);
        });
        LinearLayout.LayoutParams cbp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT, (int) (52 * d));
        cbp.leftMargin = (int) (12 * d);
        dhikrBtns.addView(countBtn, cbp);
        LinearLayout.LayoutParams dp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        dp.topMargin = (int) (16 * d);
        root.addView(dhikr, dp);

        Button open = new Button(ctx);
        open.setText(exitLabel != null ? exitLabel : L.open);
        open.setTextColor(Color.parseColor("#041410"));
        open.setTypeface(sansB(ctx));
        open.setTextSize(15.5f);
        open.setLetterSpacing(0.05f);
        GradientDrawable btnBg = new GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT,
                new int[]{Color.parseColor("#3dff9e"), Color.parseColor("#d8b268")});
        btnBg.setCornerRadius(40f);
        open.setBackground(btnBg);
        open.setOnClickListener(v -> { if (onExit != null) onExit.run(); });
        LinearLayout.LayoutParams op = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, (int) (54 * d));
        op.topMargin = (int) (24 * d);
        root.addView(open, op);

        ScrollView scroll = new ScrollView(ctx);
        scroll.setFillViewport(true);
        scroll.addView(root);
        FrameLayout wrap = new FrameLayout(ctx);
        wrap.setBackground(root.getBackground());
        root.setBackground(null);
        wrap.addView(new GlowView(ctx, accent), new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        wrap.addView(scroll, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        ParticleView particles = new ParticleView(ctx, accent);
        wrap.addView(particles, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        wrap.addView(new SweepView(ctx, accent), new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        // Premium staggered entrance: each block rises + fades in turn
        animateIn(top, 0, d);
        ringBox.setAlpha(0f); ringBox.setScaleX(0.9f); ringBox.setScaleY(0.9f);
        ringBox.animate().alpha(1f).scaleX(1f).scaleY(1f).setStartDelay(120).setDuration(750)
                .setInterpolator(new android.view.animation.DecelerateInterpolator(1.5f)).start();
        animateIn(heading, 320, d);
        animateIn(detailTv, 440, d);
        animateIn(card, 560, d);
        animateIn(dhikr, 680, d);
        animateIn(open, 800, d);
        android.animation.ObjectAnimator pulse = android.animation.ObjectAnimator.ofFloat(ringBox, "scaleX", 1f, 1.018f);
        pulse.setDuration(1600); pulse.setRepeatMode(android.animation.ValueAnimator.REVERSE);
        pulse.setRepeatCount(android.animation.ValueAnimator.INFINITE); pulse.start();
        android.animation.ObjectAnimator pulseY = android.animation.ObjectAnimator.ofFloat(ringBox, "scaleY", 1f, 1.018f);
        pulseY.setDuration(1600); pulseY.setRepeatMode(android.animation.ValueAnimator.REVERSE);
        pulseY.setRepeatCount(android.animation.ValueAnimator.INFINITE); pulseY.start();

        // Countdown; stops when the view leaves the window (overlay removed).
        final long total = Math.max(1, endAt - System.currentTimeMillis());
        final Handler handler = new Handler(Looper.getMainLooper());
        final boolean[] alive = {true};
        final Runnable[] tick = new Runnable[1];
        tick[0] = () -> {
            if (!alive[0]) return;
            long ms = endAt - System.currentTimeMillis();
            if (ms <= 0) {
                countdown.setText("00:00:00");
                ring.fraction = 0f;
                ring.invalidate();
                if (exitOnFinish && onExit != null) onExit.run();
                return;
            }
            long s = ms / 1000;
            countdown.setText(String.format(Locale.US, "%02d:%02d:%02d",
                    s / 3600, (s / 60) % 60, s % 60));
            ring.fraction = (float) ms / (float) total;
            ring.invalidate();
            handler.postDelayed(tick[0], 250);
        };
        scroll.addOnAttachStateChangeListener(new View.OnAttachStateChangeListener() {
            @Override public void onViewAttachedToWindow(View v) { handler.post(tick[0]); }
            @Override public void onViewDetachedFromWindow(View v) {
                alive[0] = false;
                handler.removeCallbacks(tick[0]);
                try { tone.release(); } catch (Exception ignored) {}
            }
        });
        handler.post(tick[0]);
        return wrap;
    }

    // Premium drawn speaker icon (Sheikh 2026-12-22), no emoji.
    static android.graphics.drawable.BitmapDrawable speakerIcon(Context ctx, boolean on) {
        int sz = 96;
        android.graphics.Bitmap bmp = android.graphics.Bitmap.createBitmap(sz, sz, android.graphics.Bitmap.Config.ARGB_8888);
        android.graphics.Canvas c = new android.graphics.Canvas(bmp);
        android.graphics.Paint p = new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG);
        p.setColor(Color.parseColor("#ffe9a8"));
        android.graphics.Path sp = new android.graphics.Path();
        sp.moveTo(18, 38); sp.lineTo(32, 38); sp.lineTo(52, 22); sp.lineTo(52, 74); sp.lineTo(32, 58); sp.lineTo(18, 58); sp.close();
        c.drawPath(sp, p);
        p.setStyle(android.graphics.Paint.Style.STROKE); p.setStrokeCap(android.graphics.Paint.Cap.ROUND);
        if (on) {
            p.setStrokeWidth(7f);
            c.drawArc(new android.graphics.RectF(46, 34, 74, 62), -55, 110, false, p);
            p.setStrokeWidth(6f);
            c.drawArc(new android.graphics.RectF(52, 24, 88, 72), -55, 110, false, p);
        } else {
            p.setColor(Color.parseColor("#c62828")); p.setStrokeWidth(8f);
            c.drawLine(60, 36, 82, 60, p); c.drawLine(82, 36, 60, 60, p);
        }
        return new android.graphics.drawable.BitmapDrawable(ctx.getResources(), bmp);
    }
}
