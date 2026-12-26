/** Version « adulte » ou « ado » : lue après l'affichage initial, pour qu'il corresponde à la page construite. */
export default defineNuxtPlugin((nuxtApp) => {
  const { load } = useTextVersion()
  nuxtApp.hook('app:mounted', load)
})
