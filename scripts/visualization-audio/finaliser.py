"""Prépare les passages des visualisations pour le site (public/audios/peaceful-visualization/), voir scripts/voix.py.

Usage : python finaliser.py <dossier des .wav> fr|en   (ffmpeg, numpy et soundfile requis)
"""
import json
import pathlib
import sys

import soundfile as sf

ROOT = pathlib.Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
from voix import slow_down, write_mp3  # noqa: E402

# Les sons déjà écoutés restent en mémoire sur les téléphones : pour refaire un passage, augmenter son numéro dans
# data/visualizationVersions.json et supprimer l'ancien fichier, sinon l'ancien son serait encore joué.
VERSIONS = json.loads((ROOT / "data" / "visualizationVersions.json").read_text(encoding="utf-8"))

src, lang = pathlib.Path(sys.argv[1]), sys.argv[2]
texts = json.loads((ROOT / "i18n" / "locales" / lang / "peaceful-visualization.json").read_text(encoding="utf-8"))["peacefulVisualization"]["scenes"]
for place, scene in texts.items():
    total = 0
    for i, text in enumerate(scene["guidance"], 1):
        wav = src / lang / place / f"{i:02d}.wav"
        if not wav.exists():
            print("absent :", wav)
            continue
        y, rate = sf.read(wav)
        y = slow_down(y, rate, text)
        total += len(y) / rate
        version = VERSIONS.get(f"{lang}/{place}/p{i:02d}")
        name = f"p{i:02d}-{version}.mp3" if version else f"p{i:02d}.mp3"
        write_mp3(y, rate, ROOT / "public" / "audios" / "peaceful-visualization" / lang / place / name)
    print(lang, place, f"{total:.0f} s de voix")
