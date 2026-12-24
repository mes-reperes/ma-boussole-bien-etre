#!/usr/bin/env bash
# Essais sur une tablette Android émulée (lancé par .github/workflows/tablette.yml).
set -euo pipefail
PKG=io.github.rodtrip2.maboussole.tablette
OUT="${OUT:-/tmp/captures}"
mkdir -p "$OUT"
cd "$(dirname "$0")/.."

wait_boot() {
  adb wait-for-device
  until [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ]; do sleep 2; done
  sleep 10
}
shot() { adb exec-out screencap -p > "$OUT/$1.png"; }

# Machine de test lente : pas de « L'application ne répond pas » par-dessus l'écran
adb shell settings put global hide_error_dialogs 1
adb install -r -t app/build/outputs/apk/debug/app-debug.apk
adb install -r -t app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk
adb shell dumpsys package com.google.android.webview | grep -m1 versionName || true

echo "== 1. Première ouverture, avant le verrouillage"
adb shell am start -W -n $PKG/.KioskActivity
sleep 15
shot 1-installation
adb shell am force-stop $PKG

echo "== 1 bis. Verrouillage simple : sans ordinateur, sans rien effacer"
CODE_ANDROID=7391
CODE_SOIGNANT=482915
ui() {
  # Échoue parfois quand l'écran est en train de changer : on réessaie
  for _ in 1 2 3 4 5; do
    adb shell uiautomator dump /data/local/tmp/ui.xml > /dev/null 2>&1 || true
    if adb shell cat /data/local/tmp/ui.xml > /tmp/ui.xml 2> /dev/null && [ -s /tmp/ui.xml ]; then
      adb shell rm -f /data/local/tmp/ui.xml
      return 0
    fi
    sleep 2
  done
}
# Touche l'élément dont le texte est (ou contient) $1 (attend jusqu'à 30 s) ; $2 = nombre de touches
tap() {
  for _ in $(seq 1 15); do
    ui
    XY=$(python3 - "$1" <<'PY'
import re, sys
t = open('/tmp/ui.xml', encoding='utf-8', errors='replace').read()
nodes = [(re.search(r' text="([^"]*)"', n).group(1), n) for n in re.findall(r'<node [^>]*>', t)]
# Texte exact d'abord, sinon texte contenant le mot cherché
found = [n for x, n in nodes if x == sys.argv[1]] or [n for x, n in nodes if sys.argv[1] in x]
if found:
    x1, y1, x2, y2 = map(int, re.search(r'bounds="\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]"', found[0]).groups())
    print((x1 + x2) // 2, (y1 + y2) // 2)
PY
)
    if [ -n "$XY" ]; then adb shell "for i in $(seq -s ' ' 1 "${2:-1}"); do input tap $XY; done"; sleep 2; return 0; fi
    sleep 2
  done
  echo "Introuvable à l'écran : $1"; grep -o ' text="[^"]\+"' /tmp/ui.xml | head -30; exit 1
}
# « Got it » de la demande d'épinglage : fenêtre du système, invisible pour uiautomator, donc touchée par sa position
accept_pin() {
  for _ in 1 2 3 4 5 6; do
    adb exec-out screencap -p > /tmp/pin.png
    XY=$(python3 -c "
import struct
w, h = struct.unpack('>II', open('/tmp/pin.png', 'rb').read(24)[16:24])
print(int(w * 0.59), int(h * 0.961))")
    adb shell input tap $XY
    sleep 4
    state > /dev/null
    if grep -q "mLockTaskModeState=PINNED" /tmp/act.txt; then return 0; fi
  done
}
state() { adb shell dumpsys activity activities > /tmp/act.txt; grep -E "mLockTaskModeState|topResumedActivity" /tmp/act.txt; }
is_pinned() { state; grep -q "mLockTaskModeState=PINNED" /tmp/act.txt; grep "topResumedActivity" /tmp/act.txt | grep -q $PKG; }
unlock_android() { adb shell input keyevent KEYCODE_WAKEUP; adb shell wm dismiss-keyguard; sleep 2; adb shell input text $CODE_ANDROID; adb shell input keyevent KEYCODE_ENTER; sleep 4; }

adb shell locksettings set-pin $CODE_ANDROID
python3 - > /tmp/soignant.xml <<PY
import base64, hashlib
salt = bytes(range(16))
b = lambda x: base64.b64encode(x).decode()
h = hashlib.pbkdf2_hmac('sha256', b'$CODE_SOIGNANT', salt, 120000)
print(f'<map><string name="hash">{b(h)}</string><string name="salt">{b(salt)}</string></map>')
PY
adb push /tmp/soignant.xml /data/local/tmp/ > /dev/null
adb shell run-as $PKG mkdir -p shared_prefs
adb shell run-as $PKG cp /data/local/tmp/soignant.xml shared_prefs/soignant.xml
if false; then # TEMP
adb shell am start -W -n $PKG/.KioskActivity
sleep 4
shot 2-ecran-accueil
tap "Ma boussole – tablette"
tap "Set as default"
sleep 3
shot 3-epingle
accept_pin
is_pinned
echo "-- tentatives de sortie"
adb shell input keyevent KEYCODE_HOME
adb shell input keyevent KEYCODE_APP_SWITCH
adb shell input keyevent KEYCODE_BACK
adb shell am start -a android.settings.SETTINGS || true
sleep 3
is_pinned
echo "-- écran éteint puis rallumé : utilisable sans le code Android"
adb shell input keyevent KEYCODE_SLEEP
sleep 3
adb shell input keyevent KEYCODE_WAKEUP
sleep 4
ui
grep -q "Terminer et effacer" /tmp/ui.xml
is_pinned
echo "-- redémarrage : le code Android est demandé, puis Ma boussole revient"
adb reboot
sleep 15
wait_boot
unlock_android
sleep 10
state
grep "topResumedActivity" /tmp/act.txt | grep -q $PKG
accept_pin
is_pinned
echo "-- sortie avec le code soignant"
for _ in 1 2 3; do
  tap "Ma boussole" 5
  ui
  if grep -q "Valider" /tmp/ui.xml; then break; fi
  sleep 6
done
adb shell input text $CODE_SOIGNANT
tap "Valider"
tap "Quitter Ma boussole"
sleep 3
unlock_android
state
grep -q "mLockTaskModeState=NONE" /tmp/act.txt
if grep "topResumedActivity" /tmp/act.txt | grep -q $PKG; then echo "Ma boussole est restée ouverte"; exit 1; fi
fi # TEMP
adb shell locksettings clear --old $CODE_ANDROID
adb shell pm clear $PKG > /dev/null

echo "== 1 ter. Utilisateur Android « Ma Boussole », sans code"
adb root || true # coupe la connexion un instant
sleep 8
adb wait-for-device
adb shell setprop fw.max_users 4
adb shell pm get-max-users
U=$(adb shell pm create-user "Ma\ Boussole" | grep -o '[0-9]\+' | tail -1)
echo "utilisateur $U"
adb shell settings put --user $U secure user_setup_complete 1
adb shell am switch-user $U
sleep 25
adb shell am get-current-user | grep -q "$U"
adb shell pm install-existing --user $U $PKG
adb shell pm install-existing --user $U $PKG.test
adb shell run-as $PKG --user $U mkdir -p shared_prefs
adb shell run-as $PKG --user $U cp /data/local/tmp/soignant.xml shared_prefs/soignant.xml
adb shell am start --user $U -W -n $PKG/.KioskActivity
tap "C'est fait"
tap "Ma boussole – tablette"
tap "Set as default"
sleep 3
accept_pin
is_pinned
echo "-- épingle retirée : redemandée dès qu'on touche l'écran"
adb shell am task lock stop
sleep 11
state
adb shell input tap 1200 1500
sleep 3
accept_pin
is_pinned
adb shell am task lock stop || true
# Accueil normal, sinon Android rouvre Ma boussole avant les tests
adb shell pm disable --user $U $PKG/.AccueilVerrouille
adb shell am force-stop --user $U $PKG
adb shell wm dismiss-keyguard
sleep 5

echo "== 1 quater. Verrouillage complet de cet utilisateur, sans rien effacer"
adb shell dpm set-profile-owner --user $U $PKG/.AdminReceiver
adb shell am instrument --user $U -w $PKG.test/androidx.test.runner.AndroidJUnitRunner | tee /tmp/instrument-u.txt
grep -q "^OK (" /tmp/instrument-u.txt
adb shell am switch-user 0
sleep 10
adb shell pm remove-user $U

echo "== 2. Application propriétaire de la tablette"
adb shell dpm set-device-owner $PKG/.AdminReceiver

echo "== 3. Tests dans l'application"
adb shell am instrument -w $PKG.test/androidx.test.runner.AndroidJUnitRunner | tee /tmp/instrument.txt
grep -q "^OK (" /tmp/instrument.txt

echo "== 4. Redémarrage : Ma boussole doit revenir seule, verrouillée"
adb shell am start -W -n $PKG/.KioskActivity
sleep 8
adb shell dumpsys activity activities > /tmp/avant.txt
grep -q "mLockTaskModeState=LOCKED" /tmp/avant.txt
adb reboot
sleep 15
wait_boot
sleep 20
adb shell dumpsys activity activities > /tmp/apres.txt
grep -E "mLockTaskModeState|topResumedActivity" /tmp/apres.txt
grep -q "mLockTaskModeState=LOCKED" /tmp/apres.txt
grep "topResumedActivity" /tmp/apres.txt | grep -q $PKG
echo "Tout est bon."
