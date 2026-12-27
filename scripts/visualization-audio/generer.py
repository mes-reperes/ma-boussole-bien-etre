"""Enregistre les passages des visualisations avec Élise en français, Simon en anglais (Qwen3-TTS, Apache 2.0).

Les textes viennent de i18n/locales/<langue>/peaceful-visualization.json ; un texte commun à plusieurs lieux n'est
calculé qu'une fois. Les passages déjà présents dans le dossier ne sont pas refaits : supprimer un .wav pour le refaire.

Usage : python generer.py <dossier> fr|en [lieu…]   (qwen-tts, torch et soundfile requis ; modèle dans MODELE)
"""
import json
import os
import pathlib
import shutil
import sys
import time

import numpy as np
import soundfile as sf
import torch
from qwen_tts import Qwen3TTSModel

ROOT = pathlib.Path(__file__).resolve().parent.parent.parent
OUT, LANG, PLACES = pathlib.Path(sys.argv[1]), sys.argv[2], sys.argv[3:]
VOICE = ROOT / "scripts" / "body-scan-audio" / "voix" / LANG
SPEAKER = {"fr": "elise", "en": "simon"}[LANG]
LOT = 7  # passages calculés ensemble
CONTEXTE = 50  # trames de la référence gardées au décodage
scenes = json.loads((ROOT / "i18n" / "locales" / LANG / "peaceful-visualization.json").read_text(encoding="utf-8"))["peacefulVisualization"]["scenes"]

files, known = {}, {}
for place, scene in scenes.items():
    for i, text in enumerate(scene["guidance"], 1):
        wav = OUT / LANG / place / f"{i:02d}.wav"
        files.setdefault(text, []).append(wav)
        if wav.exists():
            known[text] = wav
todo = [t for t, wavs in files.items() if t not in known and (not PLACES or any(w.parent.name in PLACES for w in wavs))]

todo.sort(key=len)  # des longueurs proches dans un lot : moins de calcul perdu


def save(text, source):
    for wav in files[text]:
        if wav != source and not wav.exists():
            wav.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy(source, wav)


for text, wav in known.items():
    save(text, wav)

if todo:
    # Sans instructions bfloat16, le processeur les imite très lentement
    fast = "avx512_bf16" in pathlib.Path("/proc/cpuinfo").read_text()
    model = Qwen3TTSModel.from_pretrained(os.environ.get("MODELE", "Qwen/Qwen3-TTS-12Hz-1.7B-Base"), device_map="cpu",
                                          dtype=torch.bfloat16 if fast else torch.float32)
    tokenizer = model.model.speech_tokenizer
    decode = tokenizer.decode

    def one_by_one(items, **options):
        """Décode passage par passage (tout le lot d'un coup dépasse 16 Go de mémoire), avec seulement la fin de la
        référence, qui suffit comme contexte ; le reste est remplacé par du silence, que le modèle retire ensuite."""
        skip = prompt[0].ref_code.shape[0] - CONTEXTE
        wavs = []
        for item in items:
            codes = item["audio_codes"]
            decoded, rate = decode([{"audio_codes": codes[skip:]}], **options)
            missing = skip * len(decoded[0]) // (len(codes) - skip)
            wavs.append(np.concatenate([np.zeros(missing, decoded[0].dtype), decoded[0]]))
        return wavs, rate

    tokenizer.decode = one_by_one
    audio, rate = sf.read(VOICE / f"{SPEAKER}.flac")
    prompt = model.create_voice_clone_prompt(ref_audio=(audio, rate), ref_text=(VOICE / "texte.txt").read_text(encoding="utf-8").strip())
    language = {"fr": "French", "en": "English"}[LANG]
    for at in range(0, len(todo), LOT):
        texts, begin = todo[at:at + LOT], time.time()
        torch.manual_seed(11)
        wavs, rate = model.generate_voice_clone(text=texts, language=[language] * len(texts), voice_clone_prompt=prompt, max_new_tokens=300)
        for text, y in zip(texts, wavs):
            first = files[text][0]
            first.parent.mkdir(parents=True, exist_ok=True)
            sf.write(first, y, rate)
            save(text, first)
        print("ok", LANG, at + len(texts), "/", len(todo), f"{time.time() - begin:.0f} s", flush=True)
print("FINI", LANG, flush=True)
