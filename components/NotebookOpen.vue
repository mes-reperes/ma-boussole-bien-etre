<template>
  <!-- Créer le carnet, ou l'ouvrir avec son code. -->
  <div data-carnet>
    <p v-if="state.status === 'broken'" role="alert" class="text-gray-700 dark:text-slate-300">{{ $t('carnet.broken') }}</p>

    <form v-else-if="state.status === 'none'" @submit.prevent="start">
      <h2 class="mb-2 text-xl font-semibold text-gray-800 dark:text-slate-100">{{ $t('carnet.create.title') }}</h2>
      <p class="mb-2 text-gray-700 dark:text-slate-300">{{ $t('carnet.local') }}</p>
      <p class="mb-4 text-gray-700 dark:text-slate-300">{{ $t('carnet.create.text') }}</p>
      <label class="mb-4 flex items-start gap-3 text-gray-800 dark:text-slate-100">
        <input v-model="history" type="checkbox" class="mt-1 h-5 w-5 flex-shrink-0 accent-blue-700" />
        <span>{{ $t('carnet.create.history') }}</span>
      </label>
      <p v-if="error" role="alert" class="mb-3 text-red-700 dark:text-red-300">{{ error }}</p>
      <div class="flex flex-wrap items-center gap-3">
        <button type="submit" :class="main" :disabled="busy">{{ $t('carnet.create.button') }}</button>
        <slot />
      </div>
    </form>

    <form v-else-if="state.status === 'locked'" @submit.prevent="unlockIt">
      <h2 class="mb-3 text-xl font-semibold text-gray-800 dark:text-slate-100">{{ $t('carnet.unlock.title') }}</h2>
      <label :for="fieldId" class="mb-1 block text-sm font-medium text-gray-700 dark:text-slate-300">{{ $t('carnet.unlock.label') }}</label>
      <input
        :id="fieldId"
        v-model="code"
        :type="shown ? 'text' : 'password'"
        autocomplete="off"
        autocapitalize="off"
        :aria-invalid="!!error"
        class="w-full border border-gray-400 bg-white px-3 py-3 text-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-500 dark:bg-slate-900 dark:text-slate-100"
      />
      <label class="my-3 flex items-center gap-2 text-sm text-gray-700 dark:text-slate-300">
        <input v-model="shown" type="checkbox" class="h-4 w-4 accent-blue-700" /> {{ $t('carnet.unlock.show') }}
      </label>
      <p v-if="error" role="alert" class="mb-3 text-red-700 dark:text-red-300">{{ error }}</p>
      <div class="flex flex-wrap items-center gap-3">
        <button type="submit" :class="main" :disabled="busy || !code">{{ $t('carnet.unlock.button') }}</button>
        <slot />
      </div>
      <details class="mt-5 text-sm text-gray-700 dark:text-slate-300">
        <summary class="cursor-pointer py-1 underline">{{ $t('carnet.unlock.forgot') }}</summary>
        <p class="my-2">{{ $t('carnet.unlock.forgotText') }}</p>
        <ConfirmButton :label="$t('carnet.unlock.forgotErase')" :question="$t('carnet.settings.erase.ask')" @confirm="wipe" />
      </details>
    </form>
  </div>
</template>

<script setup>
const { t } = useI18n()
const { state, create, unlock, wipe } = useCarnet()
const history = ref(true)
const code = ref('')
const shown = ref(false)
const busy = ref(false)
const error = ref('')
const fieldId = useId()
const main = 'inline-flex items-center gap-2 bg-blue-700 px-5 py-2.5 font-medium text-white hover:bg-blue-800 disabled:opacity-60'

async function run(task, message) {
  busy.value = true
  error.value = ''
  try {
    await task()
  } catch (e) {
    error.value = message(e)
  } finally {
    busy.value = false
  }
}
const start = () => run(() => create({ history: history.value }), () => t('carnet.error'))
const unlockIt = () => run(() => unlock(code.value), (e) => t(e.message === 'code' ? 'carnet.unlock.wrong' : 'carnet.error'))
</script>
