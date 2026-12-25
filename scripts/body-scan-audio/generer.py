"""Crée les sons du scan corporel à partir des textes de i18n/locales/<langue>/body-scan.json.

Voix de synthèse : Qwen3-TTS (licence Apache 2.0). Les sons de voix/<langue>/ ont été créés par description avec
Qwen3-TTS-12Hz-1.7B-VoiceDesign (aucune personne réelle n'est imitée) ; ils servent de modèle au modèle
« Base », pour garder le même timbre d'un passage à l'autre.

Usage :  pip install qwen-tts ; python generer.py <dossier de sortie> fr [voix/passage ...]
         puis python finaliser.py <dossier de sortie>
Variables : MODELE (dossier ou nom du modèle), GRAINE (autre essai d'un passage).
"""
import json
import os
import pathlib
import sys
import time

import soundfile as sf
import torch
from qwen_tts import Qwen3TTSModel

HERE = pathlib.Path(__file__).resolve().parent
LOCALES = HERE.parent.parent / "i18n" / "locales"
LANGS = {"fr": "French", "en": "English"}

out, lang, only = pathlib.Path(sys.argv[1]), sys.argv[2], sys.argv[3:]


def texts(code):
    data = json.loads((LOCALES / code / "body-scan.json").read_text(encoding="utf-8"))
    return {k: p["text"] for k, p in data["bodyScan"]["passages"].items()}


P = texts(lang)
# Voix de référence de cette langue, et texte qu'elles lisent
VOIX = HERE / "voix" / lang
REF = (VOIX / "texte.txt").read_text(encoding="utf-8").strip()

model = Qwen3TTSModel.from_pretrained(os.environ.get("MODELE", "Qwen/Qwen3-TTS-12Hz-1.7B-Base"), device_map="cpu", dtype=torch.bfloat16)
for voice in sorted(f.stem for f in VOIX.glob("*.flac")):
    todo = [k for k in P if (f"{voice}/{k}" in only if only else not (out / lang / voice / f"{k}.wav").exists())]
    if not todo:
        continue
    (out / lang / voice).mkdir(parents=True, exist_ok=True)
    audio, rate = sf.read(VOIX / f"{voice}.flac")
    prompt = model.create_voice_clone_prompt(ref_audio=(audio, rate), ref_text=REF)
    for i in range(0, len(todo), 4):
        batch = todo[i:i + 4]
        start = time.time()
        torch.manual_seed(int(os.environ.get("GRAINE", "11")))
        wavs, r = model.generate_voice_clone(text=[P[k] for k in batch], language=[LANGS[lang]] * len(batch), voice_clone_prompt=prompt, max_new_tokens=480)
        for k, w in zip(batch, wavs):
            sf.write(out / lang / voice / f"{k}.wav", w, r)
        print(lang, voice, batch, [round(len(w) / r, 1) for w in wavs], f"{time.time() - start:.0f} s", flush=True)
