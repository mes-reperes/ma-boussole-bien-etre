<template>
  <!-- Résumé d'une fiche, avec PDF et impression (absents de la tablette partagée tant qu'un soignant ne les active pas). -->
  <div>
    <dl class="space-y-3 border border-gray-200 p-4 text-sm dark:border-slate-600">
      <div v-for="[label, value] in report.sections" :key="label">
        <dt class="font-semibold text-gray-800 dark:text-slate-100">{{ label }}</dt>
        <dd class="whitespace-pre-line break-words text-gray-700 dark:text-slate-300">{{ value }}</dd>
      </div>
    </dl>
    <div v-if="exports" class="no-print mt-4 flex flex-wrap gap-3">
      <button type="button" :class="button" :disabled="exporting" @click="download"><Icon name="ph:file-pdf" aria-hidden="true" /> {{ labels.download }}</button>
      <button type="button" :class="button" @click="printPageOrTablet"><Icon name="ph:printer" aria-hidden="true" /> {{ labels.print }}</button>
    </div>
    <p v-if="tablette && exports" class="no-print mt-3 text-sm text-gray-600 dark:text-slate-300">{{ tabletteText.exports }}</p>
    <p v-if="failed" role="alert" class="mt-3 text-sm text-red-700 dark:text-red-300">{{ labels.error }}</p>
  </div>
</template>

<script setup>
import { downloadSheetPdf } from '~/utils/sheetExport'
import { printPageOrTablet } from '~/utils/tabletteBridge'

const props = defineProps({
  report: { type: Object, required: true },
  file: { type: String, required: true },
  labels: { type: Object, required: true }, // download, print, error
})
const { tablette, tabletteText, exports } = useTablette()
const exporting = ref(false)
const failed = ref(false)
const button = 'inline-flex items-center gap-2 border border-gray-400 px-4 py-2 text-gray-800 hover:bg-gray-50 disabled:opacity-60 dark:border-slate-500 dark:text-slate-100 dark:hover:bg-slate-700'

async function download() {
  exporting.value = true
  failed.value = false
  try {
    await downloadSheetPdf(props.report, props.file)
  } catch (e) {
    console.error(e)
    failed.value = true
  } finally {
    exporting.value = false
  }
}
</script>

<style>
@media print {
  header,
  footer.app-footer,
  .no-print {
    display: none !important;
  }
}
</style>
