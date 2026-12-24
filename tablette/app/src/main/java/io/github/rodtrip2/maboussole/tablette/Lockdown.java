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
import android.util.Log;

/**
 * Verrouillage de la tablette. Deux niveaux :
 * - complet : l'application est « propriétaire » de la tablette, ou seulement de l'utilisateur Android
 *   « Ma boussole » (déclaration depuis un ordinateur ; dans le second cas, rien n'est effacé) ;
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
        return isDeviceOwner() || dpm.isProfileOwnerApp(context.getPackageName());
    }

    private boolean isDeviceOwner() {
        return dpm.isDeviceOwnerApp(context.getPackageName());
    }

    /** Utilisateur Android ajouté pour Ma boussole, à côté de l'utilisateur principal. */
    boolean isSeparateUser() {
        return !context.getSystemService(UserManager.class).isSystemUser();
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
        if (hasAndroidCode()) return "verrouillage simple";
        return isSeparateUser() ? "verrouillage simple, utilisateur sans code" : "verrouillage faible (pas de code Android)";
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

    boolean isPinned() {
        return context.getSystemService(ActivityManager.class).getLockTaskModeState() != ActivityManager.LOCK_TASK_MODE_NONE;
    }

    /** L'écran d'impression d'Android n'est autorisé que si le soignant a activé l'impression. */
    void allowPrinting(boolean allowed) {
        if (!isOwner()) return;
        dpm.setLockTaskPackages(admin, allowed
                ? new String[] {context.getPackageName(), "com.android.printspooler"}
                : new String[] {context.getPackageName()});
    }

    void lock(Activity activity) {
        if (!isOwner()) return;
        if (!isLocked()) allowPrinting(false);
        // Heure et batterie visibles, extinction possible ; ni accueil, ni notifications, ni applis récentes
        dpm.setLockTaskFeatures(admin, DevicePolicyManager.LOCK_TASK_FEATURE_SYSTEM_INFO
                | DevicePolicyManager.LOCK_TASK_FEATURE_GLOBAL_ACTIONS);
        restrict(true);
        activity.setShowWhenLocked(true);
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
            restrict(false);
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
        if (isDeviceOwner()) dpm.clearDeviceOwnerApp(context.getPackageName());
        else if (isOwner()) dpm.clearProfileOwner(admin);
    }

    private void restrict(boolean on) {
        for (String r : RESTRICTIONS) {
            attempt(() -> {
                if (on) dpm.addUserRestriction(admin, r);
                else dpm.clearUserRestriction(admin, r);
            });
        }
        attempt(() -> dpm.setScreenCaptureDisabled(admin, on)); // une capture d'écran resterait sur la tablette
        attempt(() -> dpm.setCameraDisabled(admin, on));
        attempt(() -> dpm.setKeyguardDisabled(admin, on)); // pas d'écran de verrouillage entre deux usages
    }

    /** Certains réglages sont réservés au propriétaire de toute la tablette : on s'en passe pour un seul utilisateur. */
    private static void attempt(Runnable setting) {
        try {
            setting.run();
        } catch (SecurityException e) {
            Log.i("Boussole", "Réglage non disponible : " + e.getMessage());
        }
    }

    private void setHome(boolean on) {
        context.getPackageManager().setComponentEnabledSetting(home,
                on ? PackageManager.COMPONENT_ENABLED_STATE_ENABLED : PackageManager.COMPONENT_ENABLED_STATE_DISABLED,
                PackageManager.DONT_KILL_APP);
    }
}
