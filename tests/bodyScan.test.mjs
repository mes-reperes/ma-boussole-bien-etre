import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { MINUTES, VOICES, buildSession, soundPath } from '../data/bodyScan.js'
import { joinSession, mp3Frames, silentFrames } from '../data/joinAudio.js'
import { isOldSound } from '../data/oldSounds.js'
import { visualizationPath } from '../data/visualizationSounds.js'

const read = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'))
const durations = read('data/bodyScanDurations.json')

for (const lang of ['fr', 'en']) {
  const { passages, tool } = read(`i18n/locales/${lang}/body-scan.json`).bodyScan
  test(`scan corporel (${lang}) : un son et une durée pour chaque passage et chaque voix`, () => {
    assert.equal(Object.keys(passages).length, 22)
    for (const voice of VOICES[lang]) {
      assert.ok(tool.voices[voice].name && tool.voices[voice].type)
      for (const id of Object.keys(passages)) {
        assert.ok(existsSync(new URL(`../public${soundPath(lang, voice, id)}`, import.meta.url)), `${voice}/${id}`)
        assert.ok(!isOldSound(soundPath(lang, voice, id)))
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

const mp3 = (lang, voice, id) => new Uint8Array(readFileSync(new URL(`../public${soundPath(lang, voice, id)}`, import.meta.url)))

test('chaque son a le format attendu et peut être mis bout à bout', () => {
  for (const lang of ['fr', 'en']) for (const voice of VOICES[lang]) for (const id of Object.keys(durations[lang][voice])) {
    const frames = mp3Frames(mp3(lang, voice, id))
    assert.ok(frames, `${lang}/${voice}/${id}`)
    assert.ok(Math.abs(frames.seconds - durations[lang][voice][id]) < 0.2, `${lang}/${voice}/${id}`)
  }
})

/** Durée du son assemblé, relu d'un bout à l'autre : une trame mal placée arrêterait la lecture */
const wholeSeconds = ({ parts }) => mp3Frames(new Uint8Array(parts.flatMap((p) => [...p]))).seconds

test('séance : un seul son, étapes dans l’ordre, son absent remplacé par un silence', () => {
  const plan = buildSession('fr', 'elise', 5)
  const sounds = Object.fromEntries(plan.map((s) => [s.id, mp3('fr', 'elise', s.id)]))
  const whole = joinSession(plan, sounds)
  assert.equal(whole.missing, false)
  assert.ok(Math.abs(wholeSeconds(whole) - whole.total) < 0.01)
  assert.ok(Math.abs(whole.total - 300) < 10, `${whole.total} s`)
  whole.steps.forEach((s, i) => assert.ok(s.quiet > s.start && (i === 0 || s.start > whole.steps[i - 1].quiet)))
  const holed = joinSession(plan, { ...sounds, p05: null, p07: new Uint8Array(10) })
  assert.equal(holed.missing, true)
  assert.ok(Math.abs(holed.total - whole.total) < 1)
  assert.equal(mp3Frames(silentFrames(1).bytes).bytes.length, 42 * 144)
})

test('visualisation apaisante : les sons de chaque lieu se mettent bout à bout', () => {
  for (const lang of ['fr', 'en']) {
    const { scenes } = read(`i18n/locales/${lang}/peaceful-visualization.json`).peacefulVisualization
    for (const place of Object.keys(scenes)) {
      const plan = scenes[place].guidance.map((_, id) => ({ id, seconds: 8, silence: id < 2 ? 5 : 7.5 }))
      const sounds = plan.map(({ id }) => new Uint8Array(readFileSync(new URL(`../public${visualizationPath(lang, place, id)}`, import.meta.url))))
      plan.forEach(({ id }) => assert.ok(!isOldSound(visualizationPath(lang, place, id))))
      const whole = joinSession(plan, sounds)
      assert.equal(whole.missing, false, `${lang}/${place}`)
      assert.ok(Math.abs(wholeSeconds(whole) - whole.total) < 0.01, `${lang}/${place}`)
      assert.ok(whole.total > 255 && whole.total < 330, `${lang}/${place} : ${Math.round(whole.total)} s`)
    }
  }
})

test('visualisation apaisante : un passage réenregistré change de nom, et l\'ancien son est effacé', () => {
  const path = visualizationPath('fr', 'mountainPeakSunrise', 5)
  assert.match(path, /\/p06-2\.mp3$/)
  assert.ok(isOldSound(path.replace('-2.mp3', '.mp3')))
  assert.ok(!isOldSound(visualizationPath('en', 'mountainPeakSunrise', 5)))
})
