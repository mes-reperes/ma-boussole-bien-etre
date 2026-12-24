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

adb install -r -t app/build/outputs/apk/debug/app-debug.apk
adb install -r -t app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk
adb shell dumpsys package com.google.android.webview | grep -m1 versionName || true

echo "== 1. Première ouverture, avant le verrouillage"
adb shell am start -W -n $PKG/.KioskActivity
sleep 15
shot 1-installation
adb shell am force-stop $PKG
# Puis l'accueil, avec un code déjà choisi (la tablette n'est pas encore verrouillée)
echo '<map><string name="hash">x</string><string name="salt">x</string></map>' > /tmp/soignant.xml
adb push /tmp/soignant.xml /data/local/tmp/ > /dev/null
adb shell run-as $PKG mkdir -p shared_prefs
adb shell run-as $PKG cp /data/local/tmp/soignant.xml shared_prefs/soignant.xml
adb shell am start -W -n $PKG/.KioskActivity
sleep 12
shot 2-accueil
# 5 touches sur le titre : demande du code soignant
adb shell uiautomator dump /sdcard/ui.xml > /dev/null
adb shell cat /sdcard/ui.xml > /tmp/ui.xml
XY=$(python3 - <<'PY'
import re
t = open('/tmp/ui.xml', encoding='utf-8').read()
x1, y1, x2, y2 = map(int, re.search(r'text="Ma boussole"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', t).groups())
print((x1 + x2) // 2, (y1 + y2) // 2)
PY
)
adb shell "for i in 1 2 3 4 5; do input tap $XY; done"
sleep 3
shot 3-code
adb shell am force-stop $PKG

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
