import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { MINUTES, VOICES, FRAME_SECONDS, buildSession, joinSession, mp3Frames, silentMp3 } from '../data/bodyScan.js'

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

const mp3 = (lang, voice, id) => new Uint8Array(readFileSync(new URL(`../public/audios/body-scan/${lang}/${voice}/${id}.mp3`, import.meta.url)))

test('chaque son a le format attendu et peut être mis bout à bout', () => {
  for (const lang of ['fr', 'en']) for (const voice of VOICES[lang]) for (const id of Object.keys(durations[lang][voice])) {
    const frames = mp3Frames(mp3(lang, voice, id))
    assert.ok(frames, `${lang}/${voice}/${id}`)
    assert.ok(Math.abs((frames.length / 144) * FRAME_SECONDS - durations[lang][voice][id]) < 0.2, `${lang}/${voice}/${id}`)
  }
})

test('séance : un seul son, étapes dans l’ordre, son absent remplacé par un silence', () => {
  const plan = buildSession('fr', 'elise', 5)
  const sounds = Object.fromEntries(plan.map((s) => [s.id, mp3('fr', 'elise', s.id)]))
  const whole = joinSession(plan, sounds)
  const bytes = whole.parts.reduce((n, p) => n + p.length, 0)
  assert.equal(whole.missing, false)
  assert.ok(Math.abs((bytes / 144) * FRAME_SECONDS - whole.total) < 0.01)
  assert.ok(Math.abs(whole.total - 300) < 10, `${whole.total} s`)
  whole.steps.forEach((s, i) => assert.ok(s.quiet > s.start && (i === 0 || s.start > whole.steps[i - 1].quiet)))
  const holed = joinSession(plan, { ...sounds, p05: null, p07: new Uint8Array(10) })
  assert.equal(holed.missing, true)
  assert.ok(Math.abs(holed.total - whole.total) < 1)
  assert.equal(mp3Frames(silentMp3(1)).length, 42 * 144)
})
