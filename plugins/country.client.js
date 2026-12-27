/** Pays des ressources d'aide : lu après l'affichage initial, pour qu'il corresponde à la page construite. */
export default defineNuxtPlugin((nuxtApp) => {
  const { load } = useCountryChoice()
  nuxtApp.hook('app:mounted', load)
})
