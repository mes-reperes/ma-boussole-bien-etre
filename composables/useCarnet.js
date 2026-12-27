import { CARNET_KEY, cleanEntry, emptyCarnet, keyFor, mergeCarnets, newEntry, newKey, open, parseEnvelope, seal, setMood } from '~/utils/carnet'

/**
 * Carnet de bord, gardé uniquement dans le stockage du navigateur (voir utils/carnet.js).
 *
 * - Rien n'est écrit tant que la personne n'a pas créé son carnet.
 * - Version tablette (partagée) et mode intégré (Mon PCC) : `available` reste faux. Aucun enregistrement,
 *   aucun code demandé, l'exercice s'utilise comme avant.
 * - Avec un code, le carnet est chiffré. La clé ne vit qu'en mémoire : elle se perd quand on ferme le site.
 *
 * status : 'unknown' (pas encore lu), 'none', 'locked', 'open', 'broken' (illisible).
 */
let key = null
let closings = 0 // augmente à chaque fermeture : une opération en cours sait que le carnet s'est refermé entre-temps
const forget = () => {
  key = null
  closings++
}
let pending = [] // activités finies pendant que le carnet s'est refermé : écrites à la réouverture
let queue = Promise.resolve()

const read = () => {
  const raw = localStorage.getItem(CARNET_KEY)
  return raw === null ? null : parseEnvelope(raw)
}

/** Une écriture à la fois, y compris entre deux onglets : on repart toujours de ce qui est sur l'appareil. */
function exclusive(task) {
  const run = () => (navigator.locks ? navigator.locks.request(CARNET_KEY, task) : task())
  const result = queue.then(run)
  queue = result.catch(() => {})
  return result
}

export function useCarnet() {
  const state = useState('carnet', () => ({ available: false, status: 'unknown', hasCode: false, history: false, entries: [], gate: false, held: false }))

  function show(status, carnet = null, hasCode = false) {
    Object.assign(state.value, {
      status,
      hasCode,
      history: carnet?.settings.history ?? false,
      entries: carnet ? [...carnet.entries].sort((a, b) => b.created.localeCompare(a.created)) : [],
    })
  }

  /** Relit l'appareil (ouverture du site, changement dans un autre onglet). */
  async function refresh() {
    if (!state.value.available) return
    let env
    try {
      env = read()
    } catch {
      forget()
      return show('broken')
    }
    if (!env) {
      forget()
      return show('none')
    }
    if (env.encrypted && !key) return show('locked', null, true)
    const before = closings
    try {
      const carnet = await open(env, key)
      if (closings !== before) return refresh()
      show('open', carnet, env.encrypted)
      if (!env.encrypted) key = null
    } catch (e) {
      forget()
      show(e.message === 'code' ? 'locked' : 'broken', null, env.encrypted)
    }
  }

  /** `before` : valeur de `closings` au début de l'opération. Refermé depuis, le carnet est enregistré mais reste fermé. */
  async function write(carnet, nextKey, before = closings) {
    localStorage.setItem(CARNET_KEY, await seal(carnet, nextKey))
    if (closings !== before) return refresh()
    key = nextKey
    show('open', carnet, !!nextKey)
  }

  /** Modifie le carnet. `change` reçoit une copie à jour ; ce qu'elle renvoie est rendu à l'appelant. */
  const mutate = (change) =>
    exclusive(async () => {
      const env = read()
      // La clé est retenue dès le début : si le carnet se referme pendant l'opération, il doit rester chiffré
      const current = env?.encrypted ? key : null
      const before = closings
      if (!env || (env.encrypted && !current)) throw new Error('closed')
      const carnet = await open(env, current)
      const result = await change(carnet)
      await write(carnet, current, before)
      return result
    })

  const create = ({ history }) =>
    exclusive(async () => {
      if (read()) return refresh()
      await write(emptyCarnet({ history }), null)
      // Demande au navigateur de ne pas effacer ces données pour faire de la place
      navigator.storage?.persist?.().catch(() => {})
    })

  async function unlock(code) {
    const env = read()
    if (!env?.encrypted) return refresh()
    const candidate = await keyFor(env, code)
    const carnet = await open(env, candidate)
    key = candidate
    state.value.gate = false
    show('open', carnet, true)
    if (pending.length) {
      const waiting = pending
      pending = []
      await mutate((c) => { if (c.settings.history) c.entries.push(...waiting) })
    }
  }

  function lock() {
    if (!state.value.hasCode) return
    forget()
    show('locked', null, true)
  }

  async function add(type, data) {
    const entry = newEntry(type, data)
    await mutate((c) => { c.entries.push(entry) })
    return entry.id
  }

  async function addActivity(tool, date) {
    const entry = newEntry('activity', { tool }, date)
    if (state.value.status === 'open') await mutate((c) => { c.entries.push(entry) })
    else if (state.value.status === 'locked') pending.push(entry)
    return entry.id
  }

  const update = (id, data) =>
    mutate((c) => {
      const i = c.entries.findIndex((e) => e.id === id)
      if (i === -1) throw new Error('missing')
      c.entries[i] = cleanEntry({ ...c.entries[i], data, updated: new Date().toISOString() })
    })

  /** Humeur d'un jour (AAAA-MM-JJ), de 0 à 10 ; null la retire. */
  const noteMood = (day, value) => mutate((c) => setMood(c.entries, day, value))

  const remove = (id) => {
    pending = pending.filter((e) => e.id !== id)
    return mutate((c) => { c.entries = c.entries.filter((e) => e.id !== id) })
  }
  const clearHistory = () => mutate((c) => { c.entries = c.entries.filter((e) => e.type !== 'activity') })
  const setHistory = (on) => mutate((c) => { c.settings.history = on })
  const find = (id) => state.value.entries.find((e) => e.id === id)

  /** Met, change (code) ou retire (null) le code : le carnet est réécrit avec la nouvelle clé. */
  const setCode = (code) =>
    exclusive(async () => {
      const env = read()
      const before = closings
      if (!env || (env.encrypted && !key)) throw new Error('closed')
      const carnet = await open(env, key)
      await write(carnet, code ? await newKey(code) : null, before)
    })

  /** Contenu du fichier à exporter. Déjà chiffré si le carnet a un code ; sinon, code facultatif pour le fichier. */
  async function exportText(code = '') {
    const env = read()
    if (env.encrypted || !code) return JSON.stringify(env)
    return seal(await open(env), await newKey(code))
  }

  /** Ajoute le contenu d'un fichier au carnet (créé au besoin). */
  async function importEnvelope(env, code = '') {
    const theirs = await open(env, env.encrypted ? await keyFor(env, code) : null)
    if (state.value.status === 'none') await create({ history: theirs.settings.history })
    return mutate((c) => {
      const { carnet, added, updated } = mergeCarnets(c, theirs)
      c.entries = carnet.entries
      return { added, updated }
    })
  }

  /** À son tour, comme les écritures : une écriture en cours ne doit pas faire revenir le carnet effacé. */
  const wipe = () =>
    exclusive(() => {
      localStorage.removeItem(CARNET_KEY)
      forget()
      pending = []
      state.value.gate = false
      show('none')
    })

  return { state, refresh, create, unlock, lock, add, addActivity, noteMood, update, remove, clearHistory, setHistory, find, setCode, exportText, importEnvelope, wipe }
}
