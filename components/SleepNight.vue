<template>
  <!-- « Je n'arrive pas à dormir » : plein écran et sombre, quel que soit le thème, pour ne pas éblouir la nuit. -->
  <dialog ref="dialog" class="m-0 h-full max-h-none w-full max-w-none overflow-y-auto bg-slate-950 text-slate-200" aria-labelledby="night-title" @close="emit('close')">
    <div class="mx-auto max-w-xl space-y-6 px-5 py-6">
      <div class="flex items-start justify-between gap-4">
        <h2 id="night-title" class="text-xl font-semibold">{{ tv('night.title') }}</h2>
        <button type="button" :class="button" @click="dialog.close()"><Icon name="ph:x" aria-hidden="true" /> {{ tv('night.close') }}</button>
      </div>
      <p class="leading-relaxed">{{ tv('night.opening') }}</p>

      <div>
        <h3 class="mb-3 font-semibold">{{ tv('night.question') }}</h3>
        <div class="flex flex-col gap-2">
          <button v-for="r in REASONS" :key="r.key" type="button" :aria-pressed="reason === r.key" class="flex items-center gap-2 border px-4 py-3 text-left" :class="reason === r.key ? 'border-indigo-300 bg-indigo-950 text-indigo-100 ring-1 ring-indigo-300' : 'border-slate-500'" @click="reason = r.key">
            <Icon v-if="reason === r.key" name="ph:check-circle-fill" class="flex-shrink-0" aria-hidden="true" /> {{ tv(`night.reasons.${r.key}.name`) }}
          </button>
        </div>
      </div>

      <div v-if="current" role="status" class="space-y-4 border-l-4 border-indigo-400 pl-4">
        <p class="leading-relaxed">{{ tv(`night.reasons.${reason}.text`) }}</p>
        <div v-if="reason === 'thoughts'">
          <label for="night-notes" class="mb-1 block text-sm">{{ tv('night.notes') }}</label>
          <textarea id="night-notes" v-model="notes" rows="4" maxlength="3000" class="w-full border border-slate-500 bg-slate-900 px-3 py-2 text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-400" />
          <p class="mt-1 text-sm text-slate-300">{{ tv('night.notKept') }}</p>
          <div v-if="state.available && (notes.trim() || kept)" data-carnet class="mt-3">
            <p v-if="kept"><Icon name="ph:check-circle-fill" class="mr-1 align-[-2px]" aria-hidden="true" />{{ tv('night.kept') }}</p>
            <div v-else-if="opening && state.status !== 'open'" class="bg-white p-4 dark:bg-slate-800"><NotebookOpen /></div>
            <button v-else type="button" :class="button" @click="keep"><Icon name="ph:notebook" aria-hidden="true" /> {{ tv('night.keep') }}</button>
            <p v-if="failed" role="alert" class="mt-2">{{ $t('carnet.error') }}</p>
          </div>
        </div>
        <ul v-if="current.links.length" class="flex flex-wrap gap-2">
          <li v-for="l in current.links" :key="l"><NuxtLink :to="localePath(`/${l}`)" :class="button">{{ linkName(l) }} <Icon name="ph:arrow-right" aria-hidden="true" /></NuxtLink></li>
        </ul>
      </div>

      <!-- Phrase pour un service de soins ou un foyer : jamais sur le site public -->
      <p v-if="tablette" class="leading-relaxed">{{ tv('night.ward') }}</p>
      <p class="text-lg">{{ tablette ? '' : tv('night.phone') }} {{ tv('night.goodNight') }}</p>
      <p class="border-t border-slate-600 pt-4 leading-relaxed">
        <template v-if="tablette">{{ tabletteText.crisis }}</template>
        <template v-else>{{ crisis[0] }}<a :href="telHref(line.phone)" class="inline-block py-1 font-semibold text-white underline">{{ line.phone }}</a>{{ crisis[1] }}</template>
      </p>
    </div>
  </dialog>
</template>

<script setup>
import { crisisLine, telHref } from '~/data/helpResources'

const emit = defineEmits(['close'])
const { t } = useI18n()
const localePath = useLocalePath()
const { tv } = useVersionText('betterSleep')
const { tablette, tabletteText } = useTablette()
const { getTechnique } = useTechniques()
const { country, lang } = useCountry()
const { state, add } = useCarnet()

// Raison → exercices proposés
const REASONS = [
  { key: 'thoughts', links: ['leaves-on-stream'] },
  { key: 'body', links: ['body-scan', 'progressive-muscle-relaxation', 'guided-breathing'] },
  { key: 'fear', links: ['grounding', 'resources'] },
  { key: 'noise', links: ['nature-sounds'] },
  { key: 'awake', links: [] },
]
const dialog = ref(null)
const reason = ref('')
const notes = ref('')
const kept = ref(false)
const opening = ref(false)
const failed = ref(false)
const current = computed(() => REASONS.find((r) => r.key === reason.value))
const linkName = (l) => (l === 'resources' ? tv('night.help') : t(`techniques.${getTechnique(l).id}.name`))
const line = computed(() => crisisLine(country.value, lang.value))
const crisis = computed(() => tv('night.crisis', { number: line.value.phone, details: line.value.details }).split(line.value.phone))
const button = 'inline-flex flex-shrink-0 items-center gap-2 border border-slate-400 px-4 py-2 text-slate-100'

// Fenêtre native : le reste de la page devient inactif, et la touche Échap la ferme
onMounted(() => dialog.value.showModal())

/** Ce qui est écrit la nuit n'est gardé que sur demande, comme une note du carnet. */
async function keep() {
  failed.value = false
  if (state.value.status !== 'open') {
    opening.value = true
    return
  }
  opening.value = false
  try {
    await add('note', { text: notes.value.trim() })
    kept.value = true
  } catch {
    failed.value = true
  }
}
watch(() => state.value.status, (s) => { if (opening.value && s === 'open') keep() })
watch(notes, () => { kept.value = false })
// Carnet refermé : ce qui y est gardé ne reste pas à l'écran
watch(() => state.value.status, (s) => { if (s === 'locked' && kept.value) notes.value = '' })
</script>
