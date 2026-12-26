"""Prépare les sons d'ambiance (bruits blancs et sons de la nature) pour le site.

Sources : enregistrements réels déposés sur freesound.org dans le domaine public (CC0 1.0), sauf les bruits blanc,
rose et brun, calculés ici. Numéros et auteur·es : voir SOURCES. Ils sont repris de la copie « benjamin-paine/freesound-laion-640k »
(huggingface.co), en FLAC mono.

Chaque MP3 contient, à la suite : le début (son qui monte), une boucle d'une minute, et la fin (son qui descend).
data/natureSounds.js répète la boucle, trame par trame, pour faire un seul son de la durée choisie. Il faut donc
garder le format : 48 kHz, stéréo, 112 kbit/s constants, sans réservoir (« reservoir 0 »).

Usage : python scripts/nature-sounds-audio/preparer.py DOSSIER [nom…]   (DOSSIER contient 392643.flac, 500642.flac, etc.)
Demande : ffmpeg, numpy, scipy, soundfile.
"""
import pathlib
import re
import subprocess
import sys
import tempfile

import numpy as np
import soundfile as sf
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import butter, fftconvolve, istft, sosfiltfilt, stft

SR = 48000
FRAME = 1152  # échantillons par trame MP3
FRAME_BYTES = 336  # 112 kbit/s à 48 kHz
BEGIN, LOOP, END = 200, 2500, 500  # en trames de 24 ms ; mêmes valeurs dans data/natureSounds.js
DEST = pathlib.Path(__file__).resolve().parents[2] / "public" / "audios" / "nature-sounds"

# Chants posés un à un dans la forêt et le sous-bois : (numéro freesound, auteur·e, début et fin en secondes, bande en Hz,
# moment dans la minute, position de -1 à gauche à 1 à droite, niveau en dB, éloignement de 0 à 1)
BIRDS = [
    (332851, "Travesia_Sonora", 19.2, 21.5, (1800, 8000), 3, -0.5, -3, 0.5),  # pinson
    (475049, "SiliconeSound", 29.2, 36.4, (480, 800), 9, 0.65, -1, 0.75),  # coucou
    (389404, "BeeProductive", 20.4, 23.9, (3400, 6000), 19.5, 0.2, -5, 0.5),  # mésange charbonnière
    (554804, "Tom Corax", 36.8, 38.95, (1500, 2400), 27, -0.65, -1, 0.6),  # pic vert
    (418425, "naturenotesuk", 17.3, 18.9, (2800, 9000), 33.5, 0.35, -5, 0.5),  # rouge-gorge
    (428146, "naturenotesuk", 2.45, 3.4, (500, 2800), 39, 0.7, -2, 0.7),  # pic épeiche, qui tambourine
    (351666, "FrancoisTJP", 13.3, 15.7, (2300, 6500), 44.5, -0.3, -6, 0.6),  # un autre pinson
    (607224, "D4XX", 0, 3.05, (280, 650), 50, -0.75, -2, 0.7),  # pigeon ramier
    (517477, "Artemis_R_Swann", 24.1, 26.6, (1700, 7000), 55.5, 0.45, -4, 0.6),  # grive musicienne
]
LEAVES = (575380, "Cinetony", 1, 200)

# parts : (numéro freesound, auteur·e, niveau, passe-haut en Hz, puis au besoin début et fin en secondes)
# fade : fondu de la boucle en secondes ; level : LUFS
# stereo : « sides » (par défaut, voir breeze), « passages » (second passage décalé) ou « same » (deux oreilles identiques)
# birds : chants de BIRDS ajoutés, et leur niveau en dB par rapport au fond
# Pluie, vent et bords de mer avec mouettes : enregistrements entiers, sans montage ni fausse stéréo, jugés plus naturels
SOUNDS = {
    "waves": dict(parts=[(392643, "corkob", 1, 40)], fade=3, level=-21),
    "ocean": dict(parts=[(500642, "zachrau", 1, 40)], fade=4, level=-20, stereo="passages"),
    "beach": dict(parts=[(410323, "suukadi", 1, 50)], fade=3, level=-22, stereo="same"),
    "coast": dict(parts=[(570928, "bruno.auzet", 1, 60)], fade=3, level=-23, stereo="same"),
    "ripples": dict(parts=[(518637, "jackmichaelking", 1, 50)], fade=3, level=-22, stereo="same"),
    "stream": dict(parts=[(275627, "hanneswannerberger", 1, 80)], fade=3, level=-20, stereo="passages"),
    "brook": dict(parts=[(437319, "Celtenator", 1, 200)], fade=3, level=-22, stereo="passages"),
    "trickle": dict(parts=[(381202, "kaydinhamby", 1, 250)], fade=3, level=-22),
    "drops": dict(parts=[(572267, "TRP", 1, 120)], fade=4, level=-26, stereo="same"),
    "forest-rain": dict(parts=[(452230, "kyles", 1, 200, 8)], fade=3, level=-27, stereo="same"),
    "drizzle": dict(parts=[(587360, "jordir", 1, 120, 82)], fade=4, level=-27, stereo="same"),
    "grass": dict(parts=[(197232, "felix.blume", 1, 120)], fade=5, level=-24, stereo="same"),
    "savanna": dict(parts=[(171445, "felix.blume", 1, 120)], fade=5, level=-24, stereo="same"),
    "evening": dict(parts=[(245824, "1ratatosk1", 1, 100)], fade=2, level=-25, stereo="same"),
    "forest": dict(parts=[LEAVES, (548234, "bruno.auzet", 0.2, 4000, 45, 118)], fade=5, level=-23, birds=4),
    "woods": dict(parts=[(523389, "arpeggio1980", 1, 200)], fade=5, level=-23, birds=4),
    "dusk": dict(parts=[(383394, "emanuele.caro", 1, 250)], fade=3, level=-20, stereo="passages"),
    "dawn": dict(parts=[(474836, "Kirschsaft", 1, 250), (575380, "Cinetony", 0.18, 200)], fade=3, level=-22),
    "white": dict(level=-20, stereo="same"),
    "pink": dict(parts=[("pink", "", 1)], fade=3, level=-20, stereo="same"),
    "brown": dict(parts=[("brown", "", 1)], fade=3, level=-21, stereo="same"),
}
# Bruits calculés : pente du spectre, et fréquence la plus basse en Hz
NOISES = {"pink": (0.5, 40), "brown": (1, 60)}
# Enregistrement prolongé par un autre passage de lui-même : début et fin de chaque morceau, en secondes
JOINED = {437319: [(0.5, 30.5), (11, 31), (1, 22)], 381202: [(1, 59.5), (20, 35)]}
# Moments forts adoucis (rafales, grosses vagues) : 0 = inchangé, 1 = niveau constant
SOFTENED = {523389: 0.55, 392643: 0.4}
# Gouttes et clapotis isolés trop forts, ramenés près du niveau moyen
LIMITED = {275627, 437319, 381202}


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


def noise(power, low):
    n = 70 * SR
    spectrum = np.fft.rfft(np.random.default_rng(7).standard_normal(n))
    f = np.fft.rfftfreq(n, 1 / SR)
    f[0] = 1
    x = np.fft.irfft(spectrum * np.maximum(f, low) ** -power * (f > low / 2), n)
    return x / np.sqrt(np.mean(x**2))


def join(x, cuts):
    k = 3 * SR
    t = np.linspace(0, np.pi / 2, k)
    y = None
    for start, stop in cuts:
        z = x[int(start * SR) : int(stop * SR)]
        y = z if y is None else np.concatenate([y[:-k], y[-k:] * np.cos(t) + z[:k] * np.sin(t), z[k:]])
    return y


def soften(x, power):
    """Baisse les moments forts sans toucher aux moments calmes."""
    e = np.sqrt(uniform_filter1d(uniform_filter1d(x**2, SR), SR // 2))
    return x * np.maximum(e / np.percentile(e, 40), 1) ** -power


def limit(x):
    top = np.sqrt(np.mean(x**2)) * 10 ** (11 / 20)
    e = maximum_filter1d(np.abs(x), SR // 100)
    return x * uniform_filter1d(np.minimum(1, top / (e + 1e-9)), SR // 200)


def recording(folder, number):
    x, sr = sf.read(folder / f"{number}.flac", always_2d=True)
    assert sr == SR
    return x.mean(1)


def source(folder, number, highpass=None, start=0, stop=None):
    if number in NOISES:
        return noise(*NOISES[number])
    x = sosfiltfilt(butter(2, highpass, "highpass", fs=SR, output="sos"), recording(folder, number))[start * SR : stop and stop * SR]
    x /= np.sqrt(np.mean(x**2))
    if number in JOINED:
        x = join(x, JOINED[number])
    if number in SOFTENED:
        x = soften(x, SOFTENED[number])
    return limit(x) if number in LIMITED else x


def breeze(mono):
    """Stéréo sans second passage décalé, qui remplirait les moments calmes : un vent léger doit rester variable."""
    n = int(0.03 * SR)
    echo = np.random.default_rng(1).standard_normal(n) * np.exp(-np.linspace(0, 5, n))
    echo /= np.sqrt(np.sum(echo**2))
    side = 0.5 * np.fft.irfft(np.fft.rfft(mono) * np.fft.rfft(echo, len(mono)), len(mono))
    return np.stack([mono + side, mono - side], axis=1)


def passages(mono):
    # Un second passage, décalé de 23 s, donne de l'espace au casque.
    # Pas d'une demi-minute : la boucle semblerait alors deux fois plus courte.
    other = np.roll(mono, 23 * SR)
    return np.stack([mono + 0.5 * other, 0.5 * mono + other], axis=1)


def same(mono):
    # Tout le débit du MP3 sert à un seul son, sans trous dans les aigus
    return np.stack([mono, mono], axis=1)


STEREO = {"sides": breeze, "passages": passages, "same": same}


def heard(x):
    """Niveau perçu (pondération A), en dB ; pour un chant, sans compter les silences."""
    f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-9
    a = 12194**2 * f**4 / ((f**2 + 20.6**2) * np.sqrt((f**2 + 107.7**2) * (f**2 + 737.9**2)) * (f**2 + 12194**2)) * 1.2589
    y = np.fft.irfft(np.fft.rfft(x) * a, len(x))
    if len(x) < 20 * SR:
        e = uniform_filter1d(y**2, SR // 10)
        y = y[e > e.max() / 10]
    return 10 * np.log10(np.mean(y**2))


def call(folder, number, start, stop, band, far, seed):
    """Un chant seul, sans le bruit de fond de son enregistrement, avec l'écho diffus d'un oiseau éloigné."""
    x = sosfiltfilt(butter(4, band, "bandpass", fs=SR, output="sos"), recording(folder, number))
    a, b = int(start * SR), min(len(x), int(stop * SR))
    lo, hi = max(0, a - 2 * SR), min(len(x), b + 2 * SR)
    z = stft(x[lo:hi], SR, nperseg=2048, noverlap=1536)[2]
    size = np.abs(z)
    keep = np.clip((size / (np.percentile(size, 40, axis=1, keepdims=True) + 1e-9) - 2.5) / 3, 0, 1)
    keep = uniform_filter1d(uniform_filter1d(keep, 3, axis=1), 3, axis=0)
    x = istft(z * keep, SR, nperseg=2048, noverlap=1536)[1][a - lo : b - lo]
    k = int(0.06 * SR)
    x[:k] *= np.linspace(0, 1, k)
    x[-k:] *= np.linspace(1, 0, k)
    random, n, ears = np.random.default_rng(seed), int(1.4 * SR), []
    for _ in range(2):
        echo = sosfiltfilt(butter(1, 3500, fs=SR, output="sos"), random.standard_normal(n) * np.exp(-np.linspace(0, 7, n)))
        echo[: int(0.012 * SR)] = 0
        echo *= far * 0.8 / np.sqrt(np.sum(echo**2))
        echo[0] = 1 - 0.45 * far
        ears.append(fftconvolve(x, echo))
    return np.stack(ears, 1)


def add_calls(y, mono, folder, level):
    reference = heard(mono) + level
    for i, (number, _, start, stop, band, at, side, gain, far) in enumerate(BIRDS):
        c = call(folder, number, start, stop, band, far, i)
        c *= 10 ** ((reference + gain - heard(c.mean(1))) / 20)
        c *= np.array([np.cos((side + 1) * np.pi / 4), np.sin((side + 1) * np.pi / 4)]) * 2**0.5
        y[(int(at * SR) + np.arange(len(c))) % len(y)] += c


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
    sound = SOUNDS[name]
    if "parts" in sound:
        mono = sum(level * looped(source(folder, number, *cut), sound["fade"]) for number, _, level, *cut in sound["parts"])
    else:
        mono = np.random.default_rng(2026).standard_normal(LOOP * FRAME)
    y = STEREO[sound.get("stereo", "sides")](mono)
    if "birds" in sound:
        add_calls(y, mono, folder, sound["birds"])
    y *= 10 ** ((sound["level"] - loudness(y)) / 20)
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
    for name in sys.argv[2:] or SOUNDS:
        build(name, pathlib.Path(sys.argv[1]))
