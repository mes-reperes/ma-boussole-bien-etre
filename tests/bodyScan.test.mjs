import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { MINUTES, VOICES, buildSession, silentWav } from '../data/bodyScan.js'

const read = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'))
const durations = read('data/bodyScanDurations.json')

for (const lang of ['fr', 'en']) {
  const { passages, tool } = read(`i18n/locales/${lang}/body-scan.json`).bodyScan
  test(`scan corporel (${lang}) : un son et une durée pour chaque passage et chaque voix`, () => {
    assert.equal(Object.keys(passages).length, 22)
    for (const voice of VOICES[lang]) {
      assert.ok(tool.voices[voice].name && tool.voices[voice].type)
      for (const id of Object.keys(passages)) {
        assert.ok(existsSync(new URL(`../public/audios/body-scan/${lang}/${voice}/${id}.mp3`, import.meta.url)), `${voice}/${id}`)
        assert.ok(durations[lang][voice][id] > 5, `durée ${voice}/${id}`)
      }
    }
  })
  test(`scan corporel (${lang}) : durée proche de celle choisie`, () => {
    for (const voice of VOICES[lang]) for (const minutes of MINUTES) {
      const steps = buildSession(lang, voice, minutes)
      const total = steps.reduce((s, x) => s + x.seconds + x.silence, 0)
      assert.ok(Math.abs(total / 60 - minutes) <= minutes * 0.15, `${voice} ${minutes} min : ${(total / 60).toFixed(1)}`)
      assert.equal(steps[0].id, 'p01')
      assert.equal(steps.at(-1).id, 'p22')
      assert.ok(steps.every((s) => passages[s.id]))
    }
  })
}

test('silence : son WAV valide de la bonne longueur', () => {
  const wav = silentWav(2)
  assert.equal(new TextDecoder().decode(wav.slice(0, 4)), 'RIFF')
  assert.equal(wav.length, 44 + 16000)
})
