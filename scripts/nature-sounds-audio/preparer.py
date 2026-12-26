"""Prépare les sons d'ambiance (bruits blancs et sons de la nature) pour le site.

Sources : enregistrements réels déposés sur freesound.org dans le domaine public (CC0 1.0), sauf le bruit blanc,
calculé ici. Numéros et auteur·es : voir SOURCES. Ils sont repris de la copie « benjamin-paine/freesound-laion-640k »
(huggingface.co), en FLAC mono.

Chaque MP3 contient, à la suite : le début (son qui monte), une boucle d'une minute, et la fin (son qui descend).
data/natureSounds.js répète la boucle, trame par trame, pour faire un seul son de la durée choisie. Il faut donc
garder le format : 48 kHz, stéréo, 112 kbit/s constants, sans réservoir (« reservoir 0 »).

Usage : python scripts/nature-sounds-audio/preparer.py DOSSIER   (DOSSIER contient 558755.flac, 567105.flac, etc.)
Demande : ffmpeg, numpy, scipy, soundfile.
"""
import pathlib
import re
import subprocess
import sys
import tempfile

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfiltfilt

SR = 48000
FRAME = 1152  # échantillons par trame MP3
FRAME_BYTES = 336  # 112 kbit/s à 48 kHz
BEGIN, LOOP, END = 200, 2500, 500  # en trames de 24 ms ; mêmes valeurs dans data/natureSounds.js
LEVEL = -20  # LUFS, le même pour tous les sons, sauf ceux de BREEZE
BREEZE = {"forest": -23}  # vent léger et variable : un peu moins fort, et sans copie décalée (voir breeze)
DEST = pathlib.Path(__file__).resolve().parents[2] / "public" / "audios" / "nature-sounds"

# nom : [(numéro freesound, auteur·e, niveau, passe-haut en Hz, puis au besoin début et fin en secondes)], et fondu de la boucle en secondes
SOURCES = {
    "waves": ([(558755, "itinerantmonk108", 1, 50)], 1.5),
    "river": ([(337620, "borralbi", 1, 80)], 3),
    "rain": ([(614203, "nyoz", 1, 80)], 1),
    "wind": ([(567105, "TRP", 1, 50)], 4),
    # Oiseaux d'une forêt, et vent léger dans les feuilles
    "forest": ([(275690, "lorenzgillner", 1, 150), (579250, "Danjocross", 0.35, 150)], 3),
    "birds": ([(521558, "echobones", 1, 250)], 1.5),
    "white": (None, 0),
}


def looped(x, fade):
    """Boucle d'une minute : la suite de l'enregistrement est fondue dans son début, là où le son est le plus calme."""
    n, f = LOOP * FRAME, int(fade * SR)
    spare = len(x) - n - f
    assert spare >= 0, "enregistrement trop court"
    energy = np.concatenate([[0], np.cumsum(x**2)])
    starts = range(0, spare + 1, SR // 10)
    cost = lambda s: energy[s + f] - energy[s] + energy[s + n + f] - energy[s + n]
    s = min(starts, key=cost)
    y = x[s : s + n].copy()
    t = np.linspace(0, np.pi / 2, f)
    y[:f] = y[:f] * np.sin(t) + x[s + n : s + n + f] * np.cos(t)
    return y


def source(folder, number, highpass, start=0, stop=None):
    x, sr = sf.read(folder / f"{number}.flac", always_2d=True)
    assert sr == SR
    x = sosfiltfilt(butter(2, highpass, "highpass", fs=SR, output="sos"), x.mean(1))[start * SR : stop and stop * SR]
    return x / np.sqrt(np.mean(x**2))


def breeze(mono):
    """Stéréo sans second passage décalé, qui remplirait les moments calmes : un vent léger doit rester variable."""
    n = int(0.03 * SR)
    echo = np.random.default_rng(1).standard_normal(n) * np.exp(-np.linspace(0, 5, n))
    echo /= np.sqrt(np.sum(echo**2))
    side = 0.5 * np.fft.irfft(np.fft.rfft(mono) * np.fft.rfft(echo, len(mono)), len(mono))
    return np.stack([mono + side, mono - side], axis=1)


def loudness(y):
    with tempfile.NamedTemporaryFile(suffix=".wav") as f:
        sf.write(f.name, y, SR, subtype="FLOAT")
        log = subprocess.run(["ffmpeg", "-hide_banner", "-i", f.name, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", log)[-1])


def frames(path):
    b = path.read_bytes()
    at = b.index(b"\xff\xfb")
    out = [b[i : i + FRAME_BYTES] for i in range(at, len(b), FRAME_BYTES)]
    assert all(f[:2] == b"\xff\xfb" and len(f) == FRAME_BYTES for f in out), "trames de taille inattendue"
    return out


def build(name, folder):
    parts, fade = SOURCES[name]
    if parts is None:
        # Le même dans les deux oreilles : tout le débit du MP3 sert à un seul son, sans trous dans les aigus
        noise = np.random.default_rng(2026).standard_normal(LOOP * FRAME)
        y = np.stack([noise, noise], axis=1)
    else:
        mono = sum(level * looped(source(folder, number, *cut), fade) for number, _, level, *cut in parts)
        # Sources mono : un second passage, décalé de 23 s, donne de l'espace au casque.
        # Pas d'une demi-minute : la boucle semblerait alors deux fois plus courte.
        other = np.roll(mono, 23 * SR)
        y = breeze(mono) if name in BREEZE else np.stack([mono + 0.5 * other, 0.5 * mono + other], axis=1)
    y *= 10 ** ((BREEZE.get(name, LEVEL) - loudness(y)) / 20)
    # Pointes adoucies au-dessus de 0,6, jamais plus de 0,9
    over = np.abs(y) > 0.6
    y[over] = np.sign(y[over]) * (0.6 + 0.3 * np.tanh((np.abs(y[over]) - 0.6) / 0.3))

    # Son continu : début, boucle, puis boucle qui s'arrête ; la fin tombe 1 800 trames après le début d'une boucle
    begin, end, tail = BEGIN * FRAME, END * FRAME, (LOOP - BEGIN - END) * FRAME
    up = np.ones(begin); up[: 4 * SR] = np.sin(np.linspace(0, np.pi / 2, 4 * SR)) ** 2
    down = np.zeros(end); down[: 11 * SR] = np.cos(np.linspace(0, np.pi / 2, 11 * SR)) ** 2
    whole = np.concatenate([y[-begin:] * up[:, None], y, y[:tail], y[tail : tail + end] * down[:, None], np.zeros((4 * FRAME, 2))])
    with tempfile.TemporaryDirectory() as tmp:
        wav, mp3 = pathlib.Path(tmp) / "a.wav", pathlib.Path(tmp) / "a.mp3"
        sf.write(wav, whole, SR, subtype="PCM_24")
        subprocess.run(["ffmpeg", "-v", "error", "-i", wav, "-c:a", "libmp3lame", "-b:a", "112k", "-reservoir", "0", "-write_xing", "0", "-id3v2_version", "0", mp3], check=True)
        f = frames(mp3)
    at = BEGIN + LOOP + LOOP - BEGIN - END
    DEST.mkdir(parents=True, exist_ok=True)
    (DEST / f"{name}.mp3").write_bytes(b"".join(f[: BEGIN + LOOP] + f[at : at + END]))
    print(name, f"{(DEST / f'{name}.mp3').stat().st_size / 1e6:.2f} Mo, crête {np.abs(y).max():.2f}")


if __name__ == "__main__":
    for name in SOURCES:
        build(name, pathlib.Path(sys.argv[1]))
