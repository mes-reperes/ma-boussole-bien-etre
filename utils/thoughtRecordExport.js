/** Fiche « Questionner une pensée » : contenu du bilan et du PDF. */
import { buildSheet, downloadSheetPdf } from './sheetExport.js'

/** Sections du rapport, indépendantes de la mise en page. */
export function buildThoughtRecord(record, labels, date = new Date()) {
  const L = labels
  const sections = [
    [L.situation, record.situation],
    [L.emotions, `${record.emotions.join(', ') || '—'} (${L.intensity} ${record.intensityBefore}/100)`],
    [L.thought, `${record.thought || '—'} (${L.belief} ${record.beliefBefore}/100)`],
  ]
  if (record.traps.length) sections.push([L.traps, record.traps.join(', ')])
  sections.push([L.for, record.evidenceFor || '—'], [L.against, record.evidenceAgainst || '—'])
  sections.push([L.alternative, `${record.alternative || '—'} (${L.belief} ${record.beliefAlternative}/100)`])
  if (record.intensityAfter !== null) sections.push([L.outcome, `${record.intensityBefore}/100 -> ${record.intensityAfter}/100`])
  return buildSheet(L, sections, date)
}

export const downloadThoughtRecordPdf = (report) => downloadSheetPdf(report, 'Fiche-pensee')
