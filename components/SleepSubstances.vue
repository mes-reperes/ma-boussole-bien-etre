<template>
  <!-- Alcool et cannabis : une information, qu'on ne peut pas choisir comme un essai. -->
  <div data-substances class="border-l-4 border-amber-500 bg-amber-50 p-4 dark:bg-amber-900/20">
    <p class="mb-1 font-semibold text-gray-800 dark:text-slate-100"><Icon name="ph:info" class="mr-1 align-[-2px]" aria-hidden="true" />{{ tv('day.cards.substances.goal') }}</p>
    <p class="leading-relaxed text-gray-700 dark:text-slate-300">{{ tv('day.cards.substances.text') }}</p>
    <!-- Services du pays choisi ; à défaut, ou sur la tablette (sans internet), la page « Trouver de l'aide » -->
    <ul class="mt-2">
      <li v-for="s in services" :key="s.url">
        <a :href="s.url" target="_blank" rel="noopener noreferrer" :class="link">{{ say(s.name) }} <Icon name="ph:arrow-square-out" aria-hidden="true" /></a>
      </li>
      <li v-if="!services.length"><NuxtLink :to="localePath('/resources')" :class="link">{{ tv('night.help') }} <Icon name="ph:arrow-right" aria-hidden="true" /></NuxtLink></li>
    </ul>
  </div>
</template>

<script setup>
const localePath = useLocalePath()
const { tv } = useVersionText('betterSleep')
const { tablette } = useTablette()
const { country, say } = useCountry()
const services = computed(() => (tablette ? [] : country.value.sections.flatMap((s) => s.items).filter((i) => i.substances && i.url)))
const link = 'inline-flex items-center gap-1 py-1.5 font-medium text-blue-700 underline dark:text-blue-300'
</script>
