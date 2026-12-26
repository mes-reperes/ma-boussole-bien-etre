import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { FRAME_SECONDS, GROUPS, MINUTES, buildSound, isValid } from '../data/natureSounds.js'

const SOUNDS = GROUPS.flatMap((g) => g.sounds)
const file = (id) => new Uint8Array(readFileSync(new URL(`../public/audios/nature-sounds/${id}.mp3`, import.meta.url)))

test('sons de la nature : chaque son a son texte et un fichier au format attendu', () => {
  for (const lang of ['fr', 'en']) {
    const { groups, sounds } = JSON.parse(readFileSync(new URL(`../i18n/locales/${lang}/nature-sounds.json`, import.meta.url), 'utf8')).natureSounds.tool
    assert.deepEqual(Object.keys(sounds), SOUNDS)
    assert.deepEqual(Object.keys(groups), GROUPS.map((g) => g.id))
  }
  for (const id of SOUNDS) assert.ok(isValid(file(id)), id)
  // Aucun fichier inutile : tous sont téléchargés pour l'usage hors connexion
  const files = readdirSync(new URL('../public/audios/nature-sounds/', import.meta.url))
  assert.deepEqual(files.sort(), SOUNDS.map((id) => `${id}.mp3`).sort())
})

test('sons de la nature : durée exacte, et fin dans la continuité de la boucle', () => {
  const bytes = file('drizzle')
  for (const minutes of MINUTES) {
    const parts = buildSound(bytes, minutes)
    const frames = parts.reduce((n, p) => n + p.length, 0) / 336
    assert.ok(Math.abs(frames * FRAME_SECONDS - minutes * 60) < 0.001, `${minutes} min`)
    // La fin des MP3 suit la trame 1 800 de la boucle (voir preparer.py)
    assert.equal(parts.at(-2).length / 336, 1800)
  }
})

test('sons de la nature : fichier incomplet ou inattendu refusé', () => {
  assert.equal(buildSound(file('drizzle').slice(0, -10), 5), null)
  assert.equal(buildSound(new Uint8Array(3200 * 336), 5), null)
})
