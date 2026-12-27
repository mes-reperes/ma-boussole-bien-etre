"""Ralentit une voix de synthèse sans abîmer ses respirations (scan corporel et visualisations).

- pauses entre les phrases allongées, pour un rythme lent. Le silence est ajouté là où le son est vraiment nul,
  avant la respiration, qui reste ainsi collée au mot suivant : la couper ou l'en éloigner s'entend tout de suite ;
- pauses courtes, entre des mots rapprochés, laissées telles quelles ;
- respirations adoucies ; volume égalisé.
"""
import subprocess

import numpy as np

RYTHME = 13  # caractères par seconde, pauses comprises
PAUSE_LONGUE = 0.42  # secondes ; seules ces pauses sont allongées
AJOUT_MAX = 0.9  # secondes ajoutées au plus à une pause
TRAME = 0.01  # secondes
SILENCE = -72  # dB
VOLUME = 0.11


def db(x):
    return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-6)


def levels(y, n):
    return np.array([db(y[k:k + n]) for k in range(0, len(y) - n + 1, n)])


def runs(mask, least):
    """Suites de valeurs vraies d'au moins `least` : [(début, fin)]"""
    edges = np.flatnonzero(np.diff(np.r_[0, mask.astype(int), 0]))
    return [(a, b) for a, b in zip(edges[::2], edges[1::2]) if b - a >= least]


def speech(level):
    """Groupes de parole, en trames ; un bruit court ou faible est une respiration"""
    top = level.max()
    loud = np.flatnonzero(level > top - 35)
    cuts = np.flatnonzero(np.diff(loud) > 15)
    groups = zip(np.r_[loud[0], loud[cuts + 1]], np.r_[loud[cuts], loud[-1]] + 1)
    return [(a, b) for a, b in groups if b - a >= 12 and level[a:b].max() > top - 22]


def breaths(y, rate):
    """Respirations fortes : [(début, fin, niveau par rapport à la voix)], en échantillons et dB.
    Son non voisé, faible, d'au moins 0,14 s et précédé d'un silence (sinon c'est une consonne)."""
    n, window = int(TRAME * rate), int(0.03 * rate)
    low, high = rate // 400, rate // 75
    level, voiced = [], []
    for k in range(0, len(y) - window, n):
        s = y[k:k + window]
        level.append(db(s))
        s = s - s.mean()
        corr = np.fft.irfft(np.abs(np.fft.rfft(s, 2 * window)) ** 2)[:window]
        voiced.append((corr[low:high] / (1 - np.arange(low, high) / window)).max() / (corr[0] + 1e-9))
    level, voiced = np.array(level), np.array(voiced)
    voice = np.percentile(level, 95)
    found = []
    for a, b in runs((voiced < 0.6) & (level < voice - 16) & (level > -68), 14):
        strength = level[a:b].max() - voice
        start, end = a * n + window // 2, b * n + window // 2
        before = y[max(0, start - int(0.05 * rate)):max(1, start - n)]
        if -34 < strength < -20 and db(before) < voice - 32:
            found.append((start, end, strength))
    return found


def soften(y, start, end, gain_db, fade):
    if end - start <= 2 * fade:
        return
    gain = np.full(end - start, 10 ** (gain_db / 20))
    gain[:fade] = np.linspace(1, gain[0], fade)
    gain[-fade:] = np.linspace(gain[-1], 1, fade)
    y[start:end] *= gain


def slow_down(y, rate, text, short_max=0, hiss=SILENCE):
    """`short_max` : secondes ajoutées au plus aux pauses moyennes (0,25 à 0,42 s), si les longues ne suffisent pas.
    `hiss` : niveau (dB) encore accepté comme silence dans les longues pauses, pour une voix au léger souffle de fond"""
    n = int(TRAME * rate)
    level = levels(y, n)
    groups = speech(level)
    # Bords : jusqu'au premier vrai silence, pour garder entières l'inspiration et la dernière syllabe
    before = [b for a, b in runs(level[:groups[0][0]] < SILENCE, 3)]
    after = [a for a, b in runs(level[groups[-1][1]:] < SILENCE, 3)]
    first = max(0, (before[-1] if before else 0) - 2)
    last = min(len(level), groups[-1][1] + (after[0] if after else len(level)) + 2)

    long_spots, short_spots = [], []
    for (_, end), (start, _) in zip(groups, groups[1:]):
        pause = (start - end) * TRAME
        quiet = runs(level[end:start] < SILENCE, 4)
        if pause >= PAUSE_LONGUE:
            quiet = quiet or runs(level[end:start] < hiss, 4)
            if quiet:
                long_spots.append((end + sum(quiet[0]) // 2) * n)
        elif quiet and pause >= 0.25:
            short_spots.append((end + sum(quiet[0]) // 2) * n)
    missing = len(text) / RYTHME - (last - first) * TRAME
    extra = max(0, min(AJOUT_MAX, missing / max(1, len(long_spots))))
    missing -= extra * len(long_spots)
    extra_short = max(0, min(short_max, missing / max(1, len(short_spots))))
    added = {**{spot: extra for spot in long_spots}, **{spot: extra_short for spot in short_spots}}

    y = y.copy()
    for start, end, strength in breaths(y, rate):
        soften(y, max(0, start - 2 * n), min(len(y), end + n), -34 - strength, 3 * n)
    for (_, end), (start, _) in zip(groups, groups[1:]):
        soften(y, end * n + 6 * n, start * n - 3 * n, -8, 5 * n)

    pieces, at = [], first * n
    for spot in sorted(added):
        pieces += [y[at:spot], np.zeros(int(added[spot] * rate))]
        at = spot
    pieces.append(y[at:last * n])
    out = np.concatenate(pieces)
    fade = 2 * n
    out[:fade] *= np.linspace(0, 1, fade)
    out[-fade:] *= np.linspace(1, 0, fade)
    return out * VOLUME / np.sqrt(np.mean(out[np.abs(out) > 0.005] ** 2))


def write_mp3(y, rate, mp3):
    """MP3 mono, 48 kbit/s constants (voir data/joinAudio.js)"""
    mp3.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f64le", "-ar", str(rate), "-ac", "1", "-i", "-",
                    "-af", "alimiter=limit=0.8:level=false", "-map_metadata", "-1", "-ar", "24000", "-b:a", "48k", str(mp3)],
                   input=y.tobytes(), check=True)
