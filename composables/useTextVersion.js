/**
 * Version des textes, « adulte » (vous) ou « ado » (tu), choisie dans les Réglages.
 *
 * Les textes d'un outil sont rangés en deux groupes, `adult` et `teen`. Le groupe `teen` ne contient que ce qui
 * change : le reste est repris de `adult`. Le choix est gardé sur l'appareil, sauf sur la tablette partagée.
 */
const KEY = 'mbb-version'

export function useTextVersion() {
  const teen = useState('text-version-teen', () => false)
  const tablette = String(useRuntimeConfig().public.tablette) === 'true'

  function load() {
    if (tablette) return
    try {
      teen.value = localStorage.getItem(KEY) === 'teen'
    } catch { /* stockage bloqué : version adulte */ }
  }
  function choose(isTeen) {
    teen.value = isTeen
    if (tablette) return
    try {
      if (isTeen) localStorage.setItem(KEY, 'teen')
      else localStorage.removeItem(KEY)
    } catch { /* stockage bloqué : le choix vaut pour cette visite */ }
  }
  return { teen, load, choose }
}

/** Textes d'un outil dans la version choisie : `tv` pour un texte, `tl` pour une liste (à lire avec `rt`). */
export function useVersionText(tool) {
  const { t, te, tm } = useI18n()
  const { teen } = useTextVersion()
  const key = (k) => `${tool}.${teen.value && te(`${tool}.teen.${k}`) ? 'teen' : 'adult'}.${k}`
  const tv = (k, params = {}) => t(key(k), params)
  const tl = (k) => {
    const own = teen.value && tm(`${tool}.teen.${k}`)
    return Array.isArray(own) && own.length ? own : tm(`${tool}.adult.${k}`)
  }
  return { tv, tl, teen }
}
