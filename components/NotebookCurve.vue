<template>
  <!--
    Courbe du carnet : une seule série, sans moyenne, seuil ni commentaire.
    points : [{ time, value, day, link? }], du plus ancien au plus récent ; maxGap : au-delà, la ligne s'interrompt.
  -->
  <figure>
    <figcaption>
      <p class="font-semibold text-gray-800 dark:text-slate-100">{{ name }}</p>
      <slot />
      <p class="mt-2 text-gray-800 dark:text-slate-100" data-readout>{{ $t('carnet.curve.value', { day: current.day, value: show(current.value) }) }}</p>
    </figcaption>
    <div ref="box" class="mt-2">
      <svg
        :viewBox="`0 0 ${width} ${HEIGHT}`"
        :height="HEIGHT"
        class="block w-full cursor-pointer touch-pan-y"
        role="img"
        :aria-label="$t('carnet.curve.aria', { name, n: points.length, value: show(last.value), day: last.day })"
        @pointerdown="pick"
        @pointermove="pick"
      >
        <g v-for="v in [min, (min + max) / 2, max]" :key="v">
          <line :x1="LEFT" :x2="width - RIGHT" :y1="y(v)" :y2="y(v)" class="stroke-gray-200 dark:stroke-slate-600" />
          <text v-if="Number.isInteger(v)" :x="LEFT - 8" :y="y(v) + 4" text-anchor="end" class="fill-gray-600 text-xs dark:fill-slate-300">{{ v }}</text>
        </g>
        <text :x="LEFT" :y="HEIGHT - 6" class="fill-gray-600 text-xs dark:fill-slate-300">{{ short(start) }}</text>
        <text v-if="end > start" :x="width - RIGHT" :y="HEIGHT - 6" text-anchor="end" class="fill-gray-600 text-xs dark:fill-slate-300">{{ short(end) }}</text>
        <line :x1="x(current.time)" :x2="x(current.time)" :y1="TOP" :y2="HEIGHT - BOTTOM" class="stroke-gray-400 dark:stroke-slate-400" />
        <path :d="line" fill="none" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" class="stroke-blue-700 dark:stroke-blue-400" />
        <circle v-for="p in points" :key="p.time" :cx="x(p.time)" :cy="y(p.value)" :r="radius" class="fill-blue-700 dark:fill-blue-400" />
        <circle :cx="x(current.time)" :cy="y(current.value)" r="6" stroke-width="2" class="fill-blue-700 stroke-white dark:fill-blue-400 dark:stroke-slate-800" />
      </svg>
    </div>
    <details class="mt-2 text-sm text-gray-700 dark:text-slate-300">
      <summary class="cursor-pointer py-1 underline">{{ $t('carnet.curve.table') }}</summary>
      <ul class="mt-2 max-h-64 space-y-1 overflow-y-auto" tabindex="0" :aria-label="name">
        <li v-for="p in [...points].reverse()" :key="p.time">
          {{ $t('carnet.curve.value', { day: p.day, value: show(p.value) }) }}
          <NuxtLink v-if="p.link" :to="p.link" class="ml-2 text-blue-700 underline dark:text-blue-300">{{ $t('carnet.list.open') }}</NuxtLink>
        </li>
      </ul>
    </details>
  </figure>
</template>

<script setup>
import { curvePath } from '~/utils/moodCurve'

const HEIGHT = 180
const TOP = 10
const BOTTOM = 26
const LEFT = 34
const RIGHT = 10

const props = defineProps({
  name: { type: String, required: true },
  points: { type: Array, required: true },
  min: { type: Number, default: 0 },
  max: { type: Number, required: true },
  start: { type: Number, required: true },
  end: { type: Number, required: true },
  unit: { type: String, default: '' },
  maxGap: { type: Number, default: Infinity },
  utc: { type: Boolean, default: false }, // jours seuls (sans heure), comptés en temps universel
})
const { locale } = useI18n()

const box = ref(null)
const width = ref(320)
let observer
onMounted(() => {
  observer = new ResizeObserver(([e]) => { width.value = Math.max(200, Math.round(e.contentRect.width)) })
  observer.observe(box.value)
})
onUnmounted(() => observer?.disconnect())

const last = computed(() => props.points.at(-1))
const picked = ref(null)
const current = computed(() => props.points.find((p) => p.time === picked.value) || last.value)
const show = (v) => `${v} / ${props.max}${props.unit ? ` ${props.unit}` : ''}`

const x = (time) => {
  const room = width.value - LEFT - RIGHT - 12
  return LEFT + 6 + (props.end > props.start ? ((time - props.start) / (props.end - props.start)) * room : room / 2)
}
const y = (v) => TOP + (1 - (v - props.min) / (props.max - props.min)) * (HEIGHT - TOP - BOTTOM)
const line = computed(() => curvePath(props.points, x, y, props.maxGap))
const radius = computed(() => (props.points.length > 120 ? 2 : props.points.length > 40 ? 3 : 4))

// Pas de jour de la semaine ici : seulement un repère au début et à la fin
const short = (time) => new Date(time).toLocaleDateString(locale.value === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'short', year: 'numeric', ...(props.utc && { timeZone: 'UTC' }) })

/** Le point le plus proche du doigt ou de la souris. */
function pick(e) {
  const at = e.clientX - e.currentTarget.getBoundingClientRect().left
  picked.value = props.points.reduce((a, b) => (Math.abs(x(b.time) - at) < Math.abs(x(a.time) - at) ? b : a)).time
}
</script>
