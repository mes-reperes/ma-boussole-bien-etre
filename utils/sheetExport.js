/**
 * Export PDF d'une fiche (titre, date, sections, pied), généré dans le navigateur
 * (jsPDF chargé à la demande) : aucune donnée n'est envoyée sur internet.
 */
import { savePdf } from './tabletteBridge.js'

const clean = (s) => String(s ?? '').replace(/[’‘]/g, "'").replace(/[“”«»]/g, '"').replace(/\u202f|\u00a0/g, ' ')
const pad = (n) => String(n).padStart(2, '0')

/** Fiche prête à afficher ou à exporter. `sections` : liste de [titre, texte]. */
export function buildSheet(labels, sections, date = new Date()) {
  return {
    title: labels.title,
    date: `${labels.date} ${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`,
    fileDate: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    sections,
    footer: labels.footer,
  }
}

export async function downloadSheetPdf(report, name) {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const M = 18
  const W = 210 - 2 * M
  let y = M
  const text = (s, { size = 10, style = 'normal', color = [40, 40, 40], gap = 1.5 } = {}) => {
    doc.setFont('helvetica', style)
    doc.setFontSize(size)
    doc.setTextColor(...color)
    const lh = size * 0.42
    for (const line of doc.splitTextToSize(clean(s), W)) {
      if (y + lh > 297 - M) {
        doc.addPage()
        y = M
      }
      doc.text(line, M, y)
      y += lh
    }
    y += gap
  }
  text(report.title, { size: 15, style: 'bold', gap: 2 })
  text(report.date, { color: [90, 90, 90], gap: 5 })
  for (const [label, value] of report.sections) {
    text(label, { size: 11, style: 'bold', gap: 1 })
    text(value || '—', { gap: 4 })
  }
  y += 2
  text(report.footer, { size: 8, color: [110, 110, 110] })
  savePdf(doc, `${name}_${report.fileDate}.pdf`)
}
