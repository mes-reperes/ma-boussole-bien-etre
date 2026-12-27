<template>
  <div class="min-h-screen bg-gradient-to-br from-indigo-50 via-blue-50 to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-700 py-8 transition-colors duration-300">
    <main id="main-content" tabindex="-1">
      <Breadcrumb duration="5-10 min" />

      <BetterSleepExercise />

      <div class="no-print">
        <section data-lecture>
          <div class="space-y-6 border border-gray-200 bg-white/60 p-6 dark:border-slate-600 dark:bg-slate-800/60">
            <div>
              <SectionHeader icon="ph:brain" color="gray">{{ $t('betterSleep.howItWorks.title') }}</SectionHeader>
              <p class="text-sm leading-relaxed text-gray-700 dark:text-slate-300">{{ $t('betterSleep.howItWorks.description1') }}</p>
            </div>
            <div>
              <SectionHeader icon="ph:info" color="blue">{{ $t('betterSleep.note.title') }}</SectionHeader>
              <p class="text-sm leading-relaxed text-gray-700 dark:text-slate-300">{{ $t('betterSleep.note.text') }}</p>
            </div>
          </div>
        </section>

        <InfoScienceBehind
          i18n-key="betterSleep.science"
          :research-items="[
            { key: 'guideline', icon: 'ph:books' },
            { key: 'disorders', icon: 'ph:brain' },
            { key: 'young', icon: 'ph:student' },
            { key: 'writing', icon: 'ph:pencil-line' },
            { key: 'substances', icon: 'ph:wine' },
            { key: 'depression', icon: 'ph:chart-line' },
            { key: 'alcohol', icon: 'ph:chart-line' }
          ]"
        />

        <InfoTips i18n-key="betterSleep.tips" :tips="['one', 'clock', 'time']" />

        <RelatedTechniques current-technique-id="better-sleep" />
      </div>
    </main>
  </div>
</template>

<script setup>
const { t } = useI18n()

useSeoMeta({
  title: () => t('meta.betterSleep.title'),
  description: () => t('meta.betterSleep.description'),
  ogTitle: () => t('meta.betterSleep.title'),
  ogDescription: () => t('meta.betterSleep.description'),
  ogType: 'website',
  ogSiteName: () => t('header.title'),
  twitterCard: 'summary_large_image',
})
</script>
