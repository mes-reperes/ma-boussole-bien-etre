/**
 * Scan corporel : ordre des passages et répartition des silences.
 * Les textes sont dans i18n/locales/<langue>/body-scan.json, les sons dans
 * public/audios/body-scan/<langue>/<voix>/<passage>-2.mp3 (voir scripts/body-scan-audio/).
 */
import durations from './bodyScanDurations.json' with { type: 'json' }

/** Voix proposées dans chaque langue, dans l'ordre d'affichage */
export const VOICES = {
  fr: ['elise', 'victor', 'simon'],
  en: ['elise', 'victor', 'arthur', 'simon'],
}
export const MINUTES = [5, 10, 15]

/** Fichier d'un passage ; « -2 » : deuxième version des enregistrements (les téléphones gardent les anciens) */
export const soundPath = (locale, voice, id) => `/audios/body-scan/${locale}/${voice}/${id}-2.mp3`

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
