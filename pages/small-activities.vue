<template>
  <div class="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-lime-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-700 py-8 transition-colors duration-300">
    <main id="main-content" tabindex="-1">
      <Breadcrumb duration="5-10 min" />

      <SmallActivitiesExercise />

      <div class="no-print">
        <section data-lecture>
          <div class="space-y-6 border border-gray-200 bg-white/60 p-6 dark:border-slate-600 dark:bg-slate-800/60">
            <div>
              <SectionHeader icon="ph:brain" color="gray">{{ $t('smallActivities.howItWorks.title') }}</SectionHeader>
              <p class="text-sm leading-relaxed text-gray-700 dark:text-slate-300">{{ $t('smallActivities.howItWorks.description1') }}</p>
            </div>
            <div>
              <SectionHeader icon="ph:calendar-check" color="green">{{ $t('smallActivities.when.title') }}</SectionHeader>
              <ul class="list-disc space-y-1 pl-5 text-sm text-gray-700 dark:text-slate-300">
                <li v-for="(item, i) in tm('smallActivities.when.items')" :key="i">{{ rt(item) }}</li>
              </ul>
            </div>
            <div>
              <SectionHeader icon="ph:info" color="blue">{{ $t('smallActivities.note.title') }}</SectionHeader>
              <p class="text-sm leading-relaxed text-gray-700 dark:text-slate-300">{{ $t('smallActivities.note.text') }}</p>
            </div>
          </div>
        </section>

        <InfoScienceBehind
          i18n-key="smallActivities.science"
          :research-items="[
            { key: 'synthesis', icon: 'ph:books' },
            { key: 'cochrane', icon: 'ph:scales' },
            { key: 'teens', icon: 'ph:student' }
          ]"
        />

        <InfoTips i18n-key="smallActivities.tips" :tips="['small', 'mixed', 'repeat']" />

        <RelatedTechniques current-technique-id="small-activities" />
      </div>
    </main>
  </div>
</template>

<script setup>
const { t, tm, rt } = useI18n()

useSeoMeta({
  title: () => t('meta.smallActivities.title'),
  description: () => t('meta.smallActivities.description'),
  ogTitle: () => t('meta.smallActivities.title'),
  ogDescription: () => t('meta.smallActivities.description'),
  ogType: 'website',
  ogSiteName: () => t('header.title'),
  twitterCard: 'summary_large_image',
})
</script>
