import test from 'node:test'
import assert from 'node:assert/strict'
import { COUNTRIES, crisisLine, dangerText, reportHelp, smsHref, telHref } from '../data/helpResources.js'
import { guessCountry } from '../utils/country.js'

const digits = (s) => s.replace(/\D/g, '')

test('chaque pays : textes dans les deux langues, numéros et adresses valides', () => {
  for (const [code, country] of Object.entries(COUNTRIES)) {
    const both = (v, where) => {
      const list = typeof v === 'string' ? [v] : [v?.fr, v?.en]
      for (const s of list) {
        assert.ok(s?.trim(), `${code} ${where} : texte manquant`)
        if (where !== 'nom') assert.doesNotMatch(s, /Mon PCC|\b(je|mon|moi|I|my)\b|\bj’/i, `${code} ${where} : « vous » attendu`)
      }
    }
    both(country.name, 'nom')
    assert.equal(country.sections[0].id, 'emergency', `${code} : l'urgence en premier`)
    assert.equal(new Set(country.sections.map((s) => s.id)).size, country.sections.length)
    for (const section of country.sections) {
      both(section.title, section.id)
      if (section.intro) both(section.intro, section.id)
      for (const item of section.items) {
        both(item.name, 'nom')
        both(item.description, section.id)
        if (item.hours) both(item.hours, section.id)
        if (item.phone) assert.match(telHref(item.phone), /^tel:\d{2,11}$/)
        if (item.sms) assert.match(smsHref(item.sms), /^sms:\d{3,6}(\?&body=[A-Z]+)?$/)
        if (item.url) assert.match(item.url, /^https:\/\//)
      }
    }
  }
})

test("les numéros des messages d'aide figurent sur la page du pays, les lignes d'écoute étant ouvertes 24 h/24", () => {
  for (const [code, country] of Object.entries(COUNTRIES)) {
    const items = country.sections.flatMap((s) => s.items)
    for (const { phone } of country.crisis.support) {
      const item = items.find((i) => i.phone && digits(i.phone) === digits(phone))
      assert.ok(item, `${code} : ${phone} absent de la page`)
      assert.match(item.hours.fr, /24 h\/24|En tout temps/, `${code} : ${phone}`)
    }
    assert.ok(country.crisis.danger.length)
    const text = JSON.stringify(items)
    for (const { phone } of country.crisis.danger) assert.ok(text.includes(phone), `${code} : ${phone} absent de la page`)
  }
})

test('phrases courtes', () => {
  assert.deepEqual(crisisLine(COUNTRIES.FR, 'fr'), { phone: '3114', details: 'gratuit, 24 h/24' })
  assert.equal(crisisLine(COUNTRIES.CH, 'en').details, '24/7')
  assert.equal(crisisLine(COUNTRIES.INT, 'fr').phone, '112')
  assert.equal(dangerText(COUNTRIES.FR, 'en'), '15 or 112')
  assert.equal(reportHelp(COUNTRIES.FR), 'Numéro national de prévention du suicide : 3114 (gratuit, 24 h/24). Danger immédiat : 15 ou 112.')
  assert.match(reportHelp(COUNTRIES.INT), /112, ou le numéro d’urgence de votre pays\.$/)
})

test("pays déduit de l'appareil", () => {
  const cases = [
    ['Europe/Paris', ['en-GB'], 'FR'],
    ['Indian/Reunion', ['fr-FR'], 'FR'],
    ['Europe/Brussels', ['fr-FR'], 'BE'],
    ['America/Toronto', ['fr-CA'], 'QC'],
    ['America/Toronto', ['en-CA'], 'CA'],
    ['America/Indiana/Indianapolis', ['en-US'], 'US'],
    ['Australia/Perth', ['en-US'], 'AU'],
    ['Africa/Casablanca', ['fr-FR'], 'INT'],
    ['UTC', ['fr-FR'], 'FR'],
    ['UTC', ['fr-CA'], 'QC'],
    ['', ['de', 'fr-CH'], 'CH'],
    ['', ['fr'], 'FR'],
    ['', [], 'INT'],
  ]
  for (const [zone, languages, expected] of cases) assert.equal(guessCountry(zone, languages), expected, `${zone} ${languages}`)
})
