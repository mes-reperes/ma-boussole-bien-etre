<template>
  <!--
    « Garder dans mon carnet », pour tout outil dont le type est dans utils/carnet.js (ENTRY_TYPES).
    N'affiche rien sur la tablette partagée ni dans Mon PCC. v-model:entry-id : entrée déjà gardée, à mettre à jour.
  -->
  <div v-if="state.available" data-carnet class="no-print border border-gray-200 bg-white p-4 dark:border-slate-600 dark:bg-slate-800">
    <p v-if="kept" role="status" class="flex flex-wrap items-center gap-x-2 text-gray-800 dark:text-slate-100">
      <Icon name="ph:check-circle-fill" class="text-lg text-green-700 dark:text-green-400" aria-hidden="true" />
      {{ $t('carnet.keep.done') }}
      <NuxtLink :to="localePath('/notebook')" class="text-blue-700 underline dark:text-blue-300">{{ $t('carnet.keep.see') }}</NuxtLink>
    </p>
    <NotebookOpen v-else-if="opening && state.status !== 'open'">
      <button type="button" class="px-3 py-2 text-gray-700 underline dark:text-slate-300" @click="opening = false">{{ $t('carnet.cancel') }}</button>
    </NotebookOpen>
    <template v-else>
      <button type="button" class="inline-flex items-center gap-2 border border-blue-700 px-4 py-2 font-medium text-blue-800 hover:bg-blue-50 dark:border-blue-400 dark:text-blue-200 dark:hover:bg-slate-700" @click="keep">
        <Icon name="ph:notebook" aria-hidden="true" />
        {{ entry ? $t('carnet.keep.changes') : unfinished ? $t('carnet.keep.aside') : $t('carnet.keep.button') }}
      </button>
      <p v-if="unfinished" class="mt-2 text-sm text-gray-600 dark:text-slate-300">{{ $t('carnet.keep.asideHelp') }}</p>
      <p v-if="failed" role="alert" class="mt-2 text-sm text-red-700 dark:text-red-300">{{ $t('carnet.error') }}</p>
    </template>
  </div>
</template>

<script setup>
import { ENTRY_TYPES, isUnfinished } from '~/utils/carnet'

const props = defineProps({
  type: { type: String, required: true },
  data: { type: Object, required: true },
  // false : fiche encore à suivre, mais « garder » dit mieux ce qu'on fait que « mettre de côté »
  aside: { type: Boolean, default: true },
})
const entryId = defineModel('entryId', { type: String, default: '' })
const localePath = useLocalePath()
const nuxtApp = useNuxtApp()
const { state, add, update, find } = useCarnet()
const opening = ref(false)
const failed = ref(false)

const current = computed(() => ENTRY_TYPES[props.type](props.data))
const unfinished = computed(() => props.aside && isUnfinished({ type: props.type, data: current.value }))
const entry = computed(() => find(entryId.value))
const kept = computed(() => !!entry.value && JSON.stringify(entry.value.data) === JSON.stringify(current.value))

async function keep() {
  failed.value = false
  if (state.value.status !== 'open') {
    opening.value = true
    return
  }
  opening.value = false
  try {
    if (entry.value) await update(entryId.value, current.value)
    else entryId.value = await add(props.type, current.value)
    await nuxtApp.callHook('carnet:kept', props.type)
  } catch {
    failed.value = true
  }
}
// Carnet créé ou ouvert d'ici : on garde tout de suite ce qui était demandé
watch(() => state.value.status, (status) => { if (opening.value && status === 'open') keep() })
</script>
