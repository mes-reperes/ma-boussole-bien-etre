<template>
  <!-- Suppression en deux temps, sans fenêtre du navigateur -->
  <button v-if="!asking" type="button" :class="[button, compact ? 'px-2 py-1 text-sm' : 'px-4 py-2']" @click="ask">
    <Icon name="ph:trash" aria-hidden="true" /> {{ label }}
  </button>
  <div v-else role="group" :aria-label="question" class="border-l-4 border-red-600 pl-3">
    <p class="mb-2 text-sm text-gray-800 dark:text-slate-100">{{ question }}</p>
    <div class="flex flex-wrap gap-2">
      <button ref="yes" type="button" class="bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800" @click="asking = false; emit('confirm')">{{ $t('carnet.confirm') }}</button>
      <button type="button" class="border border-gray-400 px-4 py-2 text-sm text-gray-800 dark:border-slate-500 dark:text-slate-100" @click="asking = false">{{ $t('carnet.cancel') }}</button>
    </div>
  </div>
</template>

<script setup>
defineProps({ label: { type: String, required: true }, question: { type: String, required: true }, compact: { type: Boolean, default: false } })
const emit = defineEmits(['confirm'])
const asking = ref(false)
const yes = ref(null)
const button = 'inline-flex items-center gap-1 border border-red-700 text-red-700 hover:bg-red-50 dark:border-red-400 dark:text-red-300 dark:hover:bg-slate-700'
async function ask() {
  asking.value = true
  await nextTick()
  yes.value?.focus()
}
</script>
