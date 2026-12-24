/**
 * Version « tablette » : le site est inclus dans l'application Android verrouillée (dossier tablette/),
 * utilisée par plusieurs personnes à la suite, sans réseau et sans téléphone.
 *
 * Elle est construite avec NUXT_PUBLIC_TABLETTE=true. Sont retirés : partage, installation, liens vers
 * d'autres sites. Questionnaires, PDF et impression sont masqués, sauf si un soignant les active avec son
 * code (voir plugins/tablette.client.js). Le site public n'est pas concerné.
 */
const TEXTS = {
  fr: {
    privacy: "Rien n'est enregistré ni envoyé. Quand vous avez fini, touchez « Terminer et effacer » en haut de l'écran.",
    crisis: 'Parlez-en maintenant à un soignant : il est là pour vous aider.',
    phones: 'Cette tablette ne peut pas téléphoner. Pour appeler un de ces numéros, demandez à un soignant.',
    exports: 'Avant de créer un PDF : il restera sur la tablette jusqu’à ce qu’un soignant le récupère ou l’efface.',
    keepTitle: 'En parler',
    keep: 'Vous pouvez montrer cet écran à un soignant et en parler avec lui. Rien n’est gardé sur la tablette.',
  },
  en: {
    privacy: 'Nothing is stored or sent. When you are done, tap “Finish and erase” at the top of the screen.',
    crisis: 'Talk to a member of the care team now: they are here to help you.',
    phones: 'This tablet cannot make calls. To call one of these numbers, ask a member of the care team.',
    exports: 'Before creating a PDF: it stays on the tablet until a member of the care team collects or erases it.',
    keepTitle: 'Talk about it',
    keep: 'You can show this screen to a member of the care team and talk about it. Nothing is kept on the tablet.',
  },
}

export const useTabletteOptions = () => useState('tablette-options', () => ({ questionnaires: false, exports: false }))

export const isQuestionnaire = (path) => /^(\/en)?\/self-tests(\/|$)/.test(path)

export const useTablette = () => {
  const tablette = String(useRuntimeConfig().public.tablette) === 'true'
  const options = useTabletteOptions()
  // Toujours vrais sur le site public ; sur la tablette, seulement si un soignant les a activés
  const questionnaires = computed(() => !tablette || options.value.questionnaires)
  const exports = computed(() => !tablette || options.value.exports)
  const { locale } = useI18n()
  const tabletteText = computed(() => TEXTS[locale.value] || TEXTS.en)
  return { tablette, tabletteText, questionnaires, exports }
}
