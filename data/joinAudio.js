/**
 * Séance audio en un seul son. Écran éteint, Android refuse de lancer un nouveau son : enchaîner des fichiers
 * mettrait l'exercice en pause. Les MP3 (débit constant) sont donc mis bout à bout, trame par trame, avec des
 * trames muettes pour les silences. Tous les sons d'une séance doivent avoir le même format.
 */
const BITRATES = {
  1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320],
  2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160],
}
const RATES = { 1: [44100, 48000, 32000], 2: [22050, 24000, 16000] }
// MPEG-2 couche III, 48 kbit/s, 24 kHz, mono : silence joué quand aucun son n'est encore chargé
const DEFAULT_HEADER = [0xff, 0xf3, 0x64, 0xc4]

/** Trame MP3 (couche III) à cette position : { bytes, seconds }, ou null */
function frameAt(b, at) {
  if (b[at] !== 0xff || (b[at + 1] & 0xe6) !== 0xe2) return null
  const id = (b[at + 1] >> 3) & 3 // 3 = MPEG-1, 2 = MPEG-2
  if (id < 2) return null
  const version = id === 3 ? 1 : 2
  const bitrate = BITRATES[version][b[at + 2] >> 4]
  const rate = RATES[version][(b[at + 2] >> 2) & 3]
  if (!bitrate || !rate) return null
  const samples = version === 1 ? 1152 : 576
  return { bytes: Math.floor((samples / 8) * bitrate * 1000 / rate) + ((b[at + 2] >> 1) & 1), seconds: samples / rate }
}

/** Trames sonores d'un MP3, sans étiquette ni trame d'information : { bytes, seconds, header }, ou null */
export function mp3Frames(b) {
  let start = 0
  if (b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) start = 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9])
  const first = frameAt(b, start)
  if (!first) return null
  const tag = String.fromCharCode(...b.slice(start, start + 48))
  if (/Info|Xing/.test(tag)) start += first.bytes
  let end = start
  let seconds = 0
  for (let f = frameAt(b, end); f && end + f.bytes <= b.length; f = frameAt(b, end)) {
    end += f.bytes
    seconds += f.seconds
  }
  return end > start ? { bytes: b.subarray(start, end), seconds, header: [...b.subarray(start, start + 4)] } : null
}

/** Son muet : trames vides, au format indiqué par l'en-tête : { bytes, seconds } */
export function silentFrames(seconds, header = DEFAULT_HEADER) {
  const head = [header[0], header[1] | 1, header[2] & 0xfd, header[3]] // sans contrôle ni octet de remplissage
  const frame = frameAt(head, 0)
  const count = Math.max(1, Math.round(seconds / frame.seconds))
  const bytes = new Uint8Array(count * frame.bytes)
  for (let i = 0; i < count; i++) bytes.set(head, i * frame.bytes)
  return { bytes, seconds: count * frame.seconds }
}

/** Son muet, prêt à être joué (pendant le chargement) */
export const silentBlob = (seconds) => new Blob([silentFrames(seconds).bytes], { type: 'audio/mpeg' })

/**
 * Son complet de la séance : { parts, steps, total, missing }.
 * `session` : étapes [{ id, seconds, silence }] ; `sounds` : octets du MP3 de chaque étape, ou null s'il manque
 * (remplacé par un silence de `seconds`). Chaque étape reçoit son début (`start`) et celui de son silence (`quiet`).
 */
export function joinSession(session, sounds) {
  const frames = Object.fromEntries(session.map(({ id }) => [id, sounds[id] ? mp3Frames(sounds[id]) : null]))
  const header = Object.values(frames).find(Boolean)?.header
  const parts = []
  const steps = []
  let at = 0
  let missing = false
  const add = ({ bytes, seconds }) => {
    parts.push(bytes)
    at += seconds
  }
  for (const step of session) {
    if (!frames[step.id]) missing = true
    const start = at
    add(frames[step.id] || silentFrames(step.seconds, header))
    const quiet = at
    if (step.silence) add(silentFrames(step.silence, header))
    steps.push({ ...step, start, quiet })
  }
  return { parts, steps, total: at, missing }
}
