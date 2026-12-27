/**
 * Thème clair ou sombre, choisi dans les Réglages. Sans choix, le site suit le thème de l'appareil.
 *
 * L'affichage est réglé avant l'ouverture de la page par le script THEME de nuxt.config.ts (pas de flash blanc),
 * qui fournit aussi window.__mbbTheme. Le choix est gardé sur l'appareil, sauf sur la tablette partagée.
 */
const KEY = 'mbb-theme'

export function useTheme() {
  const theme = useState('theme', () => 'system') // system, light ou dark
  const tablette = String(useRuntimeConfig().public.tablette) === 'true'

  function load() {
    if (tablette) return
    try {
      const saved = localStorage.getItem(KEY)
      if (saved === 'light' || saved === 'dark') theme.value = saved
      localStorage.removeItem('nuxt-color-mode') // laissé par une ancienne version du site
    } catch { /* stockage bloqué : thème de l'appareil */ }
  }
  function choose(value) {
    theme.value = value
    window.__mbbTheme?.(value)
    if (tablette) return
    try {
      if (value === 'system') localStorage.removeItem(KEY)
      else localStorage.setItem(KEY, value)
    } catch { /* stockage bloqué : le choix vaut pour cette visite */ }
  }
  return { theme, load, choose }
}
