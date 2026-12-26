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

/** Son muet (WAV 8 bits, 8 kHz) : le silence est joué comme un son, pour continuer écran éteint */
export function silentWav(seconds) {
  const rate = 8000
  const size = Math.max(1, Math.round(seconds * rate))
  const bytes = new Uint8Array(44 + size).fill(128, 44)
  const view = new DataView(bytes.buffer)
  const text = (at, value) => [...value].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)))
  text(0, 'RIFF')
  view.setUint32(4, 36 + size, true)
  text(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, rate, true)
  view.setUint32(28, rate, true)
  view.setUint16(32, 1, true)
  view.setUint16(34, 8, true)
  text(36, 'data')
  view.setUint32(40, size, true)
  return bytes
}
