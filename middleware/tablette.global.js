/** Tablette : pas d'accès aux questionnaires tant qu'un soignant ne les a pas activés. */
export default defineNuxtRouteMiddleware((to, from) => {
  if (import.meta.server || String(useRuntimeConfig().public.tablette) !== 'true') return
  const allowed = useTabletteOptions().value.questionnaires || window.__tablette?.questionnaires
  if (!allowed && isQuestionnaire(to.path)) return to.path === from.path ? undefined : navigateTo('/')
})
