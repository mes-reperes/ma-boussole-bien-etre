<template>
  <!-- « Mon humeur aujourd'hui » : un appui l'enregistre dans le carnet ouvert, une seule valeur par jour. -->
  <div data-mood-today>
    <MoodScale :model-value="value" :label="$t('carnet.mood.title')" :low="$t('carnet.mood.low')" :high="$t('carnet.mood.high')" @update:model-value="save" />
    <p class="mt-3 text-sm text-gray-600 dark:text-slate-300">{{ $t('carnet.mood.help') }}</p>
    <p role="status" class="text-gray-800 dark:text-slate-100" :class="message && 'mt-2'">
      <template v-if="message"><Icon name="ph:check-circle-fill" class="mr-1 align-[-2px] text-green-700 dark:text-green-400" aria-hidden="true" />{{ message }}</template>
    </p>
    <p v-if="failed" role="alert" class="mt-2 text-red-700 dark:text-red-300">{{ $t('carnet.error') }}</p>
    <!-- Toujours affiché, quelle que soit la note : aucun seuil, aucun jugement -->
    <p class="mt-3 text-sm text-gray-700 dark:text-slate-300">
      {{ $t('carnet.mood.hard') }}
      <NuxtLink :to="localePath('/resources')" class="text-blue-700 underline dark:text-blue-300">{{ $t('carnet.mood.hardLink') }}</NuxtLink>
    </p>
  </div>
</template>

<script setup>
import { moodId } from '~/utils/carnet'
import { localDay } from '~/utils/sleepTrial'

const { t } = useI18n()
const localePath = useLocalePath()
const { noteMood, find } = useCarnet()
const today = defineModel('today', { type: String, required: true })
const message = ref('')
const failed = ref(false)
const value = computed(() => find(moodId(today.value))?.data.value ?? null)

// Page restée ouverte depuis la veille : on passe au nouveau jour sans toucher à la note d'hier
const newDay = () => {
  const day = localDay()
  if (day === today.value) return false
  today.value = day
  message.value = ''
  return true
}
onMounted(() => document.addEventListener('visibilitychange', newDay))
onUnmounted(() => document.removeEventListener('visibilitychange', newDay))

async function save(n) {
  // « null » retire la note affichée : si c'était celle d'hier, il n'y a rien à retirer aujourd'hui
  if (newDay() && n === null) return
  failed.value = false
  message.value = ''
  try {
    await noteMood(today.value, n)
    message.value = t(n === null ? 'carnet.mood.removed' : 'carnet.mood.done')
  } catch {
    failed.value = true
  }
}
</script>
