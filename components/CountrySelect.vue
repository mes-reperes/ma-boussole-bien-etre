<template>
  <div>
    <label :for="id" :class="labelHidden ? 'sr-only' : 'mb-1 block font-medium text-gray-800 dark:text-slate-100'">{{ $t('country.label') }}</label>
    <div class="relative max-w-sm">
      <select
        :id="id"
        :value="chosen ? code : ''"
        class="w-full appearance-none border border-gray-400 bg-white py-2.5 pl-3 pr-10 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-500 dark:bg-slate-900 dark:text-slate-100"
        @change="choose($event.target.value)"
      >
        <option value="">{{ $t('country.auto') }}{{ chosen ? '' : $t('country.detected', { country: say(country.name) }) }}</option>
        <option v-for="(c, key) in COUNTRIES" :key="key" :value="key">{{ say(c.name) }}</option>
      </select>
      <Icon name="ph:caret-down" class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-700 dark:text-slate-300" aria-hidden="true" />
    </div>
  </div>
</template>

<script setup>
import { COUNTRIES } from '~/data/helpResources'

// labelHidden : quand un titre visible dit déjà la même chose
defineProps({ labelHidden: { type: Boolean, default: false } })

const id = useId()
const { code, chosen, choose } = useCountryChoice()
const { country, say } = useCountry()
</script>
