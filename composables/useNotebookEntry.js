/**
 * Reprendre une entrée du carnet dans son outil : adresse « /outil?carnet=identifiant ».
 * `load(data, entry)` reçoit une copie des données dès que le carnet est ouvert. Renvoie l'identifiant de l'entrée
 * en cours, à donner à KeepInNotebook (v-model:entry-id).
 *
 * Si le carnet se referme pendant que l'outil affiche une fiche du carnet (`shows`), l'écran du code la recouvre.
 * La fiche reste en mémoire : avec le code, on la retrouve telle quelle, modifications comprises.
 */
export function useNotebookEntry(type, load, shows) {
  const { state, find } = useCarnet()
  const route = useRoute()
  const entryId = ref('')
  let done = false
  onMounted(() => {
    watch(() => state.value.status, (status) => {
      if (done || status !== 'open') return
      done = true
      const entry = find(route.query.carnet)
      if (entry?.type !== type) return
      entryId.value = entry.id
      load(JSON.parse(JSON.stringify(entry.data)), entry)
    }, { immediate: true })
    watch([() => state.value.status, shows || (() => !!entryId.value)], ([status, held]) => {
      state.value.held = held
      if (held && status === 'locked') state.value.gate = true
    }, { immediate: true })
  })
  onUnmounted(() => { state.value.held = false })
  return entryId
}
