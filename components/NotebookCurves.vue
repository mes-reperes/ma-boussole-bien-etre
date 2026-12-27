<template>
  <!-- Courbe de l'humeur et évolution des questionnaires gardés. Rien ne s'affiche avant deux valeurs. -->
  <div v-if="noted > 1" :class="card" data-curve="mood">
    <h2 :class="heading">{{ $t('carnet.curve.mood') }}</h2>
    <div role="group" :aria-label="$t('carnet.curve.period')" class="mb-4 flex flex-wrap gap-2">
      <button
        v-for="n in PERIODS"
        :key="n"
        type="button"
        :aria-pressed="period === n"
        class="inline-flex items-center gap-1 border px-3 py-2 text-sm"
        :class="period === n ? 'border-blue-700 bg-blue-100 font-semibold text-blue-900 ring-1 ring-blue-700 dark:border-blue-400 dark:bg-blue-900/60 dark:text-blue-100 dark:ring-blue-400' : 'border-gray-400 text-gray-700 dark:border-slate-500 dark:text-slate-300'"
        @click="period = n"
      >
        <Icon v-if="period === n" name="ph:check-circle-fill" aria-hidden="true" /> {{ $t(`carnet.curve.p${n}`) }}
      </button>
    </div>
    <NotebookCurve v-if="mood.points.length" :name="$t('carnet.curve.moodShort')" v-bind="mood" :max="10" :max-gap="7 * DAY" utc>
      <p class="text-sm text-gray-600 dark:text-slate-300">{{ $t('carnet.mood.low') }}. {{ $t('carnet.mood.high') }}. {{ $t('carnet.curve.moodHelp') }}</p>
    </NotebookCurve>
    <p v-else class="text-gray-700 dark:text-slate-300">{{ $t('carnet.curve.empty') }}</p>
  </div>

  <div v-if="tests.length" :class="card" data-curve="tests">
    <h2 :class="heading">{{ $t('carnet.curve.tests') }}</h2>
    <p class="mb-5 text-sm text-gray-600 dark:text-slate-300">{{ $t('carnet.curve.testsHelp') }}</p>
    <div class="space-y-8">
      <div v-for="c in tests" :key="c.def.slug" :data-test="c.def.slug">
        <NotebookCurve :name="c.def.title" :points="c.points" :start="c.points[0].time" :end="c.points.at(-1).time" :min="c.def.score.min" :max="c.def.score.max" :unit="c.def.score.unit">
          <!-- Le sens de l'échelle, pas une interprétation du score -->
          <p class="text-sm text-gray-600 dark:text-slate-300">{{ $t(`carnet.curve.sense.${c.def.slug}`) }}</p>
        </NotebookCurve>
        <CrisisNotice v-if="c.support" strong class="mt-4" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { assessments } from '~/data/assessments'
import { DAY, moodPoints, testCurves } from '~/utils/moodCurve'

const PERIODS = [30, 90, 365]
const props = defineProps({ today: { type: String, required: true }, card: { type: String, default: '' }, heading: { type: String, default: '' } })
const { locale } = useI18n()
const localePath = useLocalePath()
const { state } = useCarnet()
const period = ref(30)

const date = (time, options) => new Date(time).toLocaleDateString(locale.value === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric', ...options })
const noted = computed(() => state.value.entries.filter((e) => e.type === 'mood' && e.data.value !== null).length)
const mood = computed(() => {
  const curve = moodPoints(state.value.entries, props.today, period.value)
  return { ...curve, points: curve.points.map((p) => ({ ...p, day: date(p.time, { weekday: 'long', timeZone: 'UTC' }) })) }
})
const tests = computed(() =>
  testCurves(state.value.entries, assessments).map((c) => ({
    ...c,
    points: c.points.map((p) => ({ ...p, day: date(p.time), link: { path: localePath(`/self-tests/${c.def.slug}`), query: { carnet: p.id } } })),
  }))
)
</script>
