<template>
  <section ref="root" class="sektion scroll-offset">
    <div class="mb-8 text-center">
      <Icon name="ph:waves" class="mx-auto mb-4 text-6xl text-teal-700 dark:text-teal-400" />
      <h1 class="ptitle">{{ $t('techniques.natureSounds.name') }}</h1>
      <template v-if="state === 'ready'">
        <p class="mx-auto mb-2 max-w-2xl leading-relaxed text-gray-600 dark:text-slate-300">{{ $t('natureSounds.tool.intro') }}</p>
        <p class="mx-auto max-w-2xl leading-relaxed text-gray-600 dark:text-slate-300">{{ $t('natureSounds.tool.freedom') }}</p>
      </template>
    </div>

    <div v-if="state !== 'done'" class="mx-auto max-w-2xl space-y-6">
      <!-- Écoute en cours -->
      <div v-if="state === 'running'">
        <div class="border border-gray-200 bg-white p-6 text-center dark:border-slate-600 dark:bg-slate-800">
          <Icon :name="current.icon" class="mx-auto mb-3 text-5xl text-teal-700 dark:text-teal-400" aria-hidden="true" />
          <h2 class="mb-4 text-xl font-semibold text-teal-800 dark:text-teal-300">{{ $t(`natureSounds.tool.sounds.${sound}.name`) }}</h2>
          <p class="text-gray-700 dark:text-slate-200"><span class="font-mono text-3xl">{{ clock }}</span> {{ $t('natureSounds.tool.remaining') }}</p>
          <p class="pt-4 text-sm text-gray-600 dark:text-slate-300" role="status">
            {{ loading ? $t('natureSounds.tool.preparing') : paused ? $t('natureSounds.tool.paused') : '' }}&nbsp;
          </p>
        </div>
        <div class="h-1.5 bg-gray-200 dark:bg-slate-700" aria-hidden="true">
          <div class="h-full bg-teal-700 dark:bg-teal-400" :style="{ width: `${(100 * position) / total}%` }" />
        </div>
        <div class="mt-5 flex flex-wrap justify-center gap-3">
          <button v-if="!loading" type="button" class="inline-flex items-center gap-2 bg-teal-700 px-5 py-3 font-medium text-white hover:bg-teal-800" @click="togglePause">
            <Icon :name="paused ? 'ph:play-fill' : 'ph:pause-fill'" /> {{ $t(paused ? 'natureSounds.tool.resume' : 'natureSounds.tool.pause') }}
          </button>
          <button type="button" :class="secondary" @click="stop">
            <Icon name="ph:stop-fill" /> {{ $t('natureSounds.tool.stop') }}
          </button>
        </div>
      </div>

      <!-- Choix du son, aussi pendant l'écoute -->
      <div role="group" aria-labelledby="nature-sound">
        <h2 id="nature-sound" class="mb-3 text-lg font-semibold text-gray-800 dark:text-slate-100">{{ $t(state === 'running' ? 'natureSounds.tool.change' : 'natureSounds.tool.sound') }}</h2>
        <div class="space-y-2">
          <div v-for="g in GROUPS" :key="g.id">
            <h3>
              <button type="button" class="flex w-full items-center gap-3 border border-gray-200 bg-white px-4 py-3 text-left text-gray-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100" :aria-expanded="open === g.id" :aria-controls="`nature-${g.id}`" @click="open = open === g.id ? null : g.id">
                <Icon :name="g.icon" class="shrink-0 text-2xl text-teal-700 dark:text-teal-400" aria-hidden="true" />
                <span class="min-w-0 flex-1">
                  <span class="block font-semibold">{{ $t(`natureSounds.tool.groups.${g.id}`) }}</span>
                  <span v-if="g === current" class="flex items-center gap-1 text-sm text-teal-800 dark:text-teal-300"><Icon name="ph:check-circle-fill" class="shrink-0" aria-hidden="true" /> {{ $t(`natureSounds.tool.sounds.${sound}.name`) }}</span>
                </span>
                <Icon :name="open === g.id ? 'ph:caret-up' : 'ph:caret-down'" class="shrink-0 text-xl" aria-hidden="true" />
              </button>
            </h3>
            <div v-show="open === g.id" :id="`nature-${g.id}`" class="grid grid-cols-2 gap-2 py-2">
              <button v-for="id in g.sounds" :key="id" type="button" class="flex items-start gap-2 border-2 px-3 py-3 text-left" :aria-pressed="sound === id" :class="choice(sound === id)" @click="chooseSound(id)">
                <span class="min-w-0 flex-1"><span class="block font-semibold leading-snug">{{ $t(`natureSounds.tool.sounds.${id}.name`) }}</span><span class="block text-sm font-normal leading-snug">{{ $t(`natureSounds.tool.sounds.${id}.type`) }}</span></span>
                <Icon v-if="sound === id" name="ph:check-circle-fill" class="mt-0.5 shrink-0 text-xl" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <template v-if="state === 'ready'">
        <div role="group" aria-labelledby="nature-duration">
          <h2 id="nature-duration" class="mb-3 text-lg font-semibold text-gray-800 dark:text-slate-100">{{ $t('natureSounds.tool.duration') }}</h2>
          <div class="grid grid-cols-3 gap-3">
            <button v-for="m in MINUTES" :key="m" type="button" class="flex items-center justify-center gap-1 border-2 px-2 py-3" :aria-pressed="minutes === m" :class="choice(minutes === m)" @click="minutes = m">
              <Icon v-if="minutes === m" name="ph:check-circle-fill" class="shrink-0" aria-hidden="true" />
              {{ $t('natureSounds.tool.minutes', { n: m }) }}
            </button>
          </div>
        </div>
        <div class="text-center">
          <button type="button" class="inline-flex items-center gap-2 bg-teal-700 px-8 py-4 text-lg font-medium text-white hover:bg-teal-800" @click="start">
            <Icon name="ph:play-fill" /> {{ $t('natureSounds.tool.start') }}
          </button>
        </div>
      </template>
      <p v-if="failed" class="text-center text-gray-700 dark:text-slate-200" role="alert">{{ $t('natureSounds.tool.audioError') }}</p>
    </div>

    <!-- Fin -->
    <div v-else class="mx-auto max-w-2xl border border-green-200 bg-green-50 p-8 text-center dark:border-green-800 dark:bg-green-900/20">
      <Icon name="ph:check-circle-fill" class="mx-auto mb-4 text-4xl text-green-700 dark:text-green-400" />
      <h2 class="mb-2 text-xl font-semibold text-green-900 dark:text-green-200">{{ $t('natureSounds.tool.doneTitle') }}</h2>
      <p class="mb-6 text-green-900 dark:text-green-200">{{ $t('natureSounds.tool.done') }}</p>
      <button type="button" :class="secondary" @click="state = 'ready'">
        <Icon name="ph:arrow-clockwise" /> {{ $t('natureSounds.tool.again') }}
      </button>
    </div>
  </section>
</template>

<script setup>
import { silentBlob } from '~/data/joinAudio'
import { GROUPS, MINUTES, buildSound } from '~/data/natureSounds'

const root = ref(null)
const state = ref('ready') // ready, running, done
const sound = ref(GROUPS[0].sounds[0])
const open = ref(GROUPS[0].id) // catégorie dépliée
const minutes = ref(MINUTES[1])
const total = ref(0)
const position = ref(0)
const loading = ref(false)
const paused = ref(false)
const failed = ref(false)

const current = computed(() => GROUPS.find((g) => g.sounds.includes(sound.value)))
const clock = computed(() => {
  const s = Math.ceil(Math.max(0, total.value - position.value))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
})

const choice = (on) =>
  on
    ? 'border-teal-700 bg-teal-50 font-semibold text-teal-900 ring-2 ring-teal-700 dark:border-teal-400 dark:bg-teal-900/60 dark:text-teal-50 dark:ring-teal-400'
    : 'border-gray-200 bg-white text-gray-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200'
const secondary = 'inline-flex items-center gap-2 border border-gray-300 bg-white px-5 py-3 text-gray-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100'

// Un seul lecteur, lancé au toucher (exigé par iOS), et un seul son pour toute l'écoute (voir data/natureSounds.js)
let audio = null
let live = false // le son choisi est en place (et non le silence du chargement)
let token = 0
let currentUrl = null
const LOADING = 60000 // connexion lente : 1 Mo à charger avant de commencer

function player() {
  if (!audio) {
    audio = new Audio()
    audio.addEventListener('ended', () => { if (live) finish() })
    audio.addEventListener('timeupdate', () => { if (live) position.value = audio.currentTime })
    // Pause demandée hors de la page : écran verrouillé, casque, appel
    audio.addEventListener('pause', () => { if (live && !audio.ended) paused.value = true })
    audio.addEventListener('play', () => { paused.value = false })
  }
  return audio
}

function playBlob(blob, from = 0) {
  const a = player()
  if (currentUrl) URL.revokeObjectURL(currentUrl)
  currentUrl = URL.createObjectURL(blob)
  a.src = currentUrl
  if (from) a.currentTime = from
  return a.play()
}

// Fichier entier (et non lu par morceaux) : le service worker le garde alors pour l'usage hors connexion
const load = (id) => fetch(asset(`/audios/nature-sounds/${id}.mp3`), { signal: AbortSignal.timeout(LOADING) })
  .then((r) => (r.ok ? r.arrayBuffer() : null))
  .then((b) => b && new Uint8Array(b))
  .catch(() => null)

function halt() {
  token++
  live = false
  loading.value = false
  audio?.pause()
}

/** Lance le son choisi, à partir de la position en cours */
async function play() {
  halt()
  const mine = token
  failed.value = false
  paused.value = false
  loading.value = true
  // Pendant le chargement, un silence garde le lecteur actif
  playBlob(silentBlob(LOADING / 1000)).catch(() => {})
  const bytes = await load(sound.value)
  if (mine !== token) return
  const parts = bytes && buildSound(bytes, minutes.value, (loop) => new Blob([loop]))
  if (!parts) {
    stop()
    failed.value = true
    return
  }
  loading.value = false
  const playing = playBlob(new Blob(parts, { type: 'audio/mpeg' }), position.value)
  live = true
  // Lecture refusée par le navigateur : la personne peut la lancer avec « Reprendre »
  playing.catch((e) => {
    if (mine === token && e?.name !== 'AbortError') paused.value = true
  })
}

function start() {
  total.value = minutes.value * 60
  position.value = 0
  state.value = 'running'
  nextTick(() => root.value?.scrollIntoView({ block: 'start' }))
  play()
}
function chooseSound(id) {
  if (sound.value === id) return
  sound.value = id
  if (state.value === 'running') play()
}
function togglePause() {
  if (paused.value) audio.play().catch(() => {})
  else audio.pause()
}
function finish() {
  halt()
  state.value = 'done'
}
function stop() {
  halt()
  state.value = 'ready'
}

onBeforeUnmount(() => {
  halt()
  if (currentUrl) URL.revokeObjectURL(currentUrl)
})
</script>
