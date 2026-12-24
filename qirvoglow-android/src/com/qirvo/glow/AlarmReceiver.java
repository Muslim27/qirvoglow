package com.qirvo.glow;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

public class AlarmReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        String id = i.getStringExtra(QirvoAlarm.EXTRA_ID);
        if (id == null) return;
        Intent svc = new Intent(c, AlarmRingService.class).putExtra(QirvoAlarm.EXTRA_ID, id);
        try {
            if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(svc); else c.startService(svc);
        } catch (Exception ignored) {}
        QirvoAlarm.scheduleAll(c);
    }
}
