/**
 * Carnet de bord : format des données, chiffrement, contrôle des fichiers importés.
 * Aucune dépendance à Vue ni au navigateur (sauf crypto.subtle) : testé par tests/carnet.test.mjs.
 *
 * Le carnet est une liste d'entrées { id, type, created, updated, data }. Un outil qui veut garder quelque chose
 * ajoute son type dans ENTRY_TYPES et passe par le composant KeepInNotebook (ou composables/useCarnet.js).
 * La même enveloppe JSON sert au stockage sur l'appareil et au fichier exporté.
 */
export const CARNET_KEY = 'mbb-carnet'
export const FORMAT = 1
export const MIN_CODE = 6 // nouveaux codes ; les codes plus courts déjà choisis restent acceptés
export const MAX_FILE = 5 * 1024 * 1024
const ITERATIONS = 600000

const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '')
const list = (v, max) => (Array.isArray(v) ? v.slice(0, max) : [])
const number = (v, min, max, fallback) => (Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback)

const oneOf = (v, values) => (values.includes(v) ? v : values[0])
const isDay = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v))

/** Écrans de « Petites activités », et changements proposés dans « Mieux dormir ». */
export const ACTIVITY_SCREENS = ['activity', 'smaller', 'plan', 'do', 'wait', 'notDone', 'notice', 'end']
export const SLEEP_CHANGES = ['wake', 'light', 'bed', 'caffeine', 'screens', 'nap']
// Alcool et cannabis : une information, jamais un essai. Encore lu, car des carnets peuvent contenir un ancien essai.
const SLEEP_INFO = 'substances'
const mood = (v) => (Number.isInteger(v) && v >= 0 && v <= 10 ? v : null)

/** Nettoyage des données de chaque type d'entrée (un fichier importé n'est pas fiable). */
export const ENTRY_TYPES = {
  // Exercice fait, noté automatiquement si la personne a laissé l'historique activé
  activity: (d) => ({ tool: text(d.tool, 60) }),
  note: (d) => ({ text: text(d.text, 5000) }),
  // Humeur du jour, de 0 à 10 : une seule par jour (voir moodId)
  mood: (d) => ({ day: isDay(d.day) ? d.day : '', value: mood(d.value) }),
  'thought-record': (d) => ({
    step: Math.round(number(d.step, 1, 7, 1)),
    situation: text(d.situation, 800),
    emotions: list(d.emotions, 30).map((e) => text(e, 40)).filter(Boolean),
    intensityBefore: number(d.intensityBefore, 0, 100, 70),
    thought: text(d.thought, 500),
    beliefBefore: number(d.beliefBefore, 0, 100, 70),
    traps: list(d.traps, 30).map((e) => text(e, 80)).filter(Boolean),
    evidenceFor: text(d.evidenceFor, 800),
    evidenceAgainst: text(d.evidenceAgainst, 800),
    alternative: text(d.alternative, 600),
    beliefAlternative: number(d.beliefAlternative, 0, 100, 50),
    intensityAfter: d.intensityAfter === null ? null : number(d.intensityAfter, 0, 100, null),
  }),
  // Questionnaire rempli : les réponses seules. Le score est recalculé à l'affichage (utils/assessmentScoring.js)
  'self-test': (d) => ({
    slug: text(d.slug, 40),
    answers: list(d.answers, 60).map((a) => (Number.isInteger(a) ? a : null)),
    extra: Number.isInteger(d.extra) ? d.extra : null,
  }),
  'worry-time': (d) => ({
    appointment: /^([01]\d|2[0-3]):[0-5]\d$/.test(d.appointment) ? d.appointment : '',
    done: d.done === true,
    worries: list(d.worries, 200)
      .filter((w) => w && typeof w === 'object')
      .map((w) => ({ text: text(w.text, 200), resolved: w.resolved === true, act: w.act === true, step: text(w.step, 200) }))
      .filter((w) => w.text),
  }),
  'small-activities': (d) => ({
    screen: oneOf(d.screen, ACTIVITY_SCREENS),
    later: d.later === true,
    activity: text(d.activity, 200),
    first: text(d.first, 200),
    plan: text(d.plan, 300),
    obstacle: text(d.obstacle, 500),
    support: text(d.support, 200),
    moodBefore: mood(d.moodBefore),
    moodAfter: mood(d.moodAfter),
    outcome: oneOf(d.outcome, ['', 'done', 'partial', 'stopped']), // '' : prévue, pas encore essayée
    learned: text(d.learned, 800),
    again: d.again === true,
  }),
  // `kind` : rituel du soir, ou changement essayé une à deux semaines avec des notes du matin
  'better-sleep': (d) => ({
    kind: oneOf(d.kind, ['evening', 'day']),
    ritual: list(d.ritual, 20).map((r) => text(r, 200)).filter(Boolean),
    change: oneOf(d.change, ['', ...SLEEP_CHANGES, SLEEP_INFO]),
    start: isDay(d.start) ? d.start : '',
    mornings: list(d.mornings, 31)
      .filter((m) => m && typeof m === 'object' && isDay(m.day))
      .map((m) => ({ day: m.day, rest: oneOf(m.rest, ['', 'rested', 'between', 'tired']), tried: oneOf(m.tried, ['', 'yes', 'some', 'no']), note: text(m.note, 300) })),
    review: oneOf(d.review, ['', 'keep', 'other', 'stop']),
  }),
}

/** Entrée à reprendre : l'outil n'a pas été mené jusqu'au bout. */
export const isUnfinished = (e) =>
  (e.type === 'thought-record' && e.data.step < 7) || (e.type === 'worry-time' && !e.data.done) ||
  (e.type === 'small-activities' && !e.data.outcome) || (e.type === 'better-sleep' && SLEEP_CHANGES.includes(e.data.change) && !e.data.review)

const isoDate = (v) => {
  const time = typeof v === 'string' ? Date.parse(v) : NaN
  return Number.isFinite(time) ? new Date(time).toISOString() : null
}

/** Copie sans surprise d'un type inconnu (carnet venant d'une version plus récente) : gardé, jamais interprété. */
function plainCopy(value, depth = 0) {
  if (value === null || typeof value === 'boolean') return value
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value === 'string') return value.slice(0, 5000)
  if (typeof value !== 'object' || depth > 6) return null
  if (Array.isArray(value)) return value.slice(0, 500).map((v) => plainCopy(v, depth + 1))
  return Object.fromEntries(
    Object.entries(value)
      .filter(([k]) => k !== '__proto__')
      .map(([k, v]) => [k, plainCopy(v, depth + 1)])
  )
}

export function cleanEntry(e) {
  if (!e || typeof e !== 'object' || !/^[\w-]{8,64}$/.test(e.id) || !/^[a-z][a-z-]{0,39}$/.test(e.type)) return null
  const created = isoDate(e.created)
  if (!created || !e.data || typeof e.data !== 'object') return null
  const clean = Object.hasOwn(ENTRY_TYPES, e.type) ? ENTRY_TYPES[e.type] : plainCopy
  return { id: e.id, type: e.type, created, updated: isoDate(e.updated) || created, data: clean(e.data) }
}

export const emptyCarnet = ({ history = false } = {}) => ({ settings: { history }, entries: [] })

export function cleanCarnet(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.entries)) throw new Error('invalid')
  const entries = new Map()
  for (const e of raw.entries.map(cleanEntry)) if (e) entries.set(e.id, e)
  return { settings: { history: raw.settings?.history === true }, entries: [...entries.values()] }
}

export function newEntry(type, data, now = new Date()) {
  const created = now.toISOString()
  return cleanEntry({ id: crypto.randomUUID(), type, created, updated: created, data })
}

/** Une humeur par jour : l'identifiant vient du jour, donc deux téléphones réunis n'en gardent qu'une, la dernière notée. */
export const moodId = (day) => `mood-${day}`

/** Note, change ou retire (null) l'humeur d'un jour, dans `entries` (modifié sur place). */
export function setMood(entries, day, value, now = new Date()) {
  const id = moodId(day)
  const i = entries.findIndex((e) => e.id === id)
  if (value === null) {
    if (i !== -1) entries.splice(i, 1)
    return
  }
  const time = now.toISOString()
  const entry = cleanEntry({ id, type: 'mood', created: i === -1 ? time : entries[i].created, updated: time, data: { day, value } })
  if (i === -1) entries.push(entry)
  else entries[i] = entry
}

/** Réunit deux carnets : rien n'est effacé, et la version la plus récente d'une même entrée est gardée. */
export function mergeCarnets(mine, theirs) {
  const entries = new Map(mine.entries.map((e) => [e.id, e]))
  let added = 0
  let updated = 0
  for (const e of theirs.entries) {
    const known = entries.get(e.id)
    if (known && known.updated >= e.updated) continue
    if (known) updated++
    else added++
    entries.set(e.id, e)
  }
  return { carnet: { settings: { ...mine.settings }, entries: [...entries.values()] }, added, updated }
}

/* ---------- Enveloppe et chiffrement (PBKDF2 + AES-GCM) ---------- */

const b64 = (bytes) => {
  let s = ''
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b)
  return btoa(s)
}
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

async function derive(code, salt, iterations) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(code.normalize('NFC')), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: unb64(salt), iterations, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}

/** Clé tirée d'un code, avec un nouveau sel. */
export async function newKey(code) {
  const salt = b64(crypto.getRandomValues(new Uint8Array(16)))
  return { key: await derive(code, salt, ITERATIONS), salt, iterations: ITERATIONS }
}

/** Clé d'une enveloppe déjà chiffrée. */
export const keyFor = async (env, code) => ({ key: await derive(code, env.salt, env.iterations), salt: env.salt, iterations: env.iterations })

export function parseEnvelope(raw) {
  const env = JSON.parse(raw)
  if (!env || env.app !== 'ma-boussole' || env.kind !== 'carnet') throw new Error('invalid')
  if (env.format !== FORMAT) throw new Error('version')
  if (env.encrypted) {
    const ok = [env.salt, env.iv, env.ct].every((v) => typeof v === 'string') && Number.isInteger(env.iterations) && env.iterations > 0 && env.iterations <= 5000000
    if (!ok) throw new Error('invalid')
  }
  return env
}

export async function seal(carnet, key = null) {
  const env = { app: 'ma-boussole', kind: 'carnet', format: FORMAT, encrypted: !!key }
  if (!key) return JSON.stringify({ ...env, carnet })
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key.key, new TextEncoder().encode(JSON.stringify(carnet)))
  return JSON.stringify({ ...env, iterations: key.iterations, salt: key.salt, iv: b64(iv), ct: b64(ct) })
}

export async function open(env, key = null) {
  if (!env.encrypted) return cleanCarnet(env.carnet)
  let plain
  try {
    plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(env.iv) }, key.key, unb64(env.ct))
  } catch {
    throw new Error('code')
  }
  return cleanCarnet(JSON.parse(new TextDecoder().decode(plain)))
}
