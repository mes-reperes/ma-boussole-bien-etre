/**
 * Version « tablette » : le site est inclus dans l'application Android verrouillée (dossier tablette/),
 * utilisée par plusieurs personnes à la suite, sans réseau et sans téléphone.
 *
 * Elle est construite avec NUXT_PUBLIC_TABLETTE=true. Sont retirés : exports PDF, impression, partage,
 * installation, liens vers d'autres sites. Le site public n'est pas concerné.
 */
const TEXTS = {
  fr: {
    privacy: "Rien n'est enregistré ni envoyé. Quand vous avez fini, touchez « Terminer et effacer » en haut de l'écran.",
    crisis: 'Parlez-en maintenant à un soignant : il est là pour vous aider.',
    phones: 'Cette tablette ne peut pas téléphoner. Pour appeler un de ces numéros, demandez à un soignant.',
    keepTitle: 'En parler',
    keep: 'Vous pouvez montrer cet écran à un soignant et en parler avec lui. Rien n’est gardé sur la tablette.',
  },
  en: {
    privacy: 'Nothing is stored or sent. When you are done, tap “Finish and erase” at the top of the screen.',
    crisis: 'Talk to a member of the care team now: they are here to help you.',
    phones: 'This tablet cannot make calls. To call one of these numbers, ask a member of the care team.',
    keepTitle: 'Talk about it',
    keep: 'You can show this screen to a member of the care team and talk about it. Nothing is kept on the tablet.',
  },
}

export const useTablette = () => {
  const tablette = String(useRuntimeConfig().public.tablette) === 'true'
  const { locale } = useI18n()
  const tabletteText = computed(() => TEXTS[locale.value] || TEXTS.en)
  return { tablette, tabletteText }
}
