<template>
  <section class="sektion">
    <div class="mb-6 text-center">
      <Icon name="ph:moon-stars-fill" class="mx-auto mb-4 text-6xl text-indigo-600 dark:text-indigo-400" />
      <h1 class="ptitle">{{ $t('techniques.betterSleep.name') }}</h1>
      <p class="mx-auto mb-2 max-w-2xl leading-relaxed text-gray-600 dark:text-slate-300">{{ tv('intro') }}</p>
      <ToolNotes tool="betterSleep" />
    </div>

    <div class="mx-auto max-w-3xl border border-indigo-200 bg-white p-6 dark:border-indigo-800 dark:bg-slate-800 sm:p-8">
      <button v-if="view !== 'home'" type="button" class="no-print mb-4 inline-flex items-center gap-2 py-2 text-gray-700 dark:text-slate-300" @click="show('home')"><Icon name="ph:arrow-left" aria-hidden="true" /> {{ tv('back') }}</button>

      <!-- Accueil -->
      <div v-if="view === 'home'" class="grid gap-3">
        <button v-if="ongoing" type="button" :class="[entry, 'border-l-8']" @click="resume(ongoing)"><Icon name="ph:arrow-counter-clockwise" class="flex-shrink-0 text-2xl" aria-hidden="true" /> {{ tv('ongoing', { change: goal(ongoing.data.change) }) }}</button>
        <button type="button" :class="entry" @click="nightOpen = true"><Icon name="ph:moon" class="flex-shrink-0 text-2xl" aria-hidden="true" /> {{ tv('entries.night') }}</button>
        <button type="button" :class="entry" @click="openEvening"><Icon name="ph:lamp" class="flex-shrink-0 text-2xl" aria-hidden="true" /> {{ tv('entries.evening') }}</button>
        <button type="button" :class="entry" @click="show('day')"><Icon name="ph:sun-horizon" class="flex-shrink-0 text-2xl" aria-hidden="true" /> {{ tv('entries.day') }}</button>
      </div>

      <!-- Le soir -->
      <div v-else-if="view === 'evening'" class="space-y-6">
        <div>
          <h2 ref="title" tabindex="-1" :class="heading">{{ tv('evening.title') }}</h2>
          <p :class="body">{{ tv('evening.text') }}</p>
        </div>
        <div>
          <h3 id="bs-question" class="mb-3 font-semibold text-gray-800 dark:text-slate-100">{{ tv('evening.question') }}</h3>
          <div v-if="ritual.length" class="mb-4">
            <p class="mb-2 text-sm text-gray-600 dark:text-slate-300">{{ tv('evening.result') }}</p>
            <ol class="space-y-2" data-rituel>
              <li v-for="(item, i) in ritual" :key="item" class="flex items-center gap-2 border border-indigo-200 px-3 py-2 dark:border-indigo-800">
                <span class="min-w-0 flex-1 break-words text-gray-800 dark:text-slate-100">{{ i + 1 }}. {{ item }}</span>
                <button v-if="i" type="button" class="no-print p-2 text-gray-700 dark:text-slate-300" :aria-label="tv('evening.up', { item })" @click="ritual.splice(i - 1, 0, ritual.splice(i, 1)[0])"><Icon name="ph:arrow-up" aria-hidden="true" /></button>
                <button type="button" class="no-print p-2 text-gray-700 dark:text-slate-300" :aria-label="tv('evening.remove', { item })" @click="ritual.splice(i, 1)"><Icon name="ph:x" aria-hidden="true" /></button>
              </li>
            </ol>
          </div>
          <form class="no-print flex gap-2" @submit.prevent="addItem(draft)">
            <input v-model="draft" type="text" maxlength="200" aria-labelledby="bs-question" :placeholder="tv('evening.placeholder')" :class="field" />
            <button type="submit" :class="primary" :disabled="!draft.trim()">{{ tv('evening.add') }}</button>
          </form>
          <button type="button" class="no-print mt-4 inline-flex items-center gap-2 border border-gray-400 px-4 py-2 text-gray-800 dark:border-slate-500 dark:text-slate-100" :aria-expanded="examples" @click="examples = !examples">
            <Icon :name="examples ? 'ph:caret-up' : 'ph:caret-down'" aria-hidden="true" /> {{ tv(examples ? 'evening.hideExamples' : 'evening.examples') }}
          </button>
          <div v-if="examples" class="no-print mt-3 flex flex-wrap gap-2" data-exemples>
            <button v-for="item in eveningItems" :key="item" type="button" :aria-pressed="ritual.includes(item)" :class="[chip, ritual.includes(item) ? chipOn : chipOff]" @click="ritual.includes(item) ? ritual.splice(ritual.indexOf(item), 1) : addItem(item)">
              <Icon v-if="ritual.includes(item)" name="ph:check-circle-fill" aria-hidden="true" /> {{ item }}
            </button>
          </div>
        </div>
        <div class="no-print">
          <h3 class="mb-2 font-semibold text-gray-800 dark:text-slate-100">{{ tv('evening.todoTitle') }} <span class="text-sm font-normal text-gray-600 dark:text-slate-300">{{ tv('evening.optional') }}</span></h3>
          <p class="mb-3" :class="body">{{ tv('evening.todoText') }}</p>
          <label for="bs-todo" class="mb-1 block text-sm font-medium text-gray-700 dark:text-slate-300">{{ tv('evening.todoLabel') }}</label>
          <textarea id="bs-todo" v-model="todo" rows="5" maxlength="3000" :class="field" />
          <p v-if="state.available" class="mt-1 text-sm text-gray-600 dark:text-slate-300">{{ tv('evening.todoNote') }}</p>
        </div>
        <SheetExport v-if="ritual.length || todo.trim()" :report="eveningReport" file="Mon-rituel-du-soir" :labels="exportLabels" />
        <KeepInNotebook v-if="ritual.length" v-model:entry-id="eveningId" type="better-sleep" :data="{ kind: 'evening', ritual }" />
      </div>

      <!-- La journée -->
      <div v-else class="space-y-6">
        <h2 ref="title" tabindex="-1" :class="heading">{{ tv('day.title') }}</h2>
        <template v-if="!trial.change">
          <p :class="body">{{ tv('day.text') }}</p>
          <ul class="space-y-3">
            <li v-for="c in SLEEP_CHANGES" :key="c">
              <button type="button" class="w-full border border-gray-400 p-4 text-left hover:border-indigo-700 dark:border-slate-500" :data-changement="c" @click="start(c)">
                <span class="mb-1 block font-semibold text-gray-800 dark:text-slate-100">{{ changeName(c) }}</span>
                <span class="block text-gray-700 dark:text-slate-300">{{ tv(`day.cards.${c}.text`) }}</span>
              </button>
            </li>
          </ul>
          <SleepSubstances />
        </template>

        <!-- Ancien essai « alcool et cannabis », gardé dans un carnet : il n'est plus présenté comme un essai -->
        <template v-else-if="!SLEEP_CHANGES.includes(trial.change)">
          <SleepSubstances />
          <button type="button" class="no-print" :class="secondary" @click="other">{{ tv('day.other') }}</button>
        </template>

        <template v-else>
          <div class="border-l-4 border-indigo-700 bg-indigo-50 p-4 dark:bg-indigo-900/20">
            <p class="mb-2 font-semibold text-gray-800 dark:text-slate-100"><Icon name="ph:check-circle-fill" class="mr-1 align-[-2px] text-indigo-700 dark:text-indigo-300" aria-hidden="true" />{{ tv('day.trying', { change: goal(trial.change) }) }}</p>
            <p class="mb-2" :class="body">{{ tv(`day.cards.${trial.change}.text`) }}</p>
            <p class="text-sm text-gray-600 dark:text-slate-300">{{ tv('day.since', { date: longDay(trial.start) }) }}</p>
          </div>

          <!-- Note du matin, sur un essai déjà gardé dans le carnet -->
          <form v-if="followed && today.morning" data-carnet class="space-y-5 border border-gray-200 p-4 dark:border-slate-600" @submit.prevent="addMorning">
            <h3 class="font-semibold text-gray-800 dark:text-slate-100">{{ tv('morning.title') }}</h3>
            <fieldset v-for="q in questions" :key="q.key">
              <legend class="mb-2 text-gray-800 dark:text-slate-100">{{ q.label }}</legend>
              <div class="flex flex-wrap gap-2">
                <button v-for="o in q.options" :key="o" type="button" :aria-pressed="morning[q.key] === o" :class="[chip, morning[q.key] === o ? chipOn : chipOff]" @click="morning[q.key] = morning[q.key] === o ? '' : o">
                  <Icon v-if="morning[q.key] === o" name="ph:check-circle-fill" aria-hidden="true" /> {{ tv(`morning.${q.key}Options.${o}`) }}
                </button>
              </div>
            </fieldset>
            <div>
              <label for="bs-note" class="mb-1 block text-gray-800 dark:text-slate-100">{{ tv('morning.note') }} <span class="text-sm text-gray-600 dark:text-slate-300">{{ tv('evening.optional') }}</span></label>
              <textarea id="bs-note" v-model="morning.note" rows="2" maxlength="300" :class="field" />
            </div>
            <button type="submit" :class="primary" :disabled="!morning.rest && !morning.tried && !morning.note.trim()">{{ tv('morning.add') }}</button>
            <p class="text-sm text-gray-600 dark:text-slate-300">{{ tv('morning.skipDays') }}</p>
          </form>
          <p v-else-if="followed && today.noted" role="status" class="text-gray-800 dark:text-slate-100"><Icon name="ph:check-circle-fill" class="mr-1 align-[-2px] text-green-700 dark:text-green-400" aria-hidden="true" />{{ tv('morning.today') }}</p>
          <p v-if="failed" role="alert" class="text-red-700 dark:text-red-300">{{ $t('carnet.error') }}</p>

          <!-- Bilan -->
          <div v-if="followed && today.review" data-carnet class="border border-gray-200 p-4 dark:border-slate-600">
            <h3 class="mb-2 font-semibold text-gray-800 dark:text-slate-100">{{ tv('review.title') }}</h3>
            <p v-if="today.over" class="mb-2" :class="body">{{ tv('review.over') }}</p>
            <p class="mb-3" :class="body">{{ trial.mornings.length ? tv('review.notes') : '' }} {{ tv('review.question') }}</p>
            <div class="flex flex-wrap gap-2"><button v-for="a in ['keep', 'other', 'stop']" :key="a" type="button" :class="secondary" @click="review(a)">{{ tv(`review.${a}`) }}</button></div>
          </div>
          <p v-if="trial.review" role="status" class="text-gray-800 dark:text-slate-100"><Icon name="ph:check-circle-fill" class="mr-1 align-[-2px] text-green-700 dark:text-green-400" aria-hidden="true" />{{ tv('review.title') }}{{ colon }}{{ tv(`review.${trial.review}`) }}</p>
          <p v-if="trial.review || (followed && today.review)" :class="body">{{ tv('review.difficult') }}</p>

          <p v-if="state.available && !followed" :class="body">{{ tv('day.track') }}</p>
          <KeepInNotebook v-model:entry-id="dayId" type="better-sleep" :aside="false" :data="trial" />
          <SheetExport :report="dayReport" file="Mieux-dormir" :labels="exportLabels" />
          <button v-if="!(followed && today.review)" type="button" class="no-print" :class="secondary" @click="other">{{ tv('day.other') }}</button>
        </template>
      </div>

      <!-- En parler -->
      <details v-if="view !== 'evening'" data-lecture class="no-print mt-6 border border-gray-200 p-4 dark:border-slate-600">
        <summary class="cursor-pointer font-medium text-gray-800 dark:text-slate-100">{{ tv('talk.title') }}</summary>
        <dl class="mt-3 space-y-3">
          <div v-for="item in talk" :key="item.when">
            <dt class="font-semibold text-gray-800 dark:text-slate-100">{{ item.when }}</dt>
            <dd :class="body">{{ item.text }}</dd>
          </div>
        </dl>
      </details>
    </div>

    <SleepNight v-if="nightOpen" @close="nightOpen = false" />
  </section>
</template>

<script setup>
import { SLEEP_CHANGES, isUnfinished } from '~/utils/carnet'
import { buildSheet } from '~/utils/sheetExport'
import { localDay, trialToday } from '~/utils/sleepTrial'

// Les réponses restent en mémoire dans la page, sauf si la personne les garde dans son carnet. Rien n'est envoyé.
const { rt, locale } = useI18n()
const { tv, tl } = useVersionText('betterSleep')
const { state, find, update } = useCarnet()

const view = ref('home') // home, evening, day ; la nuit s'ouvre par-dessus
const nightOpen = ref(false)
const title = ref(null)
const failed = ref(false)

const ritual = ref([])
const draft = ref('')
const todo = ref('')
const examples = ref(false)
const eveningId = ref('')

const newTrial = () => ({ kind: 'day', ritual: [], change: '', start: '', mornings: [], review: '' })
const newMorning = () => ({ rest: '', tried: '', note: '' })
const trial = ref(newTrial())
const morning = ref(newMorning())
const dayId = ref('')

// L'écran de nuit s'utilise toujours sans code : une fiche ouverte derrière lui n'est recouverte qu'à sa fermeture
const openedId = useNotebookEntry('better-sleep', (data) => open(openedId.value, data), () => !nightOpen.value && !!(dayId.value || eveningId.value))
function open(id, data) {
  if (data.kind === 'evening') {
    ritual.value = data.ritual
    eveningId.value = id
  } else {
    trial.value = data
    dayId.value = id
  }
  show(data.kind)
}
const copy = (v) => JSON.parse(JSON.stringify(v))
const resume = (e) => open(e.id, copy(e.data))

async function show(name) {
  view.value = name
  failed.value = false
  await nextTick()
  title.value?.focus({ preventScroll: true })
  title.value?.scrollIntoView({ block: 'center' })
}

const mine = computed(() => state.value.entries.filter((e) => e.type === 'better-sleep'))
const ongoing = computed(() => mine.value.find(isUnfinished))
const followed = computed(() => !!find(dayId.value)) // essai gardé dans le carnet : lui seul se suit jour après jour
const today = computed(() => trialToday(trial.value))

function openEvening() {
  // Rituel déjà gardé : on repart de lui
  const last = mine.value.find((e) => e.data.kind === 'evening')
  if (last && !ritual.value.length) resume(last)
  else show('evening')
}
function addItem(item) {
  const clean = item.trim()
  if (clean && !ritual.value.includes(clean) && ritual.value.length < 20) ritual.value.push(clean)
  draft.value = ''
}

function start(change) {
  trial.value = { ...newTrial(), change, start: localDay() }
  show('day')
}
function other() {
  trial.value = newTrial()
  dayId.value = ''
  show('day')
}
/** L'essai est déjà dans le carnet : la note ou le bilan s'y ajoute directement. */
async function save(changes) {
  failed.value = false
  const next = { ...copy(trial.value), ...changes }
  try {
    await update(dayId.value, next)
    trial.value = next
    return true
  } catch {
    failed.value = true
    return false
  }
}
async function addMorning() {
  const { rest, tried, note } = morning.value
  if (await save({ mornings: [...trial.value.mornings, { day: localDay(), rest, tried, note: note.trim() }] })) morning.value = newMorning()
}
async function review(answer) {
  if ((await save({ review: answer })) && answer === 'other') other()
}

const changeName = (c) => tv(`day.cards.${c}.name`)
const goal = (c) => tv(`day.cards.${c}.goal`) // ce que la personne fait : un titre seul (« La sieste ») peut se lire de travers
const colon = computed(() => (locale.value === 'en' ? ': ' : ' : '))
const longDay = (iso) => new Date(`${iso}T12:00`).toLocaleDateString(locale.value === 'en' ? 'en-GB' : 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
const eveningItems = computed(() => tl('evening.items').map((i) => rt(i)))
const talk = computed(() => tl('talk.items').map((i) => ({ when: rt(i.when), text: rt(i.text) })))
const questions = computed(() => [
  { key: 'rest', label: tv('morning.rest'), options: ['rested', 'between', 'tired'] },
  { key: 'tried', label: tv('morning.tried'), options: ['yes', 'some', 'no'] },
])

const exportLabels = computed(() => ({ download: tv('nav.download'), print: tv('nav.print'), error: tv('nav.pdfError') }))
const labels = computed(() => ({ title: tv('pdf.title'), date: tv('pdf.date'), footer: tv('pdf.footer') }))
const eveningReport = computed(() =>
  buildSheet(labels.value, [
    [tv('pdf.ritual'), ritual.value.map((r, i) => `${i + 1}. ${r}`).join('\n')],
    [tv('pdf.todo'), todo.value.trim()],
  ].filter(([, v]) => v)))
const morningLine = (m) =>
  [longDay(m.day), m.rest && tv(`morning.restOptions.${m.rest}`), m.tried && `${tv('morning.tried')} ${tv(`morning.triedOptions.${m.tried}`)}`, m.note].filter(Boolean).join(' · ')
const dayReport = computed(() => {
  const { change, start: from, mornings, review: answer } = trial.value
  return buildSheet(labels.value, [
    [tv('pdf.change'), `${goal(change)}\n${tv(`day.cards.${change}.text`)}\n${tv('day.since', { date: longDay(from) })}`],
    [tv('pdf.mornings'), mornings.map(morningLine).join('\n')],
    [tv('review.title'), answer && tv(`review.${answer}`)],
  ].filter(([, v]) => v))
})

const heading = 'mb-3 text-xl font-semibold text-gray-800 focus:outline-none dark:text-slate-100'
const body = 'leading-relaxed text-gray-700 dark:text-slate-300'
const entry = 'flex items-center gap-4 border border-indigo-700 p-4 text-left text-lg font-medium text-indigo-900 hover:bg-indigo-50 dark:border-indigo-400 dark:text-indigo-100 dark:hover:bg-slate-700'
const field = 'w-full min-w-0 border border-gray-400 bg-white px-3 py-2 text-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-500 dark:bg-slate-900 dark:text-slate-100'
const primary = 'inline-flex items-center gap-2 bg-indigo-700 px-5 py-2.5 font-medium text-white hover:bg-indigo-800 disabled:opacity-50'
const secondary = 'inline-flex items-center gap-2 border border-indigo-700 px-4 py-2 font-medium text-indigo-900 hover:bg-indigo-50 dark:border-indigo-400 dark:text-indigo-200 dark:hover:bg-slate-700'
const chip = 'inline-flex items-center gap-1 border px-3 py-2 text-left'
const chipOn = 'border-indigo-700 bg-indigo-100 text-indigo-900 ring-1 ring-indigo-700 dark:border-indigo-400 dark:bg-indigo-900/60 dark:text-indigo-100 dark:ring-indigo-400'
const chipOff = 'border-gray-400 text-gray-700 hover:border-indigo-700 dark:border-slate-500 dark:text-slate-300'
</script>
