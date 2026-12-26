<template>
  <!-- Sous l'introduction d'un outil à deux versions : confidentialité, et où choisir la version des textes. -->
  <div class="no-print mx-auto max-w-2xl space-y-1 text-sm text-gray-600 dark:text-slate-300">
    <p><Icon name="ph:lock-simple" class="mr-1 align-[-2px]" aria-hidden="true" />{{ privacy }}</p>
    <p class="mbb-chrome"><NuxtLink :to="localePath('/settings')" class="inline-block py-1 underline">{{ tv('version') }}</NuxtLink></p>
  </div>
</template>

<script setup>
const props = defineProps({ tool: { type: String, required: true } })
const localePath = useLocalePath()
const { tablette } = useTablette()
const { state } = useCarnet()
const { tv } = useVersionText(props.tool)
const mounted = ref(false)
onMounted(() => { mounted.value = true })
// Dans Mon PCC, ou si le navigateur bloque le stockage, il n'y a pas de carnet : le texte ne doit pas en parler
const integrated = computed(() => mounted.value && document.documentElement.hasAttribute('data-integre'))
const privacy = computed(() => tv(tablette ? 'privacyTablet' : integrated.value || state.value.status === 'broken' ? 'privacyNoNotebook' : 'privacy'))
</script>
