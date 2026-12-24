package io.github.rodtrip2.maboussole.tablette;

import android.app.Activity;
import android.app.ActivityManager;
import android.app.KeyguardManager;
import android.app.admin.DevicePolicyManager;
import android.app.role.RoleManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.os.Build;
import android.os.UserManager;
import android.provider.Settings;

/**
 * Verrouillage de la tablette. Deux niveaux :
 * - complet : l'application est « propriétaire » de la tablette (installation depuis un ordinateur) ;
 * - simple : sans rien effacer. L'application est l'écran d'accueil et s'épingle à l'écran. Pour retirer
 *   l'épingle sans passer par le menu soignant, Android demande son propre code, s'il y en a un.
 */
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

    /** Code de l'écran de verrouillage d'Android : c'est lui qui protège le verrouillage simple. */
    boolean hasAndroidCode() {
        return context.getSystemService(KeyguardManager.class).isDeviceSecure();
    }

    String level() {
        if (isLocked()) return "verrouillage complet";
        if (context.getSystemService(ActivityManager.class).getLockTaskModeState() != ActivityManager.LOCK_TASK_MODE_PINNED) {
            return "non verrouillée";
        }
        return hasAndroidCode() ? "verrouillage simple" : "verrouillage faible (pas de code Android)";
    }

    /**
     * Verrouillage simple, première étape : devenir l'écran d'accueil.
     * Renvoie la demande à afficher, ou null si c'est déjà le cas.
     */
    Intent askToBeHome() {
        setHome(true);
        if (Build.VERSION.SDK_INT >= 29) {
            RoleManager roles = context.getSystemService(RoleManager.class);
            if (!roles.isRoleAvailable(RoleManager.ROLE_HOME) || roles.isRoleHeld(RoleManager.ROLE_HOME)) return null;
            return roles.createRequestRoleIntent(RoleManager.ROLE_HOME);
        }
        ResolveInfo current = context.getPackageManager().resolveActivity(
                new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME), PackageManager.MATCH_DEFAULT_ONLY);
        if (current != null && context.getPackageName().equals(current.activityInfo.packageName)) return null;
        return new Intent(Settings.ACTION_HOME_SETTINGS);
    }

    /** Verrouillage simple, seconde étape : épingler l'application (Android demande confirmation). */
    void pin(Activity activity) {
        // Utilisable sans le code Android quand l'écran s'est éteint ; en sortir ramène à l'écran verrouillé
        activity.setShowWhenLocked(true);
        if (context.getSystemService(ActivityManager.class).getLockTaskModeState() == ActivityManager.LOCK_TASK_MODE_NONE) {
            activity.startLockTask();
        }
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
        activity.setShowWhenLocked(false);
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
