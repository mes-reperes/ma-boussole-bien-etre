package io.github.rodtrip2.maboussole.tablette;

import android.content.SharedPreferences;
import android.util.Base64;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;

/**
 * Code soignant. Seule son empreinte est gardée (PBKDF2, sel aléatoire), jamais le code lui-même.
 * Après 5 erreurs, il faut attendre : 1 minute, puis 5, puis 15 à chaque nouvelle erreur.
 */
final class PinCode {
    static final int MIN_LENGTH = 6;
    private static final int FREE_TRIES = 5;
    private static final long[] WAIT_MS = {60_000, 300_000, 900_000};
    private static final int ITERATIONS = 120_000;

    private final SharedPreferences prefs;

    PinCode(SharedPreferences prefs) {
        this.prefs = prefs;
    }

    boolean isSet() {
        return prefs.contains("hash");
    }

    static boolean isAcceptable(String pin) {
        // Au moins 6 chiffres, ni tous identiques, ni une suite évidente
        return pin.matches("\\d{" + MIN_LENGTH + ",12}")
                && pin.chars().distinct().count() > 2
                && !"0123456789012".contains(pin)
                && !"9876543210987".contains(pin);
    }

    void set(String pin) {
        byte[] salt = new byte[16];
        new SecureRandom().nextBytes(salt);
        prefs.edit()
                .putString("salt", Base64.encodeToString(salt, Base64.NO_WRAP))
                .putString("hash", Base64.encodeToString(derive(pin, salt), Base64.NO_WRAP))
                .remove("failures")
                .remove("until")
                .commit();
    }

    /** Attente restante avant un nouvel essai, en millisecondes. */
    long waitMs(long now) {
        long left = prefs.getLong("until", 0) - now;
        // Horloge déréglée (batterie vide) : jamais plus que l'attente maximale
        return Math.max(0, Math.min(left, WAIT_MS[WAIT_MS.length - 1]));
    }

    boolean check(String pin, long now) {
        if (!isSet() || waitMs(now) > 0) return false;
        byte[] salt = Base64.decode(prefs.getString("salt", ""), Base64.NO_WRAP);
        byte[] expected = Base64.decode(prefs.getString("hash", ""), Base64.NO_WRAP);
        if (MessageDigest.isEqual(expected, derive(pin, salt))) {
            prefs.edit().remove("failures").remove("until").commit();
            return true;
        }
        int failures = prefs.getInt("failures", 0) + 1;
        SharedPreferences.Editor e = prefs.edit().putInt("failures", failures);
        if (failures >= FREE_TRIES) {
            e.putLong("until", now + WAIT_MS[Math.min(failures - FREE_TRIES, WAIT_MS.length - 1)]);
        }
        e.commit();
        return false;
    }

    private static byte[] derive(String pin, byte[] salt) {
        try {
            PBEKeySpec spec = new PBEKeySpec(pin.toCharArray(), salt, ITERATIONS, 256);
            return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }
}
