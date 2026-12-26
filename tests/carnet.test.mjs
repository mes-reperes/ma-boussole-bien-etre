import test from 'node:test'
import assert from 'node:assert/strict'
import { cleanCarnet, cleanEntry, emptyCarnet, isUnfinished, keyFor, mergeCarnets, newEntry, newKey, open, parseEnvelope, seal } from '../utils/carnet.js'

const carnetWith = (...entries) => ({ ...emptyCarnet({ history: true }), entries })

test('export en clair puis import : contenu identique', async () => {
  const carnet = carnetWith(newEntry('note', { text: 'Élodie 🙂' }), newEntry('activity', { tool: 'breathing' }))
  assert.deepEqual(await open(parseEnvelope(await seal(carnet))), carnet)
})

test('avec un code : illisible, ouvert par le bon code seulement', async () => {
  const carnet = carnetWith(newEntry('note', { text: 'secret très privé' }))
  const text = await seal(carnet, await newKey('1234é'))
  assert.ok(!text.includes('secret') && !text.includes('note'))
  const env = parseEnvelope(text)
  assert.deepEqual(await open(env, await keyFor(env, '1234é')), carnet)
  await assert.rejects(async () => open(env, await keyFor(env, '1235')), { message: 'code' })
})

test('fichiers étrangers, abîmés ou plus récents refusés', async () => {
  for (const bad of ['{}', 'null', '[]', '{"app":"ma-boussole"}', 'texte']) assert.throws(() => parseEnvelope(bad))
  const env = JSON.parse(await seal(emptyCarnet()))
  assert.throws(() => parseEnvelope(JSON.stringify({ ...env, format: 2 })), { message: 'version' })
  assert.throws(() => parseEnvelope(JSON.stringify({ ...env, encrypted: true, salt: 'a', iv: 'a', ct: 'a', iterations: 1e12 })))
  await assert.rejects(open({ encrypted: false, carnet: { entries: 'x' } }))
})

test('import : seules les données attendues sont gardées', () => {
  const base = { id: 'abcdefgh', created: '2026-12-26T10:00:00Z' }
  assert.equal(cleanEntry({ ...base, type: 'note', data: { text: 'a', autre: 1 } }).data.autre, undefined)
  assert.equal(cleanEntry({ ...base, id: '../x', type: 'note', data: {} }), null)
  assert.equal(cleanEntry({ ...base, created: 'hier', type: 'note', data: {} }), null)
  const sheet = cleanEntry({ ...base, type: 'thought-record', data: { step: 99, emotions: [{}, 'Peur'], intensityBefore: 'x' } })
  assert.equal(sheet.data.step, 7)
  assert.deepEqual(sheet.data.emotions, ['Peur'])
  assert.equal(sheet.data.intensityBefore, 70)
  // « constructor » n'est pas un type connu ; un type inconnu est gardé sans clé piégée
  const odd = cleanEntry(JSON.parse('{"id":"abcdefgh","created":"2026-12-26T10:00:00Z","type":"constructor","data":{"__proto__":{"x":1},"y":2}}'))
  assert.deepEqual(odd.data, { y: 2 })
  assert.equal(cleanCarnet({ entries: [null, 3, { ...base, type: 'note', data: { text: 'a' } }] }).entries.length, 1)
})

test('fusion : rien ne se perd, la version la plus récente gagne', () => {
  const entry = (id, updated, text) => cleanEntry({ id, type: 'note', created: '2026-12-01T10:00:00Z', updated, data: { text } })
  const mine = carnetWith(entry('commune1', '2026-12-02T10:00:00Z', 'ancien'), entry('amoi0001', '2026-12-02T10:00:00Z', 'à moi'), entry('recente1', '2026-12-09T10:00:00Z', 'récent'))
  const theirs = { settings: { history: false }, entries: [entry('commune1', '2026-12-03T10:00:00Z', 'nouveau'), entry('ajoutee1', '2026-12-03T10:00:00Z', 'ajout'), entry('recente1', '2026-12-03T10:00:00Z', 'vieux')] }
  const { carnet, added, updated } = mergeCarnets(mine, theirs)
  assert.deepEqual([added, updated, carnet.settings.history], [1, 1, true])
  assert.deepEqual(carnet.entries.map((e) => e.data.text).sort(), ['ajout', 'nouveau', 'récent', 'à moi'].sort())
  assert.deepEqual(mergeCarnets(carnet, theirs).added, 0)
})

test('à reprendre : fiche en cours, moment d\'inquiétude à venir', () => {
  assert.ok(isUnfinished(newEntry('thought-record', { step: 3 })))
  assert.ok(!isUnfinished(newEntry('thought-record', { step: 7 })))
  assert.ok(isUnfinished(newEntry('worry-time', { worries: [{ text: 'a' }] })))
  assert.ok(!isUnfinished(newEntry('worry-time', { worries: [{ text: 'a' }], done: true })))
  assert.ok(!isUnfinished(newEntry('note', { text: 'a' })))
})
