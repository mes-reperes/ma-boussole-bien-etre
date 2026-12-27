<template>
  <div class="mybg min-h-screen transition-colors duration-300">
    <main id="main-content" tabindex="-1" class="py-8 pt-12">
      <div class="mx-auto max-w-3xl space-y-8 px-4">
        <header>
          <h1 class="mb-3 text-3xl font-bold text-gray-800 dark:text-slate-100 sm:text-4xl">{{ $t('carnet.title') }}</h1>
          <p class="mb-3 text-lg leading-relaxed text-gray-700 dark:text-slate-300">{{ $t('carnet.intro') }}</p>
          <p class="text-sm text-gray-600 dark:text-slate-300"><Icon name="ph:lock-simple" class="mr-1 align-[-2px]" aria-hidden="true" />{{ $t('carnet.local') }}</p>
        </header>

        <div v-if="state.available && state.status !== 'open' && state.status !== 'unknown'" :class="card">
          <NotebookOpen>
            <NuxtLink v-if="state.status === 'none'" :to="localePath('/settings')" class="py-2 text-blue-700 underline dark:text-blue-300">{{ $t('carnet.create.import') }}</NuxtLink>
          </NotebookOpen>
        </div>

        <template v-if="state.status === 'open'">
          <p v-if="failed" role="alert" class="text-red-700 dark:text-red-300">{{ $t('carnet.error') }}</p>

          <div :class="card"><MoodToday v-model:today="today" /></div>

          <!-- À reprendre un autre jour -->
          <div v-if="unfinished.length" :class="card">
            <h2 :class="heading">{{ $t('carnet.resume.title') }}</h2>
            <ul class="space-y-3">
              <li v-for="e in unfinished" :key="e.id" class="flex flex-wrap items-center justify-between gap-3 border-l-4 border-amber-500 pl-3">
                <div class="min-w-0">
                  <p class="font-medium text-gray-800 dark:text-slate-100">{{ sheetName(e) }}</p>
                  <p class="break-words text-sm text-gray-600 dark:text-slate-300">{{ day(e.created) }} · {{ e.type === 'thought-record' ? $t('carnet.resume.step', { n: e.data.step }) : summary(e) }}</p>
                </div>
                <NuxtLink :to="sheetLink(e)" class="bg-blue-700 px-4 py-2 font-medium text-white hover:bg-blue-800">{{ $t('carnet.resume.button') }}</NuxtLink>
              </li>
            </ul>
          </div>

          <!-- Note -->
          <form :class="card" @submit.prevent="addNote">
            <h2 :class="heading">{{ $t('carnet.note.title') }}</h2>
            <label for="carnet-note" class="sr-only">{{ $t('carnet.note.label') }}</label>
            <textarea id="carnet-note" v-model="note" rows="4" maxlength="5000" :placeholder="$t('carnet.note.placeholder')" :class="field" />
            <button type="submit" class="mt-3 bg-blue-700 px-5 py-2.5 font-medium text-white hover:bg-blue-800 disabled:opacity-60" :disabled="!note.trim()">{{ $t('carnet.note.add') }}</button>
          </form>

          <NotebookCurves :today="today" :card="card" :heading="heading" />

          <!-- Historique -->
          <div>
            <h2 :class="heading">{{ $t('carnet.list.title') }}</h2>
            <p v-if="!state.history" class="mb-3 text-sm text-gray-600 dark:text-slate-300">{{ $t('carnet.list.historyOff') }}</p>
            <div v-if="state.entries.length" role="group" :aria-label="$t('carnet.list.title')" class="mb-5 flex flex-wrap gap-2">
              <button
                v-for="f in FILTERS"
                :key="f"
                type="button"
                :aria-pressed="filter === f"
                class="inline-flex items-center gap-1 border px-3 py-2 text-sm"
                :class="filter === f ? 'border-blue-700 bg-blue-100 font-semibold text-blue-900 ring-1 ring-blue-700 dark:border-blue-400 dark:bg-blue-900/60 dark:text-blue-100 dark:ring-blue-400' : 'border-gray-400 text-gray-700 dark:border-slate-500 dark:text-slate-300'"
                @click="filter = f; shown = PAGE"
              >
                <Icon v-if="filter === f" name="ph:check-circle-fill" aria-hidden="true" /> {{ $t(`carnet.list.${f}`) }}
              </button>
            </div>
            <p v-if="!filtered.length" class="text-gray-700 dark:text-slate-300">{{ $t(state.entries.length ? 'carnet.list.emptyFilter' : 'carnet.list.empty') }}</p>

            <section v-for="group in days" :key="group.day" class="!mb-6 !max-w-none !px-0">
              <h3 class="mb-2 font-semibold text-gray-700 dark:text-slate-200">{{ group.day }}</h3>
              <ul class="space-y-2">
                <li v-for="e in group.entries" :key="e.id" class="border border-gray-200 bg-white p-4 dark:border-slate-600 dark:bg-slate-800" :data-type="e.type">
                  <form v-if="editing === e.id" @submit.prevent="saveNote(e)">
                    <label :for="`note-${e.id}`" class="sr-only">{{ $t('carnet.note.label') }}</label>
                    <textarea :id="`note-${e.id}`" v-model="draft" rows="4" maxlength="5000" :class="field" />
                    <div class="mt-2 flex gap-2">
                      <button type="submit" class="bg-blue-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-60" :disabled="!draft.trim()">{{ $t('carnet.save') }}</button>
                      <button type="button" class="px-3 py-2 text-sm text-gray-700 underline dark:text-slate-300" @click="editing = ''">{{ $t('carnet.cancel') }}</button>
                    </div>
                  </form>
                  <template v-else>
                    <div class="flex items-start gap-3">
                      <Icon :name="look(e).icon" class="mt-0.5 flex-shrink-0 text-xl text-blue-700 dark:text-blue-300" aria-hidden="true" />
                      <div class="min-w-0 flex-1">
                        <p v-if="e.type === 'note'" class="whitespace-pre-line break-words text-gray-800 dark:text-slate-100">{{ e.data.text }}</p>
                        <p v-else class="font-medium text-gray-800 dark:text-slate-100">{{ look(e).name }}</p>
                        <p v-if="look(e).detail" class="break-words text-sm text-gray-600 dark:text-slate-300">{{ look(e).detail }}</p>
                      </div>
                      <time :datetime="e.created" class="flex-shrink-0 text-sm text-gray-600 dark:text-slate-300">{{ hour(e.created) }}</time>
                    </div>
                    <div class="mt-3 flex flex-wrap items-center justify-end gap-3">
                      <button v-if="e.type === 'note'" type="button" class="px-2 py-1 text-sm text-blue-700 underline dark:text-blue-300" @click="editing = e.id; draft = e.data.text">{{ $t('carnet.edit') }}</button>
                      <NuxtLink v-if="look(e).link" :to="look(e).link" class="px-2 py-1 text-sm text-blue-700 underline dark:text-blue-300">{{ $t('carnet.list.open') }}</NuxtLink>
                      <ConfirmButton compact :label="$t('carnet.delete')" :question="$t('carnet.list.deleteAsk')" @confirm="attempt(() => remove(e.id))" />
                    </div>
                  </template>
                </li>
              </ul>
            </section>
            <button v-if="filtered.length > shown" type="button" class="border border-gray-400 px-4 py-2 text-gray-800 dark:border-slate-500 dark:text-slate-100" @click="shown += PAGE">{{ $t('carnet.list.more') }}</button>
          </div>

          <p>
            <NuxtLink :to="localePath('/settings')" class="inline-flex items-center gap-2 py-2 text-blue-700 underline dark:text-blue-300"><Icon name="ph:gear" aria-hidden="true" /> {{ $t('carnet.settings.title') }}</NuxtLink>
          </p>
        </template>
      </div>
    </main>
  </div>
</template>

<script setup>
import { getAssessment } from '~/data/assessments'
import { safeScore } from '~/utils/assessmentScoring'
import { isUnfinished } from '~/utils/carnet'
import { localDay } from '~/utils/sleepTrial'

const PAGE = 50
const FILTERS = ['all', 'mood', 'activity', 'note', 'sheet', 'test']
// Outils dont les fiches se rouvrent depuis le carnet : type d'entrée → page et nom
const SHEETS = {
  'thought-record': { path: '/thought-record', name: 'techniques.thoughtRecord.name' },
  'worry-time': { path: '/worry-time', name: 'techniques.worryTime.name' },
  'small-activities': { path: '/small-activities', name: 'techniques.smallActivities.name' },
  'better-sleep': { path: '/better-sleep', name: 'techniques.betterSleep.name' },
}

const { t, te, locale } = useI18n()
const localePath = useLocalePath()
const { getTechnique } = useTechniques()
const { state, add, update, remove } = useCarnet()

useSeoMeta({ title: () => t('carnet.title'), description: () => t('carnet.intro') })

const today = ref(localDay())
const note = ref('')
const draft = ref('')
const editing = ref('')
const filter = ref('all')
const shown = ref(PAGE)
const failed = ref(false)

const card = 'border border-gray-200 bg-white p-5 dark:border-slate-600 dark:bg-slate-800 sm:p-6'
const heading = 'mb-3 text-xl font-semibold text-gray-800 dark:text-slate-100'
const field = 'w-full border border-gray-400 bg-white px-3 py-2 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-500 dark:bg-slate-900 dark:text-slate-100'

const unfinished = computed(() => state.value.entries.filter(isUnfinished))
const kind = (e) => (['activity', 'note', 'mood'].includes(e.type) ? e.type : e.type === 'self-test' ? 'test' : 'sheet')
const filtered = computed(() => state.value.entries.filter((e) => filter.value === 'all' || kind(e) === filter.value))
const day = (iso) => new Date(iso).toLocaleDateString(locale.value === 'en' ? 'en-GB' : 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const hour = (iso) => new Date(iso).toLocaleTimeString(locale.value === 'en' ? 'en-GB' : 'fr-FR', { hour: '2-digit', minute: '2-digit' })
const days = computed(() => {
  const groups = []
  for (const e of filtered.value.slice(0, shown.value)) {
    const label = day(e.created)
    if (groups.at(-1)?.day !== label) groups.push({ day: label, entries: [] })
    groups.at(-1).entries.push(e)
  }
  return groups
})

const sheetName = (e) => t(SHEETS[e.type].name)
const sheetLink = (e) => ({ path: localePath(SHEETS[e.type].path), query: { carnet: e.id } })
const worrySummary = (e) =>
  [t('carnet.list.worries', { n: e.data.worries.length }, e.data.worries.length), !e.data.done && e.data.appointment && t('carnet.resume.appointment', { time: e.data.appointment })].filter(Boolean).join(' · ')
/** Ce qui permet de reconnaître une fiche dans la liste. */
function summary({ type, data }) {
  if (type === 'thought-record') return data.thought || data.situation
  if (type === 'worry-time') return worrySummary({ data })
  if (type === 'small-activities') return [data.activity, !data.outcome && data.plan].filter(Boolean).join(' · ')
  return data.kind === 'evening' ? t('betterSleep.adult.evening.result') : data.change && t(`betterSleep.adult.day.cards.${data.change}.goal`)
}

function look(e) {
  if (e.type === 'note') return { icon: 'ph:note-pencil' }
  if (e.type === 'mood') return { icon: 'ph:smiley', name: e.data.value === null ? t('carnet.list.mood') : t('carnet.mood.name', { value: e.data.value }) }
  if (e.type === 'activity') {
    const tool = getTechnique(e.data.tool)
    const name = tool && `techniques.${tool.id}.name`
    return { icon: tool?.icon || 'ph:check', name: name && te(name) ? t(name) : t('carnet.list.exercise') }
  }
  if (e.type === 'self-test') {
    // Le score seul, sans interprétation : elle s'affiche en rouvrant le questionnaire, avec les messages d'aide
    const def = getAssessment(e.data.slug)
    const result = safeScore(def, e.data.answers)
    if (!result) return { icon: 'ph:clipboard-text', name: t('carnet.test.name') }
    const score = `${result.score} / ${def.score.max}${def.score.unit ? ` ${def.score.unit}` : ''}`
    return { icon: 'ph:clipboard-text', name: def.title, detail: t('carnet.test.score', { score }), link: { path: localePath(`/self-tests/${def.slug}`), query: { carnet: e.id } } }
  }
  if (!SHEETS[e.type]) return { icon: 'ph:file', name: t('carnet.list.unknown') }
  return { icon: 'ph:file-text', name: sheetName(e), link: sheetLink(e), detail: summary(e) }
}

async function attempt(task) {
  failed.value = false
  try {
    await task()
    return true
  } catch {
    failed.value = true
    return false
  }
}
async function addNote() {
  if (await attempt(() => add('note', { text: note.value.trim() }))) note.value = ''
}
async function saveNote(e) {
  if (await attempt(() => update(e.id, { text: draft.value.trim() }))) editing.value = ''
}
// Carnet refermé : rien de ce qui était affiché ne reste dans la page
watch(() => state.value.status, (s) => { if (s !== 'open') editing.value = draft.value = '' })
</script>
