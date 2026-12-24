package io.github.rodtrip2.maboussole.tablette;

import android.app.Activity;
import android.app.ActivityManager;
import android.app.admin.DevicePolicyManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.os.UserManager;

/** Verrouillage de la tablette. Complet seulement si l'application en est « propriétaire ». */
final class Lockdown {
    private static final String[] RESTRICTIONS = {
        UserManager.DISALLOW_SAFE_BOOT, // le mode sans échec contournerait le verrouillage
        UserManager.DISALLOW_ADD_USER,
        UserManager.DISALLOW_MOUNT_PHYSICAL_MEDIA,
        UserManager.DISALLOW_USB_FILE_TRANSFER,
    };

    private final Context context;
    private final DevicePolicyManager dpm;
    private final ComponentName admin;
    private final ComponentName home;

    Lockdown(Context context) {
        this.context = context.getApplicationContext();
        dpm = context.getSystemService(DevicePolicyManager.class);
        admin = new ComponentName(context, AdminReceiver.class);
        home = new ComponentName(context.getPackageName(), context.getPackageName() + ".AccueilVerrouille");
    }

    boolean isOwner() {
        return dpm.isDeviceOwnerApp(context.getPackageName());
    }

    boolean isLocked() {
        return context.getSystemService(ActivityManager.class).getLockTaskModeState()
                == ActivityManager.LOCK_TASK_MODE_LOCKED;
    }

    void lock(Activity activity) {
        if (!isOwner()) return;
        dpm.setLockTaskPackages(admin, new String[] {context.getPackageName()});
        // Heure et batterie visibles, extinction possible ; ni accueil, ni notifications, ni applis récentes
        dpm.setLockTaskFeatures(admin, DevicePolicyManager.LOCK_TASK_FEATURE_SYSTEM_INFO
                | DevicePolicyManager.LOCK_TASK_FEATURE_GLOBAL_ACTIONS);
        for (String r : RESTRICTIONS) dpm.addUserRestriction(admin, r);
        dpm.setScreenCaptureDisabled(admin, true); // une capture d'écran resterait sur la tablette
        dpm.setCameraDisabled(admin, true);
        dpm.setKeyguardDisabled(admin, true); // pas d'écran de verrouillage Android entre deux usages
        setHome(true);
        IntentFilter filter = new IntentFilter(Intent.ACTION_MAIN);
        filter.addCategory(Intent.CATEGORY_HOME);
        filter.addCategory(Intent.CATEGORY_DEFAULT);
        dpm.clearPackagePersistentPreferredActivities(admin, context.getPackageName());
        dpm.addPersistentPreferredActivity(admin, filter, home);
        if (!isLocked()) activity.startLockTask();
    }

    void unlock(Activity activity) {
        if (isOwner()) {
            dpm.clearPackagePersistentPreferredActivities(admin, context.getPackageName());
            for (String r : RESTRICTIONS) dpm.clearUserRestriction(admin, r);
            dpm.setScreenCaptureDisabled(admin, false);
            dpm.setCameraDisabled(admin, false);
            dpm.setKeyguardDisabled(admin, false);
        }
        if (context.getSystemService(ActivityManager.class).getLockTaskModeState()
                != ActivityManager.LOCK_TASK_MODE_NONE) {
            activity.stopLockTask();
        }
        setHome(false);
    }

    /** Rend la tablette : l'application n'en est plus propriétaire et peut être désinstallée. */
    @SuppressWarnings("deprecation")
    void release(Activity activity) {
        unlock(activity);
        if (isOwner()) dpm.clearDeviceOwnerApp(context.getPackageName());
    }

    private void setHome(boolean on) {
        context.getPackageManager().setComponentEnabledSetting(home,
                on ? PackageManager.COMPONENT_ENABLED_STATE_ENABLED : PackageManager.COMPONENT_ENABLED_STATE_DISABLED,
                PackageManager.DONT_KILL_APP);
    }
}
