/** Thème choisi : lu après l'affichage initial, pour que la page Réglages corresponde à la page construite. */
export default defineNuxtPlugin((nuxtApp) => {
  const { load } = useTheme()
  nuxtApp.hook('app:mounted', load)
})
