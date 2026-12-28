import { isReplacedVisualization } from './visualizationSounds.js'

/**
 * Anciens enregistrements, remplacés sous un autre nom : libérer leur place sur le téléphone.
 * Le cache « mbb-audios » garde les sons déjà écoutés et n'est jamais vidé autrement.
 */
const OLD = [
  /\/peaceful-visualization\/\w+\/\w+\/\d+\.mp3$/, // 01.mp3 à 07.mp3, remplacés par p01.mp3 à p16.mp3
  /\/body-scan\/\w+\/\w+\/p\d+\.mp3$/, // p01.mp3 à p22.mp3, remplacés par p01-2.mp3 à p22-2.mp3
]

export const isOldSound = (url) => OLD.some((pattern) => pattern.test(url)) || isReplacedVisualization(url)

export async function forgetOldSounds() {
  try {
    if (!(await caches.has('mbb-audios'))) return
    const cache = await caches.open('mbb-audios')
    for (const request of await cache.keys()) if (isOldSound(request.url)) await cache.delete(request)
  } catch {
    // Stockage indisponible : sans conséquence
  }
}
