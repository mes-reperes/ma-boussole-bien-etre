<template>
  <section class="sektion">
    <div class="mb-6 text-center">
      <Icon name="ph:plant-fill" class="mx-auto mb-4 text-6xl text-green-700 dark:text-green-400" />
      <h1 class="ptitle">{{ $t('techniques.smallActivities.name') }}</h1>
      <p class="mx-auto mb-2 max-w-2xl leading-relaxed text-gray-600 dark:text-slate-300">{{ tv('intro') }}</p>
      <ToolNotes tool="smallActivities" />
    </div>

    <div class="mx-auto max-w-3xl border border-green-200 bg-white p-6 dark:border-green-800 dark:bg-slate-800 sm:p-8">
      <template v-if="position > 0">
        <p class="no-print mb-2 text-sm text-gray-600 dark:text-slate-300">{{ tv('nav.stepOf', { n: position, total: path.length }) }}</p>
        <div class="no-print mb-6 h-1.5 w-full bg-gray-200 dark:bg-slate-700">
          <div class="h-1.5 bg-green-700 transition-all duration-300" :style="{ width: (position / path.length) * 100 + '%' }" />
        </div>
      </template>

      <div ref="panel" tabindex="-1" class="focus:outline-none">
        <!-- Accueil -->
        <div v-if="screen === 'start'">
          <h2 :class="heading">{{ tv('modeQuestion') }}</h2>
          <div class="grid gap-3 sm:grid-cols-2">
            <button type="button" :class="primary" @click="begin(false)"><Icon name="ph:play" aria-hidden="true" /> {{ tv('now') }}</button>
            <button type="button" :class="primary" @click="begin(true)"><Icon name="ph:calendar-plus" aria-hidden="true" /> {{ tv('later') }}</button>
          </div>
        </div>

        <!-- 1. Humeur, avant -->
        <MoodScale v-else-if="screen === 'mood'" v-model="r.moodBefore" :label="tv('mood.question')" :low="tv('mood.low')" :high="tv('mood.high')" aria-describedby="sa-mood-help" />

        <!-- 2. Activité -->
        <div v-else-if="screen === 'activity'">
          <h2 :class="heading">{{ tv('activity.question') }}</h2>
          <label for="sa-activity" class="mb-3 block text-gray-600 dark:text-slate-300">{{ tv('activity.help') }}</label>
          <input id="sa-activity" v-model="r.activity" type="text" maxlength="200" :placeholder="tv('activity.placeholder')" :class="field" />

          <div v-if="favourites.length" class="mt-5">
            <h3 class="mb-2 font-semibold text-gray-800 dark:text-slate-100">{{ tv('activity.again') }}</h3>
            <div class="flex flex-wrap gap-2"><button v-for="a in favourites" :key="a" type="button" :aria-pressed="r.activity === a" :class="[chip, r.activity === a ? chipOn : chipOff]" @click="r.activity = a"><Icon v-if="r.activity === a" name="ph:check-circle-fill" aria-hidden="true" /> {{ a }}</button></div>
          </div>

          <button type="button" class="mt-5 inline-flex items-center gap-2 border border-gray-400 px-4 py-2 text-gray-800 dark:border-slate-500 dark:text-slate-100" :aria-expanded="examples" @click="examples = !examples">
            <Icon :name="examples ? 'ph:caret-up' : 'ph:caret-down'" aria-hidden="true" /> {{ tv(examples ? 'activity.hideExamples' : 'activity.examples') }}
          </button>
          <div v-if="examples" class="mt-4 space-y-4" data-exemples>
            <div v-for="family in families" :key="family.name" role="group" :aria-label="family.name">
              <h3 class="mb-2 font-semibold text-gray-800 dark:text-slate-100">{{ family.name }}</h3>
              <div class="flex flex-wrap gap-2">
                <button v-for="a in family.items" :key="a" type="button" :aria-pressed="r.activity === a" :class="[chip, r.activity === a ? chipOn : chipOff]" @click="r.activity = a">
                  <Icon v-if="r.activity === a" name="ph:check-circle-fill" aria-hidden="true" /> {{ a }}
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- 3. Encore plus petit -->
        <div v-else-if="screen === 'smaller'">
          <h2 :class="heading">{{ tv('smaller.question') }}</h2>
          <p :class="quote">{{ r.activity }}</p>
          <div class="flex flex-wrap gap-2">
            <button type="button" :aria-pressed="tooMuch === false" :class="[chip, tooMuch === false ? chipOn : chipOff]" @click="feasible"><Icon v-if="tooMuch === false" name="ph:check-circle-fill" aria-hidden="true" /> {{ tv('smaller.yes') }}</button>
            <button type="button" :aria-pressed="tooMuch === true" :class="[chip, tooMuch === true ? chipOn : chipOff]" @click="tooMuch = true"><Icon v-if="tooMuch === true" name="ph:check-circle-fill" aria-hidden="true" /> {{ tv('smaller.tooMuch') }}</button>
          </div>
          <div v-if="tooMuch" class="mt-5">
            <label for="sa-first" class="mb-1 block font-medium text-gray-800 dark:text-slate-100">{{ tv('smaller.first') }}</label>
            <p id="sa-first-help" class="mb-2 text-sm text-gray-600 dark:text-slate-300">{{ tv('smaller.firstHelp') }}</p>
            <input id="sa-first" v-model="r.first" type="text" maxlength="200" aria-describedby="sa-first-help" :class="field" />
          </div>
        </div>

        <!-- 4. Quand et où -->
        <div v-else-if="screen === 'plan'" class="space-y-5">
          <h2 :class="heading">{{ tv('plan.title') }}</h2>
          <div v-for="f in planFields" :key="f.key">
            <label :for="`sa-${f.key}`" class="mb-1 block font-medium text-gray-800 dark:text-slate-100">{{ f.label }} <span v-if="f.optional" class="text-sm font-normal text-gray-600 dark:text-slate-300">{{ tv('plan.optional') }}</span></label>
            <textarea :id="`sa-${f.key}`" v-model="r[f.key]" rows="2" :maxlength="f.max" :placeholder="f.placeholder" :class="field" />
          </div>
        </div>

        <!-- 5. Je commence -->
        <div v-else-if="screen === 'do'">
          <h2 :class="heading">{{ tv('do.title') }}</h2>
          <p :class="quote">{{ r.first || r.activity }}</p>
          <p class="mb-5 text-gray-700 dark:text-slate-300">{{ tv('do.text') }}</p>
          <div class="flex flex-wrap gap-3"><button v-for="a in answers" :key="a.outcome" type="button" :class="secondary" @click="answer(a.outcome)">{{ a.label }}</button></div>
        </div>

        <!-- Activité prévue : maintenant, ou au retour un autre jour -->
        <div v-else-if="screen === 'wait'">
          <h2 v-if="!returned" :class="heading">{{ tv('wait.title') }}</h2>
          <p v-if="returned && longTime" class="mb-3 text-gray-700 dark:text-slate-300">{{ tv('wait.longTime') }}</p>
          <p class="mb-4 text-gray-700 dark:text-slate-300">{{ returned ? tv('wait.back', { activity: r.activity }) : tv('wait.text') }}</p>
          <div class="mb-5 flex flex-wrap gap-3">
            <button v-for="a in answers" :key="a.outcome" type="button" :class="secondary" @click="answer(a.outcome)">{{ a.label }}</button>
            <template v-if="returned">
              <button type="button" :class="secondary" @click="keptLater = true">{{ tv('wait.keepLater') }}</button>
              <button type="button" :class="secondary" @click="changeActivity">{{ tv('wait.change') }}</button>
            </template>
          </div>
          <div v-if="keptLater" role="status" class="mb-5 border-l-4 border-green-700 pl-3">
            <p class="mb-2 text-gray-800 dark:text-slate-100">{{ tv('wait.keptLater') }}</p>
            <button type="button" class="py-1 text-green-800 underline dark:text-green-300" @click="replan">{{ tv('plan.title') }}</button>
          </div>
          <SheetExport :report="report" file="Petites-activites" :labels="exportLabels" />
        </div>

        <!-- Pas cette fois -->
        <div v-else-if="screen === 'notDone'">
          <h2 :class="heading">{{ tv('do.no') }}</h2>
          <p class="mb-5 text-gray-700 dark:text-slate-300">{{ tv('notDone.text') }}</p>
          <div class="flex flex-wrap gap-3">
            <button type="button" :class="secondary" @click="tooMuch = true; go('smaller')">{{ tv('notDone.smaller') }}</button>
            <button type="button" :class="secondary" @click="replan">{{ tv('notDone.later') }}</button>
            <button type="button" :class="secondary" @click="r.outcome = 'stopped'; go('end')">{{ tv('notDone.stop') }}</button>
          </div>
        </div>

        <!-- 6. Ce que je remarque -->
        <div v-else-if="screen === 'notice'" class="space-y-6">
          <div>
            <h2 :class="heading">{{ tv('notice.title') }}</h2>
            <p class="text-gray-700 dark:text-slate-300">{{ tv('notice.did') }}</p>
          </div>
          <MoodScale v-model="r.moodAfter" :label="tv('notice.question')" :low="tv('mood.low')" :high="tv('mood.high')" />
          <div>
            <label for="sa-learned" class="mb-1 block font-medium text-gray-800 dark:text-slate-100">{{ tv('notice.learned') }}</label>
            <textarea id="sa-learned" v-model="r.learned" rows="3" maxlength="800" :class="field" />
          </div>
          <label class="flex items-start gap-3 text-gray-800 dark:text-slate-100"><input v-model="r.again" type="checkbox" class="mt-1 h-5 w-5 flex-shrink-0 accent-green-800" /> {{ tv('notice.again') }}</label>
        </div>

        <!-- Bilan -->
        <div v-else>
          <h2 :class="heading">{{ tv('end.title') }}</h2>
          <p v-if="message" class="mb-5 border-l-4 border-green-700 bg-green-50 p-3 text-gray-800 dark:bg-green-900/20 dark:text-slate-100">
            {{ tv(`end.${message}`) }}
            <NuxtLink v-if="message === 'down'" :to="localePath('/resources')" class="mt-1 block font-medium text-blue-700 underline dark:text-blue-300">{{ tv('end.help') }}</NuxtLink>
          </p>
          <SheetExport :report="report" file="Petites-activites" :labels="exportLabels" />
          <button type="button" class="no-print mt-4" :class="secondary" @click="restart"><Icon name="ph:arrow-counter-clockwise" aria-hidden="true" /> {{ tv('nav.restart') }}</button>
        </div>
        <p v-if="screen === 'mood'" id="sa-mood-help" class="mt-4 text-sm text-gray-600 dark:text-slate-300">{{ tv('mood.help') }}</p>
      </div>

      <!-- Navigation -->
      <div v-if="screen !== 'start'" class="no-print mt-6 flex items-center justify-between gap-3">
        <button type="button" class="inline-flex items-center gap-2 px-3 py-2 text-gray-700 dark:text-slate-300" @click="back"><Icon name="ph:arrow-left" aria-hidden="true" /> {{ tv('nav.prev') }}</button>
        <button v-if="['mood', 'activity', 'smaller', 'plan', 'notice'].includes(screen)" type="button" :class="primary" :disabled="screen === 'activity' && !r.activity.trim()" @click="next">
          {{ tv(screen === 'mood' && r.moodBefore === null ? 'nav.skip' : screen === 'notice' ? 'nav.finish' : 'nav.next') }} <Icon name="ph:arrow-right" aria-hidden="true" />
        </button>
      </div>

      <KeepInNotebook v-if="r.activity.trim() && !['start', 'mood'].includes(screen)" v-model:entry-id="entryId" type="small-activities" :aside="screen !== 'wait'" :data="{ ...r, screen }" class="mt-6" />

      <!-- Relire mon carnet -->
      <details v-if="past.length && ['start', 'end'].includes(screen)" data-carnet class="no-print mt-6 border border-gray-200 p-4 dark:border-slate-600">
        <summary class="cursor-pointer font-medium text-gray-800 dark:text-slate-100">{{ tv('review.title') }}</summary>
        <p class="my-3 text-gray-700 dark:text-slate-300">{{ tv(past.length < 3 ? 'review.short' : 'review.text') }}</p>
        <ul class="space-y-3">
          <li v-for="e in past.slice(0, 20)" :key="e.id" class="border-l-4 border-green-700 pl-3 text-sm text-gray-700 dark:text-slate-300">
            <p class="break-words font-medium text-gray-800 dark:text-slate-100">{{ day(e.created) }} · {{ e.data.activity }}</p>
            <p v-if="e.data.moodBefore !== null">{{ tv('pdf.before') }}{{ colon }}{{ e.data.moodBefore }}</p>
            <p v-if="e.data.moodAfter !== null">{{ tv('pdf.after') }}{{ colon }}{{ e.data.moodAfter }}</p>
            <p v-if="e.data.learned" class="whitespace-pre-line break-words">{{ e.data.learned }}</p>
          </li>
        </ul>
      </details>
    </div>
  </section>
</template>

<script setup>
import { buildSheet } from '~/utils/sheetExport'

// Les réponses restent en mémoire dans la page, sauf si la personne les garde dans son carnet. Rien n'est envoyé.
const { rt, locale } = useI18n()
const localePath = useLocalePath()
const { tv, tl } = useVersionText('smallActivities')
const { state, find } = useCarnet()
const { tablette } = useTablette()

const blank = () => ({ later: false, activity: '', first: '', plan: '', obstacle: '', support: '', moodBefore: null, moodAfter: null, outcome: '', learned: '', again: false })
const r = reactive(blank())
const screen = ref('start')
const trail = ref([]) // écrans déjà vus, pour « Précédent »
const examples = ref(false)
const tooMuch = ref(null) // réponse à « Est-ce faisable ? »
const returned = ref(false) // fiche rouverte depuis le carnet
const keptLater = ref(false)
const longTime = ref(false)
const panel = ref(null)

const path = computed(() => (r.later ? ['mood', 'activity', 'smaller', 'plan', 'wait', 'notice', 'end'] : ['mood', 'activity', 'smaller', 'do', 'notice', 'end']))
const position = computed(() => path.value.indexOf(screen.value) + 1)

const entryId = useNotebookEntry('small-activities', ({ screen: at, ...data }) => {
  Object.assign(r, data)
  tooMuch.value = r.first ? true : null
  returned.value = ['do', 'wait', 'notDone'].includes(at)
  longTime.value = Date.now() - Date.parse(find(entryId.value).updated) > 14 * 24 * 3600 * 1000
  screen.value = returned.value ? 'wait' : at
})

async function show(name) {
  screen.value = name
  examples.value = keptLater.value = false
  await nextTick()
  panel.value?.focus({ preventScroll: true })
  panel.value?.scrollIntoView({ block: 'center' })
}
function go(name) {
  trail.value.push(screen.value)
  return show(name)
}
const back = () => show(trail.value.pop() || (['activity', 'start'].includes(screen.value) ? 'start' : 'activity'))
function begin(later) {
  r.later = later
  go('mood')
}
function next() {
  if (screen.value === 'smaller' && !tooMuch.value) r.first = ''
  go(path.value[position.value])
}
function feasible() {
  tooMuch.value = false
  r.first = ''
}
function answer(outcome) {
  r.outcome = outcome
  go(outcome ? 'notice' : 'notDone')
}
function replan() {
  r.later = true
  returned.value = false
  go('plan')
}
function changeActivity() {
  Object.assign(r, { activity: '', first: '', plan: '', obstacle: '', support: '' })
  tooMuch.value = null
  returned.value = false
  go('activity')
}
function restart() {
  Object.assign(r, blank())
  tooMuch.value = null
  returned.value = false
  trail.value = []
  entryId.value = ''
  show('start')
}

const answers = computed(() => [{ outcome: 'done', label: tv('do.done') }, { outcome: 'partial', label: tv('do.part') }, { outcome: '', label: tv('do.no') }])
// Exemples « À l'hôpital ou en foyer » : seulement sur la tablette partagée
const families = computed(() => tl('activity.families').filter((f) => tablette || !f.tablet).map((f) => ({ name: rt(f.name), items: f.items.map((i) => rt(i)) })))
const planFields = computed(() => [
  { key: 'plan', label: tv('plan.question'), placeholder: tv('plan.placeholder'), max: 300 },
  { key: 'obstacle', label: tv('plan.obstacle'), placeholder: tv('plan.obstaclePlaceholder'), max: 500, optional: true },
  { key: 'support', label: tv('plan.support'), max: 200, optional: true },
])
const message = computed(() => {
  if (r.outcome === 'stopped') return 'stopped'
  if (r.moodBefore === null || r.moodAfter === null) return ''
  return r.moodAfter > r.moodBefore ? 'up' : r.moodAfter < r.moodBefore ? 'down' : 'same'
})

const kept = computed(() => state.value.entries.filter((e) => e.type === 'small-activities'))
const past = computed(() => kept.value.filter((e) => ['done', 'partial'].includes(e.data.outcome)))
const favourites = computed(() => [...new Set(kept.value.filter((e) => e.data.again).map((e) => e.data.activity))].slice(0, 12))
const day = (iso) => new Date(iso).toLocaleDateString(locale.value === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'long' })

const exportLabels = computed(() => ({ download: tv('nav.download'), print: tv('nav.print'), error: tv('nav.pdfError') }))
const colon = computed(() => (locale.value === 'en' ? ': ' : ' : '))
const LINES = '______________________________' // à remplir à la main, après l'activité
const report = computed(() => {
  const waiting = screen.value === 'wait'
  const outcomes = { done: tv('do.done'), partial: tv('do.part'), stopped: tv('do.no') }
  const sections = [
    ['activity', r.activity],
    ['first', r.first],
    ['plan', r.plan],
    ['obstacle', r.obstacle],
    ['support', r.support],
    ['before', r.moodBefore === null ? '' : String(r.moodBefore)],
    ['outcome', outcomes[r.outcome] || ''],
    ['after', r.moodAfter !== null ? String(r.moodAfter) : waiting ? LINES : ''],
    ['learned', r.learned || (waiting ? LINES : '')],
  ]
  const labels = { title: tv('pdf.title'), date: tv('pdf.date'), footer: tv('pdf.footer') }
  return buildSheet(labels, sections.filter(([, v]) => v).map(([k, v]) => [tv(`pdf.${k}`), v]))
})

const heading = 'mb-3 text-xl font-semibold text-gray-800 dark:text-slate-100'
const quote = 'mb-4 break-words border-l-4 border-green-700 bg-green-50 p-3 text-gray-800 dark:bg-green-900/20 dark:text-slate-100'
const field = 'w-full border border-gray-400 bg-white px-3 py-2 text-gray-800 focus:outline-none focus:ring-2 focus:ring-green-600 dark:border-slate-500 dark:bg-slate-900 dark:text-slate-100'
const primary = 'inline-flex items-center justify-center gap-2 bg-green-800 px-5 py-2.5 font-medium text-white hover:bg-green-900 disabled:opacity-50'
const secondary = 'inline-flex items-center gap-2 border border-green-800 px-4 py-2 font-medium text-green-900 hover:bg-green-50 dark:border-green-400 dark:text-green-200 dark:hover:bg-slate-700'
const chip = 'inline-flex items-center gap-1 border px-3 py-2 text-left'
const chipOn = 'border-green-800 bg-green-100 text-green-900 ring-1 ring-green-800 dark:border-green-400 dark:bg-green-900/60 dark:text-green-100 dark:ring-green-400'
const chipOff = 'border-gray-400 text-gray-700 hover:border-green-700 dark:border-slate-500 dark:text-slate-300'
</script>
