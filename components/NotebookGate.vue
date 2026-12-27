<template>
  <!-- Code demandé à l'ouverture. Les exercices et l'aide restent accessibles sans lui. -->
  <div
    v-if="state.gate"
    ref="gate"
    role="dialog"
    aria-modal="true"
    :aria-label="$t('carnet.unlock.title')"
    data-carnet
    class="fixed inset-0 z-[100] overflow-y-auto bg-white dark:bg-slate-900"
  >
    <div class="mx-auto flex min-h-full max-w-md flex-col justify-center px-5 py-10">
      <div class="mb-6 flex items-center gap-3 text-gray-800 dark:text-slate-100">
        <div class="h-12 w-12"><AATLogo /></div>
        <p class="text-lg font-semibold">{{ $t('header.title') }}</p>
      </div>
      <NotebookOpen />
      <div class="mt-8 border-t border-gray-200 pt-6 dark:border-slate-700">
        <button type="button" class="w-full border border-blue-700 px-5 py-3 font-medium text-blue-800 hover:bg-blue-50 dark:border-blue-400 dark:text-blue-200 dark:hover:bg-slate-800" @click="without">
          {{ $t('carnet.unlock.without') }}
        </button>
        <p class="mt-2 text-sm text-gray-600 dark:text-slate-300">{{ $t('carnet.unlock.withoutText') }}</p>
        <p class="mt-5 border-l-4 border-red-600 pl-3 text-gray-800 dark:text-slate-100">
          {{ $t('carnet.unlock.help', { number: line.phone, details: line.details, danger: dangerText(country, lang) }) }}
          <a :href="telHref(line.phone)" class="mt-1 block py-1 text-lg font-semibold text-red-700 underline dark:text-red-300">{{ line.phone }}</a>
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { crisisLine, dangerText, telHref } from '~/data/helpResources'

const { country, lang } = useCountry()
const line = computed(() => crisisLine(country.value, lang.value))
const { state } = useCarnet()
const gate = ref(null)
const localePath = useLocalePath()

/** Une fiche du carnet est derrière : on quitte la page, et l'écran se retire une fois la fiche partie. */
function without() {
  if (state.value.held) return navigateTo(localePath('/'))
  state.value.gate = false
}
watch(() => state.value.held, (held) => { if (!held) state.value.gate = false })

// Le reste de la page est mis hors d'atteinte du clavier et des lecteurs d'écran
watch(() => state.value.gate, async (on) => {
  if (import.meta.server) return
  await nextTick()
  document.querySelectorAll('[data-derriere]').forEach((e) => {
    e.inert = on
    e.style.visibility = on ? 'hidden' : '' // rien non plus à l'impression
  })
  document.documentElement.style.overflow = on ? 'hidden' : ''
  if (on) gate.value?.querySelector('input')?.focus()
})
// Carnet effacé (code oublié) ou ouvert dans un autre onglet : plus rien à demander
watch(() => state.value.status, (s) => { if (s !== 'locked') state.value.gate = false })
</script>
