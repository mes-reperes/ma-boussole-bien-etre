/** Essai d'un changement de sommeil : jours comptés dans l'heure locale, deux semaines au plus. */
export const TRIAL_DAYS = 14
export const REVIEW_AFTER = 7

export const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Jours écoulés entre deux dates AAAA-MM-JJ. */
export const daysBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 86400000)

/** Ce que l'essai propose aujourd'hui : une note du matin (une par jour, dès le lendemain), le bilan, ou rien. */
export function trialToday(trial, today = localDay()) {
  const day = trial.start ? daysBetween(trial.start, today) : 0
  const over = day > TRIAL_DAYS
  const noted = trial.mornings.some((m) => m.day === today)
  return { over, noted, morning: day >= 1 && !over && !noted && !trial.review, review: day >= REVIEW_AFTER && !trial.review }
}
