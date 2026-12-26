/**
 * Reprendre une entrée du carnet dans son outil : adresse « /outil?carnet=identifiant ».
 * `load(data, entry)` reçoit une copie des données dès que le carnet est ouvert. Renvoie l'identifiant de l'entrée
 * en cours, à donner à KeepInNotebook (v-model:entry-id).
 */
export function useNotebookEntry(type, load) {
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
  })
  return entryId
}
