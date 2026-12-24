package com.qirvo.glow;
import android.content.*;
import android.os.Build;
public class BootReceiver extends BroadcastReceiver {
  @Override public void onReceive(Context c, Intent i) {
    // Restore-alarm / boot / update: first make sure a prayer silence that
    // already ended is undone even if nothing else needs the service.
    PrayerSilent.reconcileAfterBoot(c);
    QirvoAlarm.scheduleAll(c);
    SharedPreferences p=c.getSharedPreferences("qirvoglow",Context.MODE_PRIVATE);
    boolean need=p.getBoolean("lock_enabled",false)
      ||p.getBoolean("lock_dnd",false)
      ||p.getBoolean("summary_enabled",false)
      ||PrayerSilent.isApplied(c)
      ||!p.getString("daily_limits","").trim().isEmpty()
      ||p.getLong("lock_test_until",0)>System.currentTimeMillis();
    if(!need) return;
    Intent svc=new Intent(c,PrayerLockService.class);
    try{ if(Build.VERSION.SDK_INT>=26)c.startForegroundService(svc); else c.startService(svc);}catch(Exception ignored){}
  }
}
