/** Tablette : pas de carnet (appareil partagé ; les réglages n’y montrent que la version des textes), et questionnaires seulement si un soignant les a activés. */
export default defineNuxtRouteMiddleware((to, from) => {
  if (import.meta.server || String(useRuntimeConfig().public.tablette) !== 'true') return
  if (/^(\/en)?\/notebook\/?$/.test(to.path)) return navigateTo('/')
  const allowed = useTabletteOptions().value.questionnaires || window.__tablette?.questionnaires
  if (!allowed && isQuestionnaire(to.path)) return to.path === from.path ? undefined : navigateTo('/')
})
