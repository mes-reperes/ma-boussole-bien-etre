"""Prépare les sons du scan corporel pour le site, puis écrit leurs durées dans data/bodyScanDurations.json.

- silences de bord coupés ; pauses entre les phrases allongées, pour retrouver le rythme lent des sons de
  référence (le modèle garde le timbre et l'articulation, mais raccourcit les pauses) ;
- volume égalisé, MP3 mono.

Usage : python finaliser.py <dossier des .wav>   (ffmpeg et soundfile requis)
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
import soundfile as sf

ROOT = pathlib.Path(__file__).resolve().parent.parent.parent
SRC = pathlib.Path(sys.argv[1])
DEST = ROOT / "public" / "audios" / "body-scan"
RYTHME = 13  # caractères par seconde, pauses comprises
AJOUT_MAX = 1.0  # secondes ajoutées au plus à une pause
EDGE = 0.15


def speech(y, rate):
    """Passages parlés (début, fin), séparés par au moins 0,22 s de silence"""
    step = rate // 100
    level = np.sqrt([np.mean(y[i:i + 2 * step] ** 2) for i in range(0, len(y), step)])
    loud = np.flatnonzero(level > level.max() * 10 ** (-35 / 20))
    cuts = np.flatnonzero(np.diff(loud) > 22)
    starts, ends = np.r_[loud[0], loud[cuts + 1]], np.r_[loud[cuts], loud[-1]]
    return [(a * step, min(len(y), (b + 2) * step)) for a, b in zip(starts, ends)]


durations = {}
for wav in sorted(SRC.glob("*/*/p*.wav")):
    lang, voice, name = wav.parts[-3], wav.parts[-2], wav.stem
    text = json.loads((ROOT / "i18n" / "locales" / lang / "body-scan.json").read_text(encoding="utf-8"))["bodyScan"]["passages"][name]["text"]
    y, rate = sf.read(wav)
    parts = speech(y, rate)
    first, last = max(0, parts[0][0] - int(EDGE * rate)), min(len(y), parts[-1][1] + int(EDGE * rate))
    missing = len(text) / RYTHME - (last - first) / rate
    extra = int(max(0, min(AJOUT_MAX, missing / max(1, len(parts) - 1))) * rate)
    pieces, at = [], first
    for (_, end), (start, _) in zip(parts, parts[1:]):
        middle = (end + start) // 2
        pieces += [y[at:middle], np.zeros(extra)]
        at = middle
    pieces.append(y[at:last])
    mp3 = DEST / lang / voice / f"{name}.mp3"
    mp3.parent.mkdir(parents=True, exist_ok=True)
    clean = wav.with_suffix(".propre.wav")
    sf.write(clean, np.concatenate(pieces), rate)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(clean), "-af", "loudnorm=I=-19:TP=-2",
                    "-map_metadata", "-1", "-ac", "1", "-ar", "24000", "-b:a", "48k", str(mp3)], check=True)
    clean.unlink()
    seconds = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(mp3)],
                             capture_output=True, text=True, check=True).stdout
    durations.setdefault(lang, {}).setdefault(voice, {})[name] = round(float(seconds), 1)
    print(lang, voice, name, f"{(last - first) / rate:.1f} s -> {float(seconds):.1f} s, {len(parts) - 1} pauses")
(ROOT / "data" / "bodyScanDurations.json").write_text(json.dumps(durations, indent=2) + "\n", encoding="utf-8")
