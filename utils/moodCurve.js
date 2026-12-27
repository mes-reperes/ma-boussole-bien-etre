/**
 * Points des courbes du carnet (fonctions pures, testées dans tests/carnet.test.mjs).
 * On montre ce qui a été noté, sans moyenne, seuil ni valeur ajoutée pour les jours sans note.
 */
import { needsSupport, safeScore } from './assessmentScoring.js'

export const DAY = 86400000

/** Humeurs des `length` derniers jours, aujourd'hui compris, de la plus ancienne à la plus récente. */
export function moodPoints(entries, today, length) {
  const end = Date.parse(today)
  const start = end - (length - 1) * DAY
  const days = new Map() // un fichier importé pourrait contenir deux notes du même jour : la dernière compte
  for (const e of [...entries].sort((a, b) => a.updated.localeCompare(b.updated))) {
    if (e.type === 'mood' && e.data.day && e.data.value !== null) days.set(Date.parse(e.data.day), e.data.value)
  }
  const points = [...days].map(([time, value]) => ({ time, value })).filter((p) => p.time >= start && p.time <= end)
  return { start, end, points: points.sort((a, b) => a.time - b.time) }
}

/** Questionnaires gardés au moins deux fois : scores dans l'ordre, et message d'aide si le dernier l'appelle. */
export function testCurves(entries, definitions) {
  return definitions.flatMap((def) => {
    const points = entries
      .filter((e) => e.type === 'self-test' && e.data.slug === def.slug)
      .map((e) => ({ id: e.id, time: Date.parse(e.created), value: safeScore(def, e.data.answers)?.score, answers: e.data.answers }))
      .filter((p) => p.value !== undefined)
      .sort((a, b) => a.time - b.time)
    if (points.length < 2) return []
    return [{ def, points: points.map(({ id, time, value }) => ({ id, time, value })), support: needsSupport(def, points.at(-1).answers) }]
  })
}

/** Tracé SVG ; la ligne s'interrompt quand deux points sont séparés de plus de `maxGap`. */
export const curvePath = (points, x, y, maxGap = Infinity) =>
  points.map((p, i) => `${i && p.time - points[i - 1].time <= maxGap ? 'L' : 'M'}${x(p.time).toFixed(1)} ${y(p.value).toFixed(1)}`).join('')
