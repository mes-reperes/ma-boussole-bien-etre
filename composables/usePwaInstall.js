/**
 * Installation du site sur l'écran d'accueil (application web).
 * - Android (Chrome, Edge…) : l'autorisation « beforeinstallprompt » est captée dès le chargement
 *   (script dans nuxt.config.ts) ; si elle est là, on propose un bouton « Installer ».
 * - Sinon (événement pas encore reçu, autre navigateur, iPhone) : on affiche les étapes à suivre.
 * Seul un choix « Plus tard » (30 jours) ou « Ne plus proposer » est mémorisé dans le navigateur, jamais de
 * données personnelles. L'installation reste possible depuis le menu et la page /install.
 */
const DISMISS_KEY = 'mbb-install-dismissed-until'
let listening = false

export function usePwaInstall() {
  const state = useState('pwa-install', () => ({
    ready: false,
    canPrompt: false,
    isIos: false,
    isAndroid: false,
    isStandalone: false,
    isMobile: false,
    visible: false,
    asked: false, // ouvert depuis le menu
  }))

  function dismissedRecently() {
    try {
      const until = localStorage.getItem(DISMISS_KEY)
      return until === 'never' || Number(until || 0) > Date.now()
    } catch {
      return false
    }
  }

  function syncPrompt() {
    state.value.canPrompt = !!window.__mbbInstall
  }

  function detect() {
    if (import.meta.server) return
    if (!state.value.ready) {
      const ua = navigator.userAgent || ''
      const isIos = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
      const isAndroid = /Android/i.test(ua)
      const isStandalone =
        window.matchMedia?.('(display-mode: standalone)').matches ||
        window.matchMedia?.('(display-mode: fullscreen)').matches ||
        navigator.standalone === true
      const isMobile = isIos || isAndroid || (window.matchMedia?.('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 900)
      Object.assign(state.value, { ready: true, isIos, isAndroid, isStandalone, isMobile })
      syncPrompt()
      if (isMobile && !isStandalone && !dismissedRecently()) {
        setTimeout(() => {
          // Inutile sur le guide lui-même
          if (!/\/install\/?$/.test(location.pathname)) state.value.visible = true
        }, 2500)
      }
    }
    if (!listening) {
      listening = true
      window.addEventListener('mbb-installable', syncPrompt)
      window.addEventListener('appinstalled', () => {
        window.__mbbInstall = null
        Object.assign(state.value, { canPrompt: false, visible: false, isStandalone: true })
      })
    }
  }

  async function install() {
    const e = window.__mbbInstall
    if (!e) return
    e.prompt()
    await e.userChoice.catch(() => null)
    window.__mbbInstall = null
    state.value.canPrompt = false
    state.value.visible = false
  }

  function hide() {
    Object.assign(state.value, { visible: false, asked: false })
  }

  function remember(value) {
    hide()
    try {
      // « Plus tard » ou la croix, depuis le menu, n'annule pas « Ne plus proposer »
      if (localStorage.getItem(DISMISS_KEY) !== 'never') localStorage.setItem(DISMISS_KEY, value)
    } catch {
      /* navigation privée : on ignore */
    }
  }
  const dismiss = () => remember(String(Date.now() + 30 * 24 * 3600 * 1000))
  const never = () => remember('never')

  function open() {
    syncPrompt()
    Object.assign(state.value, { visible: true, asked: true })
  }

  // Proposé sur tout smartphone ou tablette, tant que le site n'est pas déjà installé
  const available = computed(() => state.value.ready && state.value.isMobile && !state.value.isStandalone)

  return { state, detect, install, dismiss, hide, never, open, available }
}
