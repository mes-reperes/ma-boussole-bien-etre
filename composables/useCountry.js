/**
 * Pays des ressources d'aide : choisi par la personne, sinon déduit de l'appareil (fuseau horaire, puis région de la
 * langue). La déduction se fait sur l'appareil et n'est pas enregistrée ; un choix est gardé, sauf sur la tablette.
 */
import { COUNTRIES } from '~/data/helpResources'
import { guessCountry } from '~/utils/country'

const KEY = 'mbb-country'

export function useCountryChoice() {
  // La page construite est celle de la France ; le pays de l'appareil est lu après l'affichage initial
  const code = useState('country', () => 'FR')
  const chosen = useState('country-chosen', () => false)
  const tablette = String(useRuntimeConfig().public.tablette) === 'true'

  /** `value` : code du pays, ou '' pour suivre l'appareil. */
  function apply(value) {
    chosen.value = Object.hasOwn(COUNTRIES, value)
    code.value = chosen.value ? value : guessCountry(Intl.DateTimeFormat().resolvedOptions().timeZone, navigator.languages || [])
  }
  function load() {
    let saved = ''
    try {
      if (!tablette) saved = localStorage.getItem(KEY) || ''
    } catch { /* stockage bloqué : pays de l'appareil */ }
    apply(saved)
  }
  function choose(value) {
    apply(value)
    if (tablette) return
    try {
      if (chosen.value) localStorage.setItem(KEY, value)
      else localStorage.removeItem(KEY)
    } catch { /* stockage bloqué : le choix vaut pour cette visite */ }
  }
  return { code, chosen, load, choose }
}

/** Ressources du pays et textes dans la langue de la page. */
export function useCountry() {
  const { locale } = useI18n()
  const { code } = useCountryChoice()
  const lang = computed(() => (locale.value === 'fr' ? 'fr' : 'en'))
  const country = computed(() => COUNTRIES[code.value])
  /** Texte d'une ressource : une chaîne, ou { fr, en }. */
  const say = (value) => (typeof value === 'string' ? value : value?.[lang.value] || '')
  return { code, country, lang, say }
}
