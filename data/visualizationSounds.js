/**
 * Visualisation apaisante : fichier de chaque passage.
 * Les téléphones gardent les sons déjà écoutés : un passage réenregistré prend un nouveau nom. Son numéro de version
 * est dans visualizationVersions.json, lu aussi par scripts/visualization-audio/finaliser.py.
 */
import versions from './visualizationVersions.json' with { type: 'json' }

export function visualizationPath(locale, place, index) {
  const id = `p${String(index + 1).padStart(2, '0')}`
  const version = versions[`${locale}/${place}/${id}`]
  return `/audios/peaceful-visualization/${locale}/${place}/${id}${version ? `-${version}` : ''}.mp3`
}

/** Premier enregistrement ou version précédente d'un passage refait depuis */
export function isReplacedVisualization(url) {
  const [, key, version] = url.match(/\/peaceful-visualization\/(\w+\/\w+\/p\d+)(?:-(\d+))?\.mp3$/) ?? []
  return Boolean(key && versions[key]) && Number(version ?? 1) < versions[key]
}
