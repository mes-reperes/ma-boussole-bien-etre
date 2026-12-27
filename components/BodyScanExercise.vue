<template>
  <section ref="root" class="sektion scroll-offset">
    <div class="mb-8 text-center">
      <Icon name="ph:person-fill" class="mx-auto mb-4 text-6xl text-teal-700 dark:text-teal-400" />
      <h1 class="ptitle">{{ $t('techniques.bodyScan.name') }}</h1>
      <template v-if="state === 'ready'">
        <p class="mx-auto mb-2 max-w-2xl leading-relaxed text-gray-600 dark:text-slate-300">{{ $t('bodyScan.tool.intro') }}</p>
        <p class="mx-auto max-w-2xl leading-relaxed text-gray-600 dark:text-slate-300">{{ $t('bodyScan.tool.freedom') }}</p>
      </template>
    </div>

    <!-- Choix de la voix et de la durée -->
    <div v-if="state === 'ready'" class="mx-auto max-w-2xl space-y-6">
      <div role="group" aria-labelledby="scan-voice">
        <h2 id="scan-voice" class="mb-3 text-lg font-semibold text-gray-800 dark:text-slate-100">{{ $t('bodyScan.tool.voice') }}</h2>
        <div class="space-y-3">
          <div v-for="v in VOICES[locale]" :key="v" class="flex items-stretch gap-2">
            <button type="button" class="flex flex-1 items-center gap-2 border-2 px-4 py-3 text-left" :aria-pressed="voice === v" :class="choice(voice === v)" @click="chooseVoice(v)">
              <Icon :name="voice === v ? 'ph:check-circle-fill' : 'ph:circle'" class="shrink-0 text-xl" aria-hidden="true" />
              <span><span class="block font-semibold">{{ $t(`bodyScan.tool.voices.${v}.name`) }}</span><span class="block text-sm font-normal">{{ $t(`bodyScan.tool.voices.${v}.type`) }}</span></span>
            </button>
            <button
              type="button"
              class="inline-flex items-center gap-2 border border-gray-300 bg-white px-3 text-sm text-gray-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
              :aria-label="`${$t(sample === v ? 'bodyScan.tool.stopListening' : 'bodyScan.tool.listen')} : ${$t(`bodyScan.tool.voices.${v}.name`)}`"
              @click="toggleSample(v)"
            >
              <Icon :name="sample === v ? 'ph:stop-fill' : 'ph:speaker-high-fill'" class="shrink-0" aria-hidden="true" />
              {{ $t(sample === v ? 'bodyScan.tool.stopListening' : 'bodyScan.tool.listen') }}
            </button>
          </div>
        </div>
        <p class="mt-2 text-sm text-gray-600 dark:text-slate-300">{{ $t('bodyScan.tool.synthetic') }}</p>
      </div>

      <div role="group" aria-labelledby="scan-duration">
        <h2 id="scan-duration" class="mb-3 text-lg font-semibold text-gray-800 dark:text-slate-100">{{ $t('bodyScan.tool.duration') }}</h2>
        <div class="grid grid-cols-3 gap-3">
          <button v-for="m in MINUTES" :key="m" type="button" class="flex items-center justify-center gap-1 border-2 px-2 py-3" :aria-pressed="minutes === m" :class="choice(minutes === m)" @click="minutes = m">
            <Icon v-if="minutes === m" name="ph:check-circle-fill" class="shrink-0" aria-hidden="true" />
            {{ $t('bodyScan.tool.minutes', { n: m }) }}
          </button>
        </div>
      </div>

      <div class="text-center">
        <button type="button" class="inline-flex items-center gap-2 bg-teal-700 px-8 py-4 text-lg font-medium text-white hover:bg-teal-800" @click="start">
          <Icon name="ph:play-fill" /> {{ $t('bodyScan.tool.start') }}
        </button>
      </div>
    </div>

    <!-- Séance -->
    <div v-else-if="state === 'running'" class="mx-auto max-w-2xl">
      <div class="flex min-h-[20rem] flex-col border border-gray-200 bg-white p-6 text-center dark:border-slate-600 dark:bg-slate-800">
        <h2 class="mb-4 text-xl font-semibold text-teal-800 dark:text-teal-300">{{ $t(`bodyScan.passages.${step.id}.title`) }}</h2>
        <p class="text-lg leading-relaxed text-gray-800 dark:text-slate-100">{{ $t(`bodyScan.passages.${step.id}.text`) }}</p>
        <p class="mt-auto pt-6 text-sm text-gray-600 dark:text-slate-300" role="status">
          {{ loading ? $t('bodyScan.tool.preparing') : paused ? $t('bodyScan.tool.paused') : silent ? $t('bodyScan.tool.silence') : '' }}&nbsp;
        </p>
      </div>
      <div class="h-1.5 bg-gray-200 dark:bg-slate-700" aria-hidden="true">
        <div class="h-full bg-teal-700 dark:bg-teal-400" :style="{ width: `${100 - (100 * remaining) / total}%` }" />
      </div>
      <p class="mt-3 text-center text-gray-700 dark:text-slate-200"><span class="font-mono">{{ clock }}</span> {{ $t('bodyScan.tool.remaining') }}</p>
      <p v-if="audioError" class="mt-2 text-center text-sm text-gray-700 dark:text-slate-200" role="alert">{{ $t('bodyScan.tool.audioError') }}</p>
      <div class="mt-5 flex flex-wrap justify-center gap-3">
        <button v-if="!loading" type="button" class="inline-flex items-center gap-2 bg-teal-700 px-5 py-3 font-medium text-white hover:bg-teal-800" @click="togglePause">
          <Icon :name="paused ? 'ph:play-fill' : 'ph:pause-fill'" /> {{ $t(paused ? 'bodyScan.tool.resume' : 'bodyScan.tool.pause') }}
        </button>
        <button v-if="!loading && index < session.length - 1" type="button" :class="secondary" @click="skip">
          <Icon name="ph:skip-forward-fill" /> {{ $t('bodyScan.tool.skip') }}
        </button>
        <button type="button" :class="secondary" @click="stop">
          <Icon name="ph:stop-fill" /> {{ $t('bodyScan.tool.stop') }}
        </button>
      </div>
    </div>

    <!-- Fin -->
    <div v-else class="mx-auto max-w-2xl border border-green-200 bg-green-50 p-8 text-center dark:border-green-800 dark:bg-green-900/20">
      <Icon name="ph:check-circle-fill" class="mx-auto mb-4 text-4xl text-green-700 dark:text-green-400" />
      <h2 class="mb-2 text-xl font-semibold text-green-900 dark:text-green-200">{{ $t('bodyScan.tool.doneTitle') }}</h2>
      <p class="mb-6 text-green-900 dark:text-green-200">{{ $t('bodyScan.tool.done') }}</p>
      <button type="button" :class="secondary" @click="state = 'ready'">
        <Icon name="ph:arrow-clockwise" /> {{ $t('bodyScan.tool.again') }}
      </button>
    </div>
  </section>
</template>

<script setup>
import { MINUTES, VOICES, buildSession, soundPath } from '~/data/bodyScan'
import { forgetOldSounds } from '~/data/oldSounds'
import { joinSession, silentBlob } from '~/data/joinAudio'

const { locale } = useI18n()

const root = ref(null)
const state = ref('ready') // ready, running, done
const voice = ref(VOICES[locale.value][0])
const minutes = ref(MINUTES[1])
const sample = ref(null)
const session = ref([])
const total = ref(0)
const loading = ref(false)
const paused = ref(false)
const audioError = ref(false)
const position = ref(0)

// L'étape et le silence se déduisent de la position dans le son de la séance
const index = computed(() => Math.max(0, session.value.findLastIndex((s) => s.start <= position.value + 0.05)))
const step = computed(() => session.value[index.value])
const silent = computed(() => !loading.value && position.value >= step.value?.quiet)
const remaining = computed(() => Math.max(0, total.value - position.value))
const clock = computed(() => {
  const s = Math.ceil(remaining.value)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
})

const choice = (on) =>
  on
    ? 'border-teal-700 bg-teal-50 font-semibold text-teal-900 ring-2 ring-teal-700 dark:border-teal-400 dark:bg-teal-900/60 dark:text-teal-50 dark:ring-teal-400'
    : 'border-gray-200 bg-white text-gray-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200'
const secondary = 'inline-flex items-center gap-2 border border-gray-300 bg-white px-5 py-3 text-gray-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100'

// Un seul lecteur, lancé au toucher (exigé par iOS), et un seul son pour toute la séance : ni minuterie
// ni changement de son, que le téléphone suspendrait écran éteint.
let audio = null
let token = 0
let onEnd = null
let currentUrl = null
let files = new Map()

function player() {
  if (!audio) {
    audio = new Audio()
    audio.addEventListener('ended', () => onEnd?.())
    audio.addEventListener('timeupdate', () => { if (state.value === 'running' && !loading.value) position.value = audio.currentTime })
    // Pause demandée hors de la page : écran verrouillé, casque, appel
    audio.addEventListener('pause', () => { if (state.value === 'running' && !audio.ended && audio.dataset.on) paused.value = true })
    audio.addEventListener('play', () => { paused.value = false })
  }
  return audio
}

async function playBlob(blob, next) {
  const a = player()
  delete a.dataset.on
  if (currentUrl) URL.revokeObjectURL(currentUrl)
  currentUrl = URL.createObjectURL(blob)
  onEnd = next
  a.src = currentUrl
  await a.play()
  a.dataset.on = '1'
}

const LOADING = 90000 // connexion lente : jusqu'à 2 Mo à charger avant de commencer

// Fichier entier (et non lu par morceaux) : le service worker le garde alors pour l'usage hors connexion
function load(v, id) {
  const path = asset(soundPath(locale.value, v, id))
  if (!files.has(path)) {
    files.set(path, fetch(path, { signal: AbortSignal.timeout(LOADING) })
      .then((r) => (r.ok ? r.blob() : null))
      .catch(() => null)
      .then((blob) => { if (!blob) files.delete(path); return blob }))
  }
  return files.get(path)
}

function halt() {
  token++
  loading.value = false
  onEnd = null
  sample.value = null
  if (audio) {
    delete audio.dataset.on
    audio.pause()
  }
}

function chooseVoice(v) {
  if (sample.value && sample.value !== v) halt()
  voice.value = v
}

async function toggleSample(v) {
  const stopping = sample.value === v
  halt()
  if (stopping) return
  const mine = token
  sample.value = v
  const end = () => { if (mine === token) sample.value = null }
  playBlob(silentBlob(LOADING / 1000), () => {}).catch(() => {})
  const blob = await load(v, 'p01')
  if (mine !== token) return
  if (!blob) return halt()
  playBlob(blob, end).catch(end)
}

async function start() {
  halt()
  const mine = token
  const v = voice.value
  const plan = buildSession(locale.value, v, minutes.value)
  session.value = plan.map((s) => ({ ...s, start: Infinity, quiet: Infinity }))
  total.value = minutes.value * 60
  position.value = 0
  paused.value = false
  audioError.value = false
  loading.value = true
  state.value = 'running'
  nextTick(() => root.value?.scrollIntoView({ block: 'start' }))
  // Pendant le chargement, un silence garde le lecteur actif
  playBlob(silentBlob(LOADING / 1000), () => {}).catch(() => {})

  const sounds = {}
  await Promise.all([...new Set(plan.map((s) => s.id))].map(async (id) => {
    const blob = await load(v, id)
    sounds[id] = blob && new Uint8Array(await blob.arrayBuffer())
  }))
  if (mine !== token) return
  const whole = joinSession(plan, sounds)
  session.value = whole.steps
  total.value = whole.total
  audioError.value = whole.missing
  loading.value = false
  // Lecture refusée par le navigateur : la personne peut la lancer avec « Reprendre »
  playBlob(new Blob(whole.parts, { type: 'audio/mpeg' }), finish).catch((e) => {
    if (mine === token && e?.name !== 'AbortError') paused.value = true
  })
}
function skip() {
  position.value = audio.currentTime = session.value[index.value + 1].start
  // Passer une zone pendant une pause relance la lecture
  if (paused.value) audio.play().catch(() => {})
}
function togglePause() {
  if (paused.value) audio.play().catch(() => {})
  else {
    audio.pause()
    paused.value = true
  }
}
function finish() {
  halt()
  state.value = 'done'
}
function stop() {
  halt()
  state.value = 'ready'
}

onMounted(forgetOldSounds)
onBeforeUnmount(() => {
  halt()
  if (currentUrl) URL.revokeObjectURL(currentUrl)
  files = new Map()
})
</script>
