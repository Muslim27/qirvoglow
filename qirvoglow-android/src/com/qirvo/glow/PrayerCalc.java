package com.qirvo.glow;

import java.util.Calendar;

/** Native port of web calculatePrayerTimes (islamicMath.ts) so the Prayer
 *  Lock recomputes today's waqt itself every day, even if the app UI is
 *  never opened. Returns decimal hours [fajr,dhuhr,asr,maghrib,isha]. */
public final class PrayerCalc {
    private PrayerCalc() {}

    private static double dtr(double d) { return d * Math.PI / 180.0; }
    private static double rtd(double r) { return r * 180.0 / Math.PI; }
    private static double fixAngle(double a) { return ((a % 360) + 360) % 360; }
    private static double fixHour(double h) { return ((h % 24) + 24) % 24; }

    private static double julianDate(int year, int month, int day) {
        int y = year, m = month;
        if (m <= 2) { y -= 1; m += 12; }
        int A = y / 100;
        int B = 2 - A + A / 4;
        return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + B - 1524.5;
    }

    private static Double hourAngle(double lat, double decl, double angleDeg) {
        double term = (-Math.sin(dtr(angleDeg)) - Math.sin(dtr(lat)) * Math.sin(dtr(decl)))
                / (Math.cos(dtr(lat)) * Math.cos(dtr(decl)));
        if (term > 1 || term < -1) return null;
        return rtd(Math.acos(term)) / 15.0;
    }

    public static double[] timesToday(double lat, double lng, double tzHours,
                                      String method, boolean hanafi) {
        return timesFor(Calendar.getInstance(), lat, lng, tzHours, method, hanafi);
    }

    public static double[] timesFor(Calendar now, double lat, double lng, double tzHours,
                                    String method, boolean hanafi) {
        double fajrAngle = 18, ishaAngle = 17;
        Double ishaMinutes = null, maghribAngle = null;
        if ("ISNA".equals(method)) { fajrAngle = 15; ishaAngle = 15; }
        else if ("Egypt".equals(method)) { fajrAngle = 19.5; ishaAngle = 17.5; }
        else if ("Makkah".equals(method)) { fajrAngle = 18.5; ishaMinutes = 90.0; }
        else if ("Karachi".equals(method)) { fajrAngle = 18; ishaAngle = 18; }
        else if ("Tehran".equals(method)) { fajrAngle = 17.7; ishaAngle = 14; maghribAngle = 4.5; }
        else if ("Singapore".equals(method)) { fajrAngle = 20; ishaAngle = 18; }

        double jd = julianDate(now.get(Calendar.YEAR), now.get(Calendar.MONTH) + 1,
                now.get(Calendar.DAY_OF_MONTH)) - lng / (15 * 24.0);
        double D = (jd + 0.5) - 2451545.0;
        double g = fixAngle(357.529 + 0.98560028 * D);
        double q = fixAngle(280.459 + 0.98564736 * D);
        double L = fixAngle(q + 1.915 * Math.sin(dtr(g)) + 0.02 * Math.sin(dtr(2 * g)));
        double e = 23.439 - 0.00000036 * D;
        double RA = rtd(Math.atan2(Math.cos(dtr(e)) * Math.sin(dtr(L)), Math.cos(dtr(L)))) / 15.0;
        double eqTime = q / 15.0 - fixHour(RA);
        double decl = rtd(Math.asin(Math.sin(dtr(e)) * Math.sin(dtr(L))));

        double midDay = fixHour(12 + tzHours - lng / 15.0 - eqTime);
        Double sunriseHaBox = hourAngle(lat, decl, 0.833);
        double sunriseHa = sunriseHaBox != null ? sunriseHaBox : 6;
        double sunrise = fixHour(midDay - sunriseHa);
        double maghrib = fixHour(midDay + sunriseHa);

        Double fajrHa = hourAngle(lat, decl, fajrAngle);
        double fajr = fajrHa != null ? fixHour(midDay - fajrHa) : fixHour(sunrise - 1.5);

        double shadow = hanafi ? 2 : 1;
        double asrAngle = -rtd(Math.atan(1.0 / (shadow + Math.tan(dtr(Math.abs(lat - decl))))));
        Double asrHa = hourAngle(lat, decl, asrAngle);
        double asr = fixHour(midDay + (asrHa != null ? asrHa : 3.5));

        if (maghribAngle != null) {
            Double mHa = hourAngle(lat, decl, maghribAngle);
            if (mHa != null) maghrib = fixHour(midDay + mHa);
        }
        double isha;
        if (ishaMinutes != null) isha = fixHour(maghrib + ishaMinutes / 60.0);
        else {
            Double iHa = hourAngle(lat, decl, ishaAngle);
            isha = iHa != null ? fixHour(midDay + iHa) : fixHour(maghrib + 1.5);
        }
        return new double[]{fajr, fixHour(midDay + 1.0 / 60.0), asr, maghrib, isha};
    }

    /** Season-aware BD jamaat offsets (lock = jamaat-5), port of lockOffsets.ts. */
    public static int[] seasonalBdOffsets(double[] t) {
        int[] m = new int[5];
        for (int i = 0; i < 5; i++) m[i] = (int) Math.round(t[i] * 60);
        int fajrJ = Math.max(285, Math.min(360, m[0] + 45));
        int dhuhrJ = 13 * 60 + 15;
        int asrJ = (int) (Math.ceil((m[2] + 20) / 15.0) * 15);
        int maghribJ = m[3] + 10;
        int ishaJ = Math.max(19 * 60 + 30, Math.min(20 * 60 + 30, m[4] + 53));
        int[] j = {fajrJ, dhuhrJ, asrJ, maghribJ, ishaJ};
        int[] out = new int[5];
        for (int i = 0; i < 5; i++) out[i] = Math.max(0, j[i] - 5 - m[i]);
        return out;
    }
}
