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
      <li>
        <a href="tel:3114" class="font-semibold text-red-700 underline dark:text-red-300">3114</a>
        {{ t.line3114 }}
      </li>
      <li>
        <a href="tel:15" class="font-semibold text-red-700 underline dark:text-red-300">15</a> (SAMU) {{ t.or }}
        <a href="tel:112" class="font-semibold text-red-700 underline dark:text-red-300">112</a>
        {{ t.emergency }}
      </li>
    </ul>
  </div>
</template>

<script setup>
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
    line3114: ' : numéro national de prévention du suicide, gratuit, 24 h/24 et 7 j/7.',
    or: 'ou',
    emergency: ' : en cas de danger immédiat.',
  },
  en: {
    title: 'Need help right now?',
    strongTitle: 'You are not alone',
    strongText:
      'You indicated that you have thought you would be better off dead or of hurting yourself. These thoughts deserve to be heard: please talk to a health professional or someone you trust as soon as possible.',
    line3114: '– French national suicide prevention line, free, 24/7.',
    or: 'or',
    emergency: '– if you are in immediate danger, in France. Elsewhere, call your local emergency number.',
  },
}
const { locale } = useI18n()
const { tablette, tabletteText } = useTablette()
const t = computed(() => texts[locale.value] || texts.en)
</script>
