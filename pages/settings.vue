<template>
  <div class="mybg min-h-screen transition-colors duration-300">
    <main id="main-content" tabindex="-1" class="py-8 pt-12">
      <div class="mx-auto max-w-3xl space-y-6 px-4">
        <header>
          <h1 class="mb-3 text-3xl font-bold text-gray-800 dark:text-slate-100 sm:text-4xl">{{ $t('carnet.settings.title') }}</h1>
          <NuxtLink v-if="state.status === 'open'" :to="localePath('/notebook')" class="inline-flex items-center gap-2 py-1 text-blue-700 underline dark:text-blue-300"><Icon name="ph:arrow-left" aria-hidden="true" /> {{ $t('carnet.back') }}</NuxtLink>
        </header>

        <p v-if="message" role="status" class="border-l-4 border-green-600 bg-green-50 p-3 text-gray-800 dark:bg-green-900/30 dark:text-slate-100">{{ message }}</p>
        <p v-if="error" role="alert" class="border-l-4 border-red-600 bg-red-50 p-3 text-gray-800 dark:bg-red-900/30 dark:text-slate-100">{{ error }}</p>

        <!-- Thème : sans carnet, avec un carnet fermé et sur la tablette aussi -->
        <div :class="card">
          <h2 id="theme-title" :class="heading">{{ $t('carnet.settings.theme.title') }}</h2>
          <div role="group" aria-labelledby="theme-title" aria-describedby="theme-help" class="mb-3 flex flex-wrap gap-3">
            <button v-for="v in ['system', 'light', 'dark']" :key="v" type="button" :aria-pressed="theme === v" :class="[option, theme === v ? chosen : notChosen]" @click="chooseTheme(v)">
              <Icon v-if="theme === v" name="ph:check-circle-fill" aria-hidden="true" /> {{ $t(`carnet.settings.theme.${v}`) }}
            </button>
          </div>
          <p id="theme-help" :class="body">{{ $t('carnet.settings.theme.help') }} <template v-if="tablette">{{ $t('carnet.settings.version.tablet') }}</template></p>
        </div>

        <!-- Version des textes : sans carnet, avec un carnet fermé et sur la tablette aussi -->
        <div :class="card">
          <h2 id="version-title" :class="heading">{{ $t('carnet.settings.version.title') }}</h2>
          <div role="group" aria-labelledby="version-title" aria-describedby="version-help" class="mb-3 flex gap-3">
            <button
              v-for="v in ['adult', 'teen']"
              :key="v"
              type="button"
              :aria-pressed="teen === (v === 'teen')"
              :class="[option, teen === (v === 'teen') ? chosen : notChosen]"
              @click="chooseVersion(v === 'teen')"
            >
              <Icon v-if="teen === (v === 'teen')" name="ph:check-circle-fill" aria-hidden="true" /> {{ $t(`carnet.settings.version.${v}`) }}
            </button>
          </div>
          <p id="version-help" :class="body">{{ $t('carnet.settings.version.help') }} <template v-if="tablette">{{ $t('carnet.settings.version.tablet') }}</template></p>
        </div>

        <!-- Pays des numéros d'aide : sur la tablette aussi -->
        <div :class="card">
          <h2 :class="heading">{{ $t('country.title') }}</h2>
          <CountrySelect label-hidden class="mb-3" />
          <p :class="body">{{ $t('country.help') }} <template v-if="tablette">{{ $t('country.tablet') }}</template></p>
        </div>

        <p v-if="state.status === 'none'" :class="body">{{ $t('carnet.settings.none') }}</p>
        <div v-if="state.available && ['none', 'locked', 'broken'].includes(state.status)" :class="card"><NotebookOpen /></div>

        <template v-if="state.status === 'open'">
          <!-- Code -->
          <div :class="card">
            <h2 :class="heading">{{ $t('carnet.settings.code.title') }}</h2>
            <p :class="body">{{ $t(state.hasCode ? 'carnet.settings.code.on' : 'carnet.settings.code.off') }}</p>
            <form v-if="editingCode" class="mt-4 space-y-3" @submit.prevent="saveCode">
              <div>
                <label for="new-code" :class="label">{{ $t('carnet.settings.code.new') }}</label>
                <input id="new-code" v-model="code" type="password" autocomplete="off" aria-describedby="code-hint" :class="field" />
                <p id="code-hint" class="mt-1 text-sm text-gray-600 dark:text-slate-300">{{ $t('carnet.settings.code.hint') }}</p>
              </div>
              <div>
                <label for="new-code-2" :class="label">{{ $t('carnet.settings.code.again') }}</label>
                <input id="new-code-2" v-model="again" type="password" autocomplete="off" :class="field" />
              </div>
              <p class="border-l-4 border-amber-500 pl-3 text-gray-800 dark:text-slate-100">{{ $t('carnet.settings.code.warning') }}</p>
              <p v-if="codeError" role="alert" class="text-red-700 dark:text-red-300">{{ codeError }}</p>
              <div class="flex gap-3">
                <button type="submit" :class="primary" :disabled="busy">{{ $t('carnet.save') }}</button>
                <button type="button" class="px-3 py-2 text-gray-700 underline dark:text-slate-300" @click="closeCode">{{ $t('carnet.cancel') }}</button>
              </div>
            </form>
            <div v-else class="mt-4 flex flex-wrap items-start gap-3">
              <button type="button" :class="state.hasCode ? secondary : primary" @click="editingCode = true">{{ $t(state.hasCode ? 'carnet.settings.code.change' : 'carnet.settings.code.set') }}</button>
              <template v-if="state.hasCode">
                <button type="button" :class="secondary" @click="lock">{{ $t('carnet.settings.code.lock') }}</button>
                <ConfirmButton :label="$t('carnet.settings.code.remove')" :question="$t('carnet.settings.code.removeAsk')" @confirm="act(() => setCode(null), $t('carnet.settings.code.removed'))" />
              </template>
            </div>
          </div>

          <!-- Historique -->
          <div :class="card">
            <h2 :class="heading">{{ $t('carnet.settings.history.title') }}</h2>
            <label class="mb-2 flex items-center gap-3 py-1 text-gray-800 dark:text-slate-100">
              <input type="checkbox" class="h-5 w-5 accent-blue-700" :checked="state.history" @change="act(() => setHistory($event.target.checked))" /> {{ $t('carnet.settings.history.label') }}
            </label>
            <p :class="body">{{ $t('carnet.settings.history.text') }}</p>
            <ConfirmButton
              v-if="state.entries.some((e) => e.type === 'activity')"
              class="mt-4"
              :label="$t('carnet.settings.history.clear')"
              :question="$t('carnet.settings.history.clearAsk')"
              @confirm="act(clearHistory, $t('carnet.settings.history.cleared'))"
            />
          </div>
        </template>

        <!-- Export et import -->
        <div v-if="['none', 'open'].includes(state.status)" :class="card">
          <h2 :class="heading">{{ $t('carnet.settings.backup.title') }}</h2>
          <p :class="body">{{ $t('carnet.settings.backup.text') }}</p>
          <p v-if="install.isIos && !install.isStandalone" class="mt-3 border-l-4 border-amber-500 pl-3 text-gray-800 dark:text-slate-100">
            {{ $t('carnet.ios') }} <NuxtLink :to="localePath('/install')" class="text-blue-700 underline dark:text-blue-300">{{ $t('carnet.iosLink') }}</NuxtLink>
          </p>

          <form v-if="state.status === 'open'" class="mt-5" @submit.prevent="exportFile">
            <p v-if="state.hasCode" class="mb-3 text-gray-700 dark:text-slate-300">{{ $t('carnet.settings.backup.protected') }}</p>
            <template v-else>
              <label for="file-code" :class="label">{{ $t('carnet.settings.backup.fileCode') }}</label>
              <input id="file-code" v-model="fileCode" type="password" autocomplete="off" :class="field" />
              <template v-if="fileCode">
                <p class="mt-1 text-sm text-gray-600 dark:text-slate-300">{{ $t('carnet.settings.backup.fileCodeHint') }}</p>
                <label for="file-code-2" :class="[label, 'mt-3']">{{ $t('carnet.settings.code.again') }}</label>
                <input id="file-code-2" v-model="fileAgain" type="password" autocomplete="off" :class="field" />
              </template>
              <p v-if="fileError" role="alert" class="mt-2 text-red-700 dark:text-red-300">{{ fileError }}</p>
              <p class="mb-3 mt-1 text-sm text-gray-700 dark:text-slate-300">{{ $t('carnet.settings.backup.plain') }}</p>
            </template>
            <button type="submit" :class="primary" :disabled="busy"><Icon name="ph:download-simple" aria-hidden="true" /> {{ $t('carnet.settings.backup.export') }}</button>
          </form>

          <div class="mt-6 border-t border-gray-200 pt-5 dark:border-slate-600">
            <p class="mb-3 text-gray-700 dark:text-slate-300">{{ $t('carnet.settings.backup.importText') }}</p>
            <form v-if="incoming" @submit.prevent="importNow">
              <label for="import-code" :class="label">{{ $t('carnet.settings.backup.importCode') }}</label>
              <input id="import-code" v-model="importCode" type="password" autocomplete="off" :class="field" />
              <p v-if="importError" role="alert" class="mt-2 text-red-700 dark:text-red-300">{{ importError }}</p>
              <div class="mt-3 flex gap-3">
                <button type="submit" :class="primary" :disabled="busy || !importCode">{{ $t('carnet.settings.backup.importButton') }}</button>
                <button type="button" class="px-3 py-2 text-gray-700 underline dark:text-slate-300" @click="incoming = null">{{ $t('carnet.cancel') }}</button>
              </div>
            </form>
            <label v-else :class="secondary" class="cursor-pointer focus-within:ring-2 focus-within:ring-blue-500">
              <Icon name="ph:upload-simple" aria-hidden="true" /> {{ $t('carnet.settings.backup.import') }}
              <input type="file" accept=".json,application/json" class="sr-only" @change="chooseFile" />
            </label>
          </div>
        </div>

        <!-- Effacer -->
        <div v-if="['open', 'broken'].includes(state.status)" :class="card">
          <h2 :class="heading">{{ $t('carnet.settings.erase.title') }}</h2>
          <p class="mb-4 text-gray-700 dark:text-slate-300">{{ $t('carnet.settings.erase.text') }}</p>
          <ConfirmButton :label="$t('carnet.settings.erase.button')" :question="$t('carnet.settings.erase.ask')" @confirm="act(wipe, $t('carnet.settings.erase.done'))" />
        </div>

        <p><NuxtLink :to="localePath('/privacy')" class="text-blue-700 underline dark:text-blue-300">{{ $t('legalCommon.privacyLink') }}</NuxtLink></p>
      </div>
    </main>
  </div>
</template>

<script setup>
import { MAX_FILE, MIN_CODE, parseEnvelope } from '~/utils/carnet'

const { t } = useI18n()
const localePath = useLocalePath()
const { state, setCode, lock, setHistory, clearHistory, exportText, importEnvelope, wipe } = useCarnet()
const { state: install } = usePwaInstall()
const { tablette } = useTablette()
const { teen, choose: chooseVersion } = useTextVersion()
const { theme, choose: chooseTheme } = useTheme()

useSeoMeta({ title: () => t('carnet.settings.title'), description: () => t('carnet.local') })

const message = ref('')
const error = ref('')
const busy = ref(false)
const editingCode = ref(false)
const code = ref('')
const again = ref('')
const codeError = ref('')
const fileCode = ref('')
const fileAgain = ref('')
const fileError = ref('')
const incoming = ref(null) // fichier chiffré choisi, en attente de son code
const importCode = ref('')
const importError = ref('')

const card = 'border border-gray-200 bg-white p-5 dark:border-slate-600 dark:bg-slate-800 sm:p-6'
const heading = 'mb-2 text-xl font-semibold text-gray-800 dark:text-slate-100'
const body = 'leading-relaxed text-gray-700 dark:text-slate-300'
const option = 'inline-flex items-center gap-2 border px-5 py-2.5 font-medium'
const chosen = 'border-blue-700 bg-blue-100 text-blue-900 ring-2 ring-blue-700 dark:border-blue-400 dark:bg-blue-900/60 dark:text-blue-100 dark:ring-blue-400'
const notChosen = 'border-gray-400 text-gray-700 hover:border-blue-700 dark:border-slate-500 dark:text-slate-300'
const label = 'mb-1 block text-sm font-medium text-gray-700 dark:text-slate-300'
const field = 'w-full border border-gray-400 bg-white px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-500 dark:bg-slate-900 dark:text-slate-100'
const primary = 'inline-flex items-center gap-2 bg-blue-700 px-5 py-2.5 font-medium text-white hover:bg-blue-800 disabled:opacity-60'
const secondary = 'inline-flex items-center gap-2 border border-blue-700 px-4 py-2 font-medium text-blue-800 hover:bg-blue-50 dark:border-blue-400 dark:text-blue-200 dark:hover:bg-slate-700'

async function act(task, success = '') {
  busy.value = true
  message.value = error.value = ''
  try {
    await task()
    message.value = success
    if (success) window.scrollTo({ top: 0, behavior: 'smooth' })
    return true
  } catch {
    error.value = t('carnet.error')
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return false
  } finally {
    busy.value = false
  }
}

function closeCode() {
  editingCode.value = false
  code.value = again.value = codeError.value = ''
}
const codeProblem = (first, second) => (first.length < MIN_CODE ? t('carnet.settings.code.short') : first !== second ? t('carnet.settings.code.different') : '')
async function saveCode() {
  codeError.value = codeProblem(code.value, again.value)
  if (codeError.value) return
  if (await act(() => setCode(code.value), t('carnet.settings.code.done'))) closeCode()
}

function exportFile() {
  fileError.value = fileCode.value ? codeProblem(fileCode.value, fileAgain.value) : ''
  if (fileError.value) return
  return act(async () => {
    const now = new Date()
    const pad = (n) => String(n).padStart(2, '0')
    const url = URL.createObjectURL(new Blob([await exportText(fileCode.value)], { type: 'application/json' }))
    const a = Object.assign(document.createElement('a'), {
      href: url,
      download: `ma-boussole-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`,
    })
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 60000)
    fileCode.value = fileAgain.value = ''
  }, t('carnet.settings.backup.exported'))
}

const importProblem = (e) =>
  t({ code: 'carnet.unlock.wrong', version: 'carnet.settings.backup.version', QuotaExceededError: 'carnet.error' }[e.name === 'QuotaExceededError' ? e.name : e.message] || 'carnet.settings.backup.invalid')

async function bringIn(env, secret) {
  const counts = await importEnvelope(env, secret)
  message.value = t('carnet.settings.backup.imported', counts) + (state.value.hasCode ? '' : ` ${t('carnet.settings.backup.noCode')}`)
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
async function chooseFile(event) {
  const file = event.target.files[0]
  event.target.value = ''
  if (!file) return
  message.value = error.value = importError.value = importCode.value = ''
  try {
    if (file.size > MAX_FILE) throw new Error('invalid')
    const env = parseEnvelope(await file.text())
    if (env.encrypted) incoming.value = env
    else await bringIn(env)
  } catch (e) {
    error.value = importProblem(e)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}
async function importNow() {
  busy.value = true
  importError.value = ''
  try {
    await bringIn(incoming.value, importCode.value)
    incoming.value = null
    importCode.value = ''
  } catch (e) {
    importError.value = importProblem(e)
  } finally {
    busy.value = false
  }
}
</script>
