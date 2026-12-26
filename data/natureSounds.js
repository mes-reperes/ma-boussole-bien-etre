/**
 * Bruits blancs et sons de la nature.
 * Les sons sont dans public/audios/nature-sounds/<son>.mp3 (voir scripts/nature-sounds-audio/).
 *
 * L'écoute est un seul son de la durée choisie, sans minuterie ni changement de son : écran éteint, Android met
 * en pause dès qu'un nouveau son commence. Chaque MP3 contient un début (le son monte), une boucle d'une minute et
 * une fin (le son descend) ; la boucle est répétée trame par trame, sans coupure audible.
 */
export const SOUNDS = [
  // gulls : existe aussi avec des mouettes et des goélands, dans <son>-gulls.mp3
  { id: 'waves', group: 'water', icon: 'ph:waves', gulls: true },
  { id: 'ocean', group: 'water', icon: 'ph:waves', gulls: true },
  { id: 'stream', group: 'water', icon: 'ph:drop' },
  { id: 'brook', group: 'water', icon: 'ph:drop-half' },
  { id: 'rain', group: 'water', icon: 'ph:cloud-rain' },
  { id: 'wind', group: 'land', icon: 'ph:wind' },
  { id: 'forest', group: 'land', icon: 'ph:tree' },
  { id: 'woods', group: 'land', icon: 'ph:tree-evergreen' },
  { id: 'dawn', group: 'land', icon: 'ph:sun-horizon' },
  { id: 'dusk', group: 'land', icon: 'ph:bird' },
  { id: 'white', group: 'noise', icon: 'ph:waveform' },
  { id: 'pink', group: 'noise', icon: 'ph:waveform' },
  { id: 'brown', group: 'noise', icon: 'ph:waveform' },
]
export const GROUPS = ['water', 'land', 'noise']

/** Nom du fichier d'un son, avec ou sans les mouettes et les goélands */
export const fileName = (sound, gulls) => (gulls && sound.gulls ? `${sound.id}-gulls` : sound.id)

/** Multiples de 5 minutes : la fin des MP3 est préparée pour tomber juste */
export const MINUTES = [5, 10, 15, 30, 45, 60]

// MPEG-1 couche III, 112 kbit/s constants, 48 kHz : une trame = 336 octets et 24 ms
const FRAME_BYTES = 336
export const FRAME_SECONDS = 0.024
// En trames ; mêmes valeurs dans scripts/nature-sounds-audio/preparer.py
const BEGIN = 200
const LOOP = 2500
const END = 500

/** Vrai si le fichier est complet et au format attendu */
export function isValid(bytes) {
  if (bytes.length !== (BEGIN + LOOP + END) * FRAME_BYTES) return false
  for (let at = 0; at < bytes.length; at += FRAME_BYTES) if (bytes[at] !== 0xff || bytes[at + 1] !== 0xfb) return false
  return true
}

/**
 * Morceaux du son complet, à mettre bout à bout, ou null si le fichier n'est pas utilisable.
 * `wrap` : appliqué une fois à la boucle (un Blob évite de copier la même minute jusqu'à 60 fois en mémoire).
 */
export function buildSound(bytes, minutes, wrap = (part) => part) {
  if (!isValid(bytes)) return null
  const cut = (from, to) => bytes.subarray(from * FRAME_BYTES, to * FRAME_BYTES)
  const middle = Math.round((minutes * 60) / FRAME_SECONDS) - BEGIN - END
  const loop = wrap(cut(BEGIN, BEGIN + LOOP))
  return [
    cut(0, BEGIN),
    ...Array(Math.floor(middle / LOOP)).fill(loop),
    cut(BEGIN, BEGIN + (middle % LOOP)),
    cut(BEGIN + LOOP, BEGIN + LOOP + END),
  ]
}
