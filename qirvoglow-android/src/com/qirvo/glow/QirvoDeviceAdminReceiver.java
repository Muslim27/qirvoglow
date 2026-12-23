package com.qirvo.glow;

import android.app.admin.DeviceAdminReceiver;
import android.content.Context;
import android.content.Intent;
import android.widget.Toast;

/**
 * Uninstall protection: while this device admin is active, Android
 * refuses to uninstall QirvoGlow. The user must deactivate the admin
 * first (button in Prayer Lock page, or Settings > Security > Device
 * admin apps), then uninstall normally. No device policies are used.
 */
public class QirvoDeviceAdminReceiver extends DeviceAdminReceiver {
    @Override public void onEnabled(Context context, Intent intent) {
        try { Toast.makeText(context, "QirvoGlow uninstall protection ON", Toast.LENGTH_SHORT).show(); } catch (Exception ignored) {}
    }
    @Override public void onDisabled(Context context, Intent intent) {
        try { Toast.makeText(context, "QirvoGlow uninstall protection OFF", Toast.LENGTH_SHORT).show(); } catch (Exception ignored) {}
    }
}
