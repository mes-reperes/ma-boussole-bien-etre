/**
 * Tablette : options activées par un soignant (questionnaires, PDF et impression).
 * L'application Android les donne dans /tablette-options.js au chargement, puis par l'événement
 * « tablette-options » si elles changent en cours de route. Sans effet sur le site public.
 */
export default defineNuxtPlugin((nuxtApp) => {
  if (String(useRuntimeConfig().public.tablette) !== 'true') return
  const options = useTabletteOptions()
  const read = () => {
    options.value = { questionnaires: false, exports: false, ...window.__tablette }
    if (!options.value.questionnaires && isQuestionnaire(useRouter().currentRoute.value.path)) navigateTo('/')
  }
  // Après l'affichage initial, pour que la page corresponde à celle qui a été construite
  nuxtApp.hook('app:mounted', read)
  window.addEventListener('tablette-options', read)
})
