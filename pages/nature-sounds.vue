<template>
  <div class="min-h-screen bg-gradient-to-br from-teal-50 via-cyan-50 to-blue-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-700 py-8 transition-colors duration-300">
    <main id="main-content" tabindex="-1">
      <Breadcrumb duration="5-60 min" />

      <NatureSoundsExercise />

      <InfoHowItWorks
        i18n-key="natureSounds.howItWorks"
        :paragraphs="['description1', 'description2', 'description3']"
        :items="[
          { key: 'cover', icon: 'ph:speaker-simple-low' },
          { key: 'anchor', icon: 'ph:anchor-simple' },
          { key: 'place', icon: 'ph:tree' }
        ]"
        :columns="3"
      />

      <InfoScienceBehind
        i18n-key="natureSounds.science"
        :research-items="[
          { key: 'nature', icon: 'ph:tree' },
          { key: 'birds', icon: 'ph:bird' },
          { key: 'sleep', icon: 'ph:moon-stars' }
        ]"
      />

      <InfoWhenAndWhat
        i18n-key="natureSounds"
        :when-section="{
          icon: 'ph:calendar-check',
          color: 'blue',
          items: [
            { icon: 'ph:speaker-high', iconClass: 'text-amber-500' },
            { icon: 'ph:arrows-clockwise', iconClass: 'text-indigo-400' },
            { icon: 'ph:moon-stars', iconClass: 'text-indigo-500' },
            { icon: 'ph:book-open', iconClass: 'text-emerald-500' }
          ]
        }"
        :what-section="{
          icon: 'ph:trend-up',
          color: 'green',
          items: [
            { icon: 'ph:speaker-simple-low', iconClass: 'text-blue-400' },
            { icon: 'ph:feather', iconClass: 'text-green-500' },
            { icon: 'ph:image', iconClass: 'text-purple-400' },
            { icon: 'ph:hand-palm', iconClass: 'text-yellow-500' }
          ]
        }"
      />

      <InfoTips i18n-key="natureSounds.tips" :tips="['volume', 'screen', 'choice']" />

      <RelatedTechniques current-technique-id="nature-sounds" />
    </main>
  </div>
</template>

<script setup>
const { t } = useI18n()

useSeoMeta({
  title: () => t('meta.natureSounds.title'),
  description: () => t('meta.natureSounds.description'),
  ogTitle: () => t('meta.natureSounds.title'),
  ogDescription: () => t('meta.natureSounds.description'),
  ogType: 'website',
  ogSiteName: () => t('header.title'),
  twitterCard: 'summary_large_image',
})
</script>
