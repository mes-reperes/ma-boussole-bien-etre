import test from 'node:test'
import assert from 'node:assert/strict'
import { getAssessment } from '../data/assessments.js'
import { safeScore } from '../utils/assessmentScoring.js'
import { cleanCarnet, cleanEntry, emptyCarnet, isUnfinished, keyFor, mergeCarnets, newEntry, newKey, open, parseEnvelope, seal } from '../utils/carnet.js'
import { trialToday } from '../utils/sleepTrial.js'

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

test('questionnaire : réponses gardées, score recalculé, réponses inutilisables signalées', () => {
  const answers = [1, 1, 1, 1, 1, 1, 1, 1, 0]
  const entry = newEntry('self-test', { slug: 'phq-9', answers: [...answers], extra: 'x', score: 27 })
  assert.deepEqual(entry.data, { slug: 'phq-9', answers, extra: null })
  assert.equal(safeScore(getAssessment('phq-9'), entry.data.answers).score, 8)
  assert.equal(safeScore(getAssessment('phq-9'), [99, 1]), null)
  assert.equal(safeScore(getAssessment('inconnu'), answers), null)
  // AUDIT : les questions sautées sont gardées vides
  assert.equal(safeScore(getAssessment('audit'), newEntry('self-test', { slug: 'audit', answers: [0, undefined, null, null, null, null, null, null, 0, 0] }).data.answers).score, 0)
})

test('à reprendre : fiche en cours, moment d\'inquiétude à venir', () => {
  assert.ok(isUnfinished(newEntry('thought-record', { step: 3 })))
  assert.ok(!isUnfinished(newEntry('thought-record', { step: 7 })))
  assert.ok(isUnfinished(newEntry('worry-time', { worries: [{ text: 'a' }] })))
  assert.ok(!isUnfinished(newEntry('worry-time', { worries: [{ text: 'a' }], done: true })))
  assert.ok(!isUnfinished(newEntry('note', { text: 'a' })))
})

test('petites activités et sommeil : données nettoyées, essai à reprendre jusqu\'au bilan', () => {
  const activity = (d) => newEntry('small-activities', { activity: 'Je dessine', ...d })
  assert.deepEqual([activity({ moodBefore: 11 }).data.moodBefore, activity({ moodBefore: 0 }).data.moodBefore, activity({ screen: '<b>' }).data.screen], [null, 0, 'activity'])
  assert.ok(isUnfinished(activity({ screen: 'wait' })))
  for (const outcome of ['done', 'partial', 'stopped']) assert.ok(!isUnfinished(activity({ outcome })))

  const sleep = (d) => newEntry('better-sleep', d)
  const trial = sleep({ kind: 'day', change: 'nap', start: '2026-12-01', mornings: [{ day: '2026-12-02', rest: 'x', note: 'a' }, { day: 'hier' }, null] })
  assert.deepEqual(trial.data.mornings, [{ day: '2026-12-02', rest: '', tried: '', note: 'a' }])
  assert.equal(sleep({ kind: 'day', change: 'constructor' }).data.change, '')
  assert.ok(isUnfinished(trial))
  assert.ok(!isUnfinished(sleep({ ...trial.data, review: 'keep' })))
  // Ancien essai « alcool et cannabis » : gardé, mais plus proposé à reprendre
  assert.deepEqual([sleep({ kind: 'day', change: 'substances' }).data.change, isUnfinished(sleep({ kind: 'day', change: 'substances' }))], ['substances', false])
  assert.ok(!isUnfinished(sleep({ kind: 'evening', ritual: ['Je lis'] })))
})

test('essai de sommeil : une note par matin dès le lendemain, bilan après une semaine, deux semaines au plus', () => {
  const trial = { start: '2026-12-25', mornings: [{ day: '2026-12-27' }], review: '' }
  const on = (day) => { const { morning, noted, review, over } = trialToday(trial, day); return [morning, noted, review, over] }
  assert.deepEqual(on('2026-12-25'), [false, false, false, false])
  assert.deepEqual(on('2026-12-26'), [true, false, false, false])
  assert.deepEqual(on('2026-12-27'), [false, true, false, false])
  assert.deepEqual(on('2027-01-01'), [true, false, true, false])
  assert.deepEqual(on('2027-01-08'), [true, false, true, false])
  assert.deepEqual(on('2027-01-09'), [false, false, true, true])
  assert.equal(trialToday({ ...trial, review: 'keep' }, '2027-01-02').morning, false)
})
