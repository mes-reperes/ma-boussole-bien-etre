import { CARNET_KEY } from '~/utils/carnet'

/**
 * Ouvre le carnet au démarrage, demande le code s'il y en a un, et note les exercices faits.
 * Rien de tout cela sur la tablette partagée ni dans Mon PCC (mode intégré).
 */
const ACTIVITY_AFTER = 30 * 1000 // un exercice ouvert par erreur n'est pas noté
const LOCK_AFTER = 5 * 60 * 1000 // absence au-delà de laquelle le carnet se referme

// Pages qui s'ouvrent sans demander le code : aide, installation, informations, et « Mieux dormir », utilisé la nuit.
// Tant que le carnet est fermé, elles n'en affichent rien.
const WITHOUT_CODE = ['better-sleep', 'resources', 'install', 'privacy', 'terms', 'support']

export default defineNuxtPlugin((nuxtApp) => {
  if (String(useRuntimeConfig().public.tablette) === 'true') return
  if (document.documentElement.hasAttribute('data-integre')) return

  const carnet = useCarnet()
  const { state } = carnet
  const { getTechnique } = useTechniques()
  const router = useRouter()
  const pageName = (path) => path.replace(/^\/en(?=\/|$)/, '').split('/')[1] || ''

  // Une fois la page entièrement active, pour qu'elle corresponde à celle qui a été construite
  onNuxtReady(async () => {
    state.value.available = true
    await carnet.refresh()
    state.value.gate = state.value.status === 'locked' && !WITHOUT_CODE.includes(pageName(router.currentRoute.value.path))
  })
  window.addEventListener('storage', (e) => {
    if (e.key === CARNET_KEY || e.key === null) carnet.refresh()
  })

  // Le carnet se referme après une absence, sans interrompre l'exercice en cours : seul le carnet redemande le code
  let hiddenAt = 0
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hiddenAt = Date.now()
    else if (hiddenAt && Date.now() - hiddenAt > LOCK_AFTER) carnet.lock()
  })

  // Historique : un exercice est noté 30 secondes après le premier appui dans l'exercice
  let visit = null
  const endVisit = () => {
    clearTimeout(visit?.timer)
    visit = null
  }
  router.afterEach((to, from) => {
    if (to.path !== from.path) endVisit()
  })
  const startVisit = (e, zone) => {
    const { status, history } = state.value
    if (visit || status !== 'open' || !history) return
    const tool = pageName(router.currentRoute.value.path)
    const inExercise = e.target.closest?.('main') && !e.target.closest('a, summary, [data-lecture], [data-carnet]')
    if (!getTechnique(tool) || !inExercise || !e.target.closest(zone)) return
    const started = new Date()
    visit = {
      tool,
      timer: setTimeout(async () => {
        const id = await carnet.addActivity(tool, started).catch(() => null)
        if (visit?.tool === tool) visit.id = id
      }, ACTIVITY_AFTER),
    }
  }
  document.addEventListener('click', (e) => startVisit(e, 'button, input, textarea'), true)
  // Balle, bulles, toupie : on les touche sans « cliquer »
  document.addEventListener('pointerdown', (e) => startVisit(e, '[data-exercice]'), true)
  // Une fiche gardée dit déjà que l'exercice a été fait : pas de deuxième ligne
  nuxtApp.hook('carnet:kept', (tool) => {
    if (visit?.tool !== tool) return
    clearTimeout(visit.timer)
    if (visit.id) carnet.remove(visit.id).catch(() => {})
    visit = { tool }
  })
})
