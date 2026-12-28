// Site grand public : « Mieux dormir » et « Petites activités » ne supposent ni suivi, ni hospitalisation.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const CARE = /hôpital|foyer|équipe|soignant|bipolaire|psychose|hospital|supported housing|care team|night staff|health professional|bipolar|psychosis/i
const read = (lang, file) => JSON.parse(readFileSync(new URL(`../i18n/locales/${lang}/${file}.json`, import.meta.url), 'utf8'))

/** Tous les textes, sauf ceux que seule la tablette affiche. */
function texts(value, key = '') {
  if (typeof value === 'string') return key === 'ward' ? [] : [value]
  if (Array.isArray(value)) return value.flatMap((v) => texts(v))
  return value.tablet ? [] : Object.entries(value).flatMap(([k, v]) => texts(v, k))
}

for (const lang of ['fr', 'en']) {
  for (const [file, name] of [['better-sleep', 'betterSleep'], ['small-activities', 'smallActivities']]) {
    test(`${file} (${lang}) : textes adulte et ado pour tout le monde`, () => {
      const tool = read(lang, file)[name]
      const { science, ...screens } = tool
      const shown = texts(file === 'better-sleep' ? tool : { ...screens, bottomLine: science.bottomLine })
      assert.ok(shown.length > 50)
      assert.deepEqual(shown.filter((s) => CARE.test(s)), [])
    })
  }
}
