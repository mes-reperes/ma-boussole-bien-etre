import { COUNTRIES } from '../data/helpResources.js'

// Fuseaux horaires de chaque pays, en début de nom
const ZONES = {
  FR: ['Europe/Paris', 'America/Guadeloupe', 'America/Martinique', 'America/Cayenne', 'America/Marigot', 'America/St_Barthelemy', 'Indian/Reunion', 'Indian/Mayotte'],
  BE: ['Europe/Brussels'],
  CH: ['Europe/Zurich'],
  GB: ['Europe/London', 'Europe/Belfast'],
  IE: ['Europe/Dublin'],
  CA: ['Canada/', ...['Toronto', 'Montreal', 'Vancouver', 'Edmonton', 'Winnipeg', 'Halifax', 'St_Johns', 'Regina', 'Moncton', 'Whitehorse', 'Yellowknife', 'Iqaluit', 'Glace_Bay', 'Goose_Bay', 'Thunder_Bay', 'Dawson', 'Swift_Current', 'Rankin_Inlet', 'Cambridge_Bay', 'Inuvik', 'Blanc-Sablon', 'Fort_Nelson', 'Creston'].map((z) => `America/${z}`)],
  US: ['US/', 'Pacific/Honolulu', ...['New_York', 'Chicago', 'Denver', 'Los_Angeles', 'Phoenix', 'Anchorage', 'Detroit', 'Boise', 'Juneau', 'Indiana', 'Kentucky', 'North_Dakota', 'Menominee', 'Sitka', 'Nome', 'Adak', 'Metlakatla', 'Yakutat'].map((z) => `America/${z}`)],
  AU: ['Australia/'],
  NZ: ['Pacific/Auckland', 'Pacific/Chatham'],
}

/** Pays probable. Un fuseau connu mais absent de la liste donne « Autre pays » : mieux vaut cela qu'un mauvais numéro. */
export function guessCountry(zone, languages) {
  const french = /^fr/i.test(languages[0] || '')
  const quebec = (code, isFrench) => (code === 'CA' && isFrench ? 'QC' : code)
  if (zone && !/^(UTC|GMT|Etc\/)/.test(zone)) {
    const found = Object.keys(ZONES).find((c) => ZONES[c].some((z) => zone.startsWith(z)))
    return quebec(found, french) || 'INT'
  }
  for (const l of languages) {
    const code = quebec(l.split('-')[1]?.toUpperCase(), /^fr/i.test(l))
    if (code && Object.hasOwn(COUNTRIES, code)) return code
  }
  return french ? 'FR' : 'INT'
}
