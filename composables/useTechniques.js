/**
 * Tri des outils (décision du porteur du projet) : « now » s'ouvre et se commence sans préparation,
 * « time » demande un peu plus de disponibilité ou s'étale sur plusieurs jours.
 * Chaque outil figure dans un seul groupe. L'ordre est celui de l'accueil.
 */
export const TOOL_CATEGORIES = [
  {
    id: 'now',
    groups: [
      { id: 'breathe', tools: ['breathing', 'grounding', 'guided-breathing'] },
      { id: 'body', tools: ['body-scan', 'progressive-muscle-relaxation'] },
      { id: 'hands', tools: ['stress-relief-bubbles', 'stress-ball', 'fidget-spinner'] },
      { id: 'listen', tools: ['peaceful-visualization', 'nature-sounds', 'sound-therapy'] }
    ]
  },
  {
    id: 'time',
    groups: [
      { id: 'thoughts', tools: ['leaves-on-stream', 'self-compassion', 'thought-labeling', 'thought-record', 'worry-time'] },
      { id: 'daily', tools: ['small-activities', 'better-sleep'] }
    ]
  }
]

const categoryOf = (id) => TOOL_CATEGORIES.find(c => c.groups.some(g => g.tools.includes(id)))?.id

export const useTechniques = () => {
  const allTechniquesData = {
    'breathing': {
      id: 'breathing',
      icon: 'ph:wind-fill',
      iconColor: 'text-cyan-600',
      tags: ['high-anxiety', 'short-time']
    },
    'grounding': {
      id: 'grounding',
      icon: 'ph:anchor-simple-fill',
      iconColor: 'text-green-600',
      tags: ['high-anxiety', 'short-time']
    },
    'guided-breathing': {
      id: 'guidedBreathing',
      icon: 'ph:timer-fill',
      iconColor: 'text-blue-600',
      tags: ['moderate-anxiety', 'medium-time']
    },
    'progressive-muscle-relaxation': {
      id: 'progressiveMuscleRelaxation',
      icon: 'ph:person-arms-spread-fill',
      iconColor: 'text-purple-600',
      tags: ['moderate-anxiety', 'medium-time']
    },
    'body-scan': {
      id: 'bodyScan',
      icon: 'ph:person-fill',
      iconColor: 'text-teal-600',
      tags: ['moderate-anxiety', 'medium-time']
    },
    'peaceful-visualization': {
      id: 'peacefulVisualization',
      icon: 'material-symbols:landscape',
      iconColor: 'text-green-600',
      tags: ['moderate-anxiety', 'short-time']
    },
    'thought-labeling': {
      id: 'thoughtLabeling',
      icon: 'ph:brain-fill',
      iconColor: 'text-indigo-600',
      tags: ['moderate-anxiety', 'medium-time']
    },
    'sound-therapy': {
      id: 'soundTherapy',
      icon: 'ph:waveform-fill',
      iconColor: 'text-indigo-600',
      tags: ['moderate-anxiety', 'medium-time', 'long-time']
    },
    'nature-sounds': {
      id: 'natureSounds',
      icon: 'ph:waves',
      iconColor: 'text-teal-600',
      tags: ['moderate-anxiety', 'medium-time', 'long-time']
    },
    'stress-relief-bubbles': {
      id: 'stressReliefBubbles',
      icon: 'ph:circles-four-fill',
      iconColor: 'text-teal-600',
      tags: ['high-anxiety', 'short-time']
    },
    'stress-ball': {
      id: 'stressBall',
      icon: 'ph:circle-fill',
      iconColor: 'text-orange-600',
      tags: ['high-anxiety', 'short-time']
    },
    'worry-time': {
      id: 'worryTime',
      icon: 'ph:hourglass-medium-fill',
      iconColor: 'text-amber-600',
      tags: ['moderate-anxiety', 'medium-time']
    },
    'leaves-on-stream': {
      id: 'leavesOnStream',
      icon: 'ph:leaf-fill',
      iconColor: 'text-emerald-600',
      tags: ['moderate-anxiety', 'short-time']
    },
    'self-compassion': {
      id: 'selfCompassion',
      icon: 'ph:hand-heart-fill',
      iconColor: 'text-rose-600',
      tags: ['moderate-anxiety', 'short-time']
    },
    'thought-record': {
      id: 'thoughtRecord',
      icon: 'ph:magnifying-glass-fill',
      iconColor: 'text-sky-600',
      tags: ['moderate-anxiety', 'medium-time']
    },
    'small-activities': {
      id: 'smallActivities',
      icon: 'ph:plant-fill',
      iconColor: 'text-green-700',
      tags: ['low-mood', 'medium-time']
    },
    'better-sleep': {
      id: 'betterSleep',
      icon: 'ph:moon-stars-fill',
      iconColor: 'text-indigo-600',
      tags: ['sleep', 'medium-time']
    },
    'fidget-spinner': {
      id: 'fidgetSpinner',
      icon: 'ph:spinner-gap',
      iconColor: 'text-lime-600',
      tags: ['high-anxiety', 'short-time']
    }
  }

  // Catégories de l'accueil, avec les outils à afficher dans chaque groupe
  const categories = TOOL_CATEGORIES.map(c => ({
    ...c,
    groups: c.groups.map(g => ({ id: g.id, techniques: g.tools.map(id => allTechniquesData[id]) }))
  }))

  const getTechnique = (id) => allTechniquesData[id]

  const getRelatedTechniques = (currentId, limit = 3) => {
    const current = allTechniquesData[currentId]
    if (!current) return []

    const others = Object.entries(allTechniquesData)
      .filter(([key, t]) => key !== currentId)

    // Même catégorie d'abord, puis nombre d'étiquettes en commun
    const scored = others.map(([key, technique]) => {
      const sharedTags = technique.tags.filter(tag => current.tags.includes(tag))
      const sameCategory = categoryOf(key) === categoryOf(currentId)
      return { technique, score: sharedTags.length + (sameCategory ? 10 : 0) }
    })

    // Sort by score and return top techniques
    return scored
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(item => item.technique)
  }

  const getTechniqueRoute = (technique) => {
    return `/${technique.id.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()}`
  }

  return {
    categories,
    getTechnique,
    getRelatedTechniques,
    getTechniqueRoute
  }
}
