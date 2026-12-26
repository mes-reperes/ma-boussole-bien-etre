/**
 * Scan corporel : ordre des passages et répartition des silences.
 * Les textes sont dans i18n/locales/<langue>/body-scan.json, les sons dans
 * public/audios/body-scan/<langue>/<voix>/<passage>.mp3 (voir scripts/body-scan-audio/).
 */
import durations from './bodyScanDurations.json' with { type: 'json' }

/** Voix proposées dans chaque langue, dans l'ordre d'affichage */
export const VOICES = {
  fr: ['elise', 'victor', 'simon'],
  en: ['elise', 'victor', 'arthur', 'simon'],
}
export const MINUTES = [5, 10, 15]

const SEQUENCES = {
  5: ['p01', 'p02', 'p03', 'p04', 'p05', 'p07', 'p08', 'p09', 'p12', 'p19', 'p14', 'p16', 'p18', 'p22'],
  10: [
    'p01', 'p02', 'p03', 'p04', 'p05', 'p06', 'p07', 'p19', 'p08', 'p09', 'p10', 'p11', 'p21',
    'p12', 'p13', 'p14', 'p20', 'p15', 'p16', 'p17', 'p18', 'p22',
  ],
  // Les passages 19 et 21 reviennent une seconde fois : les silences sont plus longs
  15: [
    'p01', 'p02', 'p03', 'p04', 'p05', 'p06', 'p21', 'p07', 'p19', 'p08', 'p09', 'p10', 'p11', 'p21',
    'p12', 'p13', 'p14', 'p20', 'p15', 'p16', 'p17', 'p19', 'p18', 'p22',
  ],
}

// Passages d'accueil et rappels : silence plus court que pour une zone du corps
const SHORT = new Set(['p01', 'p02', 'p03', 'p19', 'p20', 'p21'])
const MIN_SILENCE = 3

/** Durée (secondes) d'un passage ; environ 20 s si elle n'est pas connue */
export const passageSeconds = (locale, voice, id) => durations[locale]?.[voice]?.[id] ?? 20

/**
 * Étapes de la séance : [{ id, seconds, silence }].
 * Les silences complètent les passages pour arriver à la durée choisie ; aucun après le dernier passage.
 */
export function buildSession(locale, voice, minutes) {
  const ids = SEQUENCES[minutes]
  const spoken = ids.reduce((sum, id) => sum + passageSeconds(locale, voice, id), 0)
  const weight = (id, i) => (i === ids.length - 1 ? 0 : SHORT.has(id) ? 0.5 : 1)
  const weights = ids.reduce((sum, id, i) => sum + weight(id, i), 0)
  const unit = Math.max(0, minutes * 60 - spoken) / weights
  return ids.map((id, i) => ({
    id,
    seconds: passageSeconds(locale, voice, id),
    silence: i === ids.length - 1 ? 0 : Math.max(MIN_SILENCE, Math.round(unit * weight(id, i) * 10) / 10),
  }))
}

/*
 * Séance en un seul son. Écran éteint, Android refuse de lancer un nouveau son : enchaîner des fichiers mettrait
 * l'exercice en pause. Les passages (MP3 mono, 24 kHz, 48 kbit/s constants) sont donc mis bout à bout, trame par
 * trame, avec des trames muettes pour les silences.
 */
const FRAME_BYTES = 144
export const FRAME_SECONDS = 0.024
// MPEG-2 couche III, 48 kbit/s, 24 kHz, mono ; le reste de la trame à zéro = silence
const HEADER = [0xff, 0xf3, 0x64, 0xc4]

const isFrame = (b, at) => at + FRAME_BYTES <= b.length && b[at] === HEADER[0] && b[at + 1] === HEADER[1] && b[at + 2] === HEADER[2]

/** Trames sonores d'un MP3 (sans étiquette ni trame d'information), ou null si le format n'est pas celui attendu */
export function mp3Frames(bytes) {
  let start = 0
  if (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) {
    start = 10 + ((bytes[6] << 21) | (bytes[7] << 14) | (bytes[8] << 7) | bytes[9])
  }
  // Trame d'information du début (« Info »), d'une autre taille : ce n'est pas du son
  const limit = start + 1000
  while (start < limit && !(isFrame(bytes, start) && isFrame(bytes, start + FRAME_BYTES))) start++
  let end = start
  while (isFrame(bytes, end)) end += FRAME_BYTES
  return end > start ? bytes.subarray(start, end) : null
}

/** Son muet, en MP3 */
export function silentMp3(seconds) {
  const count = Math.max(1, Math.round(seconds / FRAME_SECONDS))
  const bytes = new Uint8Array(count * FRAME_BYTES)
  for (let i = 0; i < count; i++) bytes.set(HEADER, i * FRAME_BYTES)
  return bytes
}

/**
 * Son complet de la séance : { parts, steps, total, missing }.
 * `sounds` : octets du MP3 de chaque passage, ou null s'il manque (remplacé par un silence de même durée).
 * Chaque étape reçoit son début (`start`) et le début de son silence (`quiet`), en secondes.
 */
export function joinSession(session, sounds) {
  const parts = []
  const steps = []
  let at = 0
  let missing = false
  const add = (bytes) => {
    parts.push(bytes)
    at += (bytes.length / FRAME_BYTES) * FRAME_SECONDS
  }
  for (const step of session) {
    const frames = sounds[step.id] ? mp3Frames(sounds[step.id]) : null
    if (!frames) missing = true
    const start = at
    add(frames || silentMp3(step.seconds))
    const quiet = at
    if (step.silence) add(silentMp3(step.silence))
    steps.push({ ...step, start, quiet })
  }
  return { parts, steps, total: at, missing }
}
