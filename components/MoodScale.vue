<template>
  <!-- Repère de 0 à 10, facultatif : rien n'est choisi d'avance, et un deuxième appui retire le choix. -->
  <fieldset>
    <legend class="mb-3 text-xl font-semibold text-gray-800 dark:text-slate-100">{{ label }}</legend>
    <div class="grid grid-cols-6 gap-2 sm:grid-cols-11">
      <button
        v-for="n in 11"
        :key="n"
        type="button"
        :aria-pressed="model === n - 1"
        class="relative border py-3 text-center font-medium"
        :class="model === n - 1 ? 'border-green-800 bg-green-100 text-green-900 ring-2 ring-green-800 dark:border-green-400 dark:bg-green-900/60 dark:text-green-100 dark:ring-green-400' : 'border-gray-400 text-gray-700 hover:bg-gray-50 dark:border-slate-500 dark:text-slate-200 dark:hover:bg-slate-700'"
        @click="model = model === n - 1 ? null : n - 1"
      >
        {{ n - 1 }}<Icon v-if="model === n - 1" name="ph:check-circle-fill" class="absolute right-0.5 top-0.5 text-xs" aria-hidden="true" />
      </button>
    </div>
    <p class="mt-2 flex justify-between text-sm text-gray-600 dark:text-slate-300"><span>{{ low }}</span><span>{{ high }}</span></p>
  </fieldset>
</template>

<script setup>
const model = defineModel({ type: Number, default: null })
defineProps({ label: { type: String, required: true }, low: { type: String, required: true }, high: { type: String, required: true } })
</script>
