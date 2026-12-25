<template>
  <div class="min-h-screen bg-gradient-to-br from-teal-50 via-cyan-50 to-blue-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-700 py-8 transition-colors duration-300">
    <main id="main-content" tabindex="-1">
      <Breadcrumb duration="5-15 min" />

      <BodyScanExercise />

      <InfoHowItWorks
        i18n-key="bodyScan.howItWorks"
        :paragraphs="['description1', 'description2', 'description3']"
        :items="[
          { key: 'notice', icon: 'ph:eye' },
          { key: 'wander', icon: 'ph:arrows-clockwise' },
          { key: 'choose', icon: 'ph:hand-palm' }
        ]"
        :columns="3"
      />

      <InfoScienceBehind
        i18n-key="bodyScan.science"
        :research-items="[
          { key: 'meta', icon: 'ph:books' }
        ]"
      />

      <InfoWhenAndWhat
        i18n-key="bodyScan"
        :when-section="{
          icon: 'ph:calendar-check',
          color: 'blue',
          items: [
            { icon: 'ph:arrows-clockwise', iconClass: 'text-amber-500' },
            { icon: 'ph:brain', iconClass: 'text-indigo-400' },
            { icon: 'ph:moon-stars', iconClass: 'text-indigo-500' },
            { icon: 'ph:calendar-plus', iconClass: 'text-emerald-500' }
          ]
        }"
        :what-section="{
          icon: 'ph:trend-up',
          color: 'green',
          items: [
            { icon: 'ph:feather', iconClass: 'text-blue-400' },
            { icon: 'ph:arrows-out', iconClass: 'text-green-500' },
            { icon: 'ph:hand-palm', iconClass: 'text-purple-400' },
            { icon: 'ph:sun', iconClass: 'text-yellow-500' }
          ]
        }"
      />

      <InfoTips i18n-key="bodyScan.tips" :tips="['position', 'eyes', 'unpleasant']" />

      <RelatedTechniques current-technique-id="body-scan" />
    </main>
  </div>
</template>

<script setup>
const { t } = useI18n()

useSeoMeta({
  title: () => t('meta.bodyScan.title'),
  description: () => t('meta.bodyScan.description'),
  ogTitle: () => t('meta.bodyScan.title'),
  ogDescription: () => t('meta.bodyScan.description'),
  ogType: 'website',
  ogSiteName: () => t('header.title'),
  twitterCard: 'summary_large_image',
})
</script>
