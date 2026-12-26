import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { FRAME_SECONDS, GROUPS, MINUTES, SOUNDS, buildSound, fileName, isValid } from '../data/natureSounds.js'

const file = (id) => new Uint8Array(readFileSync(new URL(`../public/audios/nature-sounds/${id}.mp3`, import.meta.url)))

test('sons de la nature : chaque son a son texte et un fichier au format attendu', () => {
  for (const lang of ['fr', 'en']) {
    const { sounds } = JSON.parse(readFileSync(new URL(`../i18n/locales/${lang}/nature-sounds.json`, import.meta.url), 'utf8')).natureSounds.tool
    assert.deepEqual(Object.keys(sounds), SOUNDS.map((s) => s.id))
  }
  for (const sound of SOUNDS) {
    assert.ok(GROUPS.includes(sound.group), sound.id)
    for (const name of new Set([fileName(sound, false), fileName(sound, true)])) assert.ok(isValid(file(name)), name)
  }
})

test('sons de la nature : durée exacte, et fin dans la continuité de la boucle', () => {
  const bytes = file('rain')
  for (const minutes of MINUTES) {
    const parts = buildSound(bytes, minutes)
    const frames = parts.reduce((n, p) => n + p.length, 0) / 336
    assert.ok(Math.abs(frames * FRAME_SECONDS - minutes * 60) < 0.001, `${minutes} min`)
    // La fin des MP3 suit la trame 1 800 de la boucle (voir preparer.py)
    assert.equal(parts.at(-2).length / 336, 1800)
  }
})

test('sons de la nature : fichier incomplet ou inattendu refusé', () => {
  assert.equal(buildSound(file('rain').slice(0, -10), 5), null)
  assert.equal(buildSound(new Uint8Array(3200 * 336), 5), null)
})

test('sons de la nature : mouettes et goélands seulement si on les demande', () => {
  const waves = SOUNDS.find((s) => s.id === 'waves')
  assert.equal(fileName(waves, false), 'waves')
  assert.equal(fileName(waves, true), 'waves-gulls')
  assert.equal(fileName(SOUNDS.find((s) => s.id === 'rain'), true), 'rain')
})
