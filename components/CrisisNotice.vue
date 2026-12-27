<template>
  <div
    role="alert"
    class="border-l-4 border-red-600 bg-red-50 p-5 text-gray-800 dark:border-red-500 dark:bg-red-900/20 dark:text-slate-100"
  >
    <p class="mb-2 flex items-center gap-2 text-lg font-semibold">
      <Icon name="ph:heart-fill" class="text-red-600 dark:text-red-400" />
      <span>{{ strong ? t.strongTitle : t.title }}</span>
    </p>
    <p v-if="strong" class="mb-3 leading-relaxed">
      {{ t.strongText }}
    </p>
    <p v-if="tablette" class="mb-3 text-lg font-semibold">{{ tabletteText.crisis }}</p>
    <ul class="space-y-1 leading-relaxed">
      <li v-for="line in country.crisis.support" :key="line.phone">
        <a :href="telHref(line.phone)" :class="link">{{ line.phone }}</a>{{ t.colon }}{{ say(line.name) }}, {{ line.free ? t.free : '' }}{{ t.hours }}
      </li>
      <li>
        <template v-for="(d, i) in country.crisis.danger" :key="d.phone">
          <template v-if="i"> {{ t.or }} </template><a :href="telHref(d.phone)" :class="link">{{ d.phone }}</a><template v-if="d.note"> ({{ d.note }})</template>
        </template>{{ t.colon }}{{ t.emergency }}
      </li>
    </ul>
    <p class="mt-3 text-sm text-gray-700 dark:text-slate-300">{{ t.country(say(country.name)) }}</p>
  </div>
</template>

<script setup>
import { telHref } from '~/data/helpResources'

defineProps({
  // true : message renforcé (réponse à la question 9 du PHQ-9)
  strong: { type: Boolean, default: false },
})

// Les questionnaires n'existent qu'en français, mais ce message doit être compris de tous
const texts = {
  fr: {
    title: 'Besoin d’aide maintenant ?',
    strongTitle: 'Vous n’êtes pas seul(e)',
    strongText:
      'Vous avez indiqué avoir pensé qu’il vaudrait mieux mourir ou envisagé de vous faire du mal. Ces pensées méritent d’être entendues : parlez-en dès que possible à un professionnel de santé ou à une personne de confiance.',
    colon: ' : ',
    free: 'gratuit, ',
    hours: '24 h/24 et 7 j/7.',
    or: 'ou',
    emergency: 'en cas de danger immédiat.',
    country: (name) => `Numéros pour : ${name}. Le pays se change dans les Réglages.`,
  },
  en: {
    title: 'Need help right now?',
    strongTitle: 'You are not alone',
    strongText:
      'You indicated that you have thought you would be better off dead or of hurting yourself. These thoughts deserve to be heard: please talk to a health professional or someone you trust as soon as possible.',
    colon: ' – ',
    free: 'free, ',
    hours: '24/7.',
    or: 'or',
    emergency: 'if you are in immediate danger. In another country, call your local emergency number.',
    country: (name) => `Numbers for: ${name}. You can change the country in Settings.`,
  },
}
const { locale } = useI18n()
const { tablette, tabletteText } = useTablette()
const { country, say } = useCountry()
const link = 'font-semibold text-red-700 underline dark:text-red-300'
const t = computed(() => texts[locale.value] || texts.en)
</script>
