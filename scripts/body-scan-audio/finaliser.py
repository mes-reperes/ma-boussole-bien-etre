"""Prépare les sons du scan corporel pour le site (voir scripts/voix.py), puis écrit leurs durées dans
data/bodyScanDurations.json.

Usage : python finaliser.py <dossier des .wav>   (ffmpeg, numpy et soundfile requis)
"""
import json
import pathlib
import subprocess
import sys

import soundfile as sf

ROOT = pathlib.Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
from voix import slow_down, write_mp3  # noqa: E402

SRC = pathlib.Path(sys.argv[1])
# Les sons déjà écoutés restent en mémoire sur les téléphones : pour un nouvel enregistrement, changer ce suffixe
# (ici et dans soundPath, data/bodyScan.js), sinon l'ancien son serait encore joué.
SUFFIXE = "-2"

durations = {}
for wav in sorted(SRC.glob("*/*/p??.wav")):
    lang, voice, name = wav.parts[-3], wav.parts[-2], wav.stem
    text = json.loads((ROOT / "i18n" / "locales" / lang / "body-scan.json").read_text(encoding="utf-8"))["bodyScan"]["passages"][name]["text"]
    y, rate = sf.read(wav)
    mp3 = ROOT / "public" / "audios" / "body-scan" / lang / voice / f"{name}{SUFFIXE}.mp3"
    write_mp3(slow_down(y, rate, text, short_max=0.35, hiss=-64), rate, mp3)
    seconds = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(mp3)],
                             capture_output=True, text=True, check=True).stdout
    durations.setdefault(lang, {}).setdefault(voice, {})[name] = round(float(seconds), 1)
    print(lang, voice, name, f"{len(y) / rate:.1f} s -> {float(seconds):.1f} s")
(ROOT / "data" / "bodyScanDurations.json").write_text(json.dumps(durations, indent=2) + "\n", encoding="utf-8")
