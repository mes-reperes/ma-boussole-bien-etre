<template>
  <div class="mybg transition-colors duration-300">
    <main id="main-content" tabindex="-1">
      <div class="pt-20">
        <article class="sektion mx-auto max-w-3xl pb-8 !mb-0 text-gray-700 dark:text-slate-300">
          <h1 class="mb-4 text-3xl font-bold text-gray-800 dark:text-slate-100 sm:text-4xl">{{ $t('install.title') }}</h1>
          <p v-if="state.isStandalone" class="mb-4 font-semibold text-green-700 dark:text-green-300">✓ {{ $t('install.installed') }}</p>
          <p class="mb-8 text-lg leading-relaxed">{{ $t('install.guideIntro') }}</p>

          <button
            v-if="state.canPrompt && !state.isStandalone"
            type="button"
            class="mb-8 bg-pink-600 px-4 py-2 font-medium text-white hover:bg-pink-700"
            @click="install"
          >
            {{ $t('install.title') }}
          </button>

          <!-- L'appareil utilisé s'affiche en premier -->
          <div class="flex flex-col gap-10">
            <section v-for="g in guides" :id="g" :key="g">
              <h2 class="mb-3 text-2xl font-semibold text-gray-800 dark:text-slate-100">{{ $t(`install.${g}.title`) }}</h2>
              <ol class="mb-4 list-decimal space-y-2 pl-6">
                <li v-for="(s, i) in tm(`install.${g}.steps`)" :key="i" class="leading-relaxed">{{ rt(s) }}</li>
              </ol>
              <h3 class="mb-2 font-semibold text-gray-800 dark:text-slate-100">{{ $t(`install.${g}.helpTitle`) }}</h3>
              <ul class="list-disc space-y-1 pl-6">
                <li v-for="(s, i) in tm(`install.${g}.help`)" :key="i" class="leading-relaxed">{{ rt(s) }}</li>
              </ul>
            </section>
          </div>
        </article>
      </div>
    </main>
  </div>
</template>

<script setup>
const { t, tm, rt } = useI18n()
const { state, detect, install } = usePwaInstall()
onMounted(detect)
const guides = computed(() => (state.value.isIos ? ['ios', 'android'] : ['android', 'ios']))

useSeoMeta({
  title: () => t('meta.install.title'),
  description: () => t('meta.install.description'),
})
</script>
