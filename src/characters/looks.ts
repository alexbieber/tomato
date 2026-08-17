export type HairStyle = 'sprout' | 'side' | 'bob' | 'neat'

export type CompanionLook = {
  id: string
  name: string
  skin: string
  blush: string
  hair: string
  hairDark: string
  shirt: string
  accent: string
  pants: string
  shoes: string
  eye: string
  iris: string
  hairStyle: HairStyle
  glasses: boolean
  sprout: boolean
}

export const LOOKS: Record<string, CompanionLook> = {
  ripe: {
    id: 'ripe',
    name: 'Ripe',
    skin: '#f0c2a0',
    blush: '#f0a090',
    hair: '#d44532',
    hairDark: '#9c2418',
    shirt: '#fff6ee',
    accent: '#e03c28',
    pants: '#3a2724',
    shoes: '#e03c28',
    eye: '#3b241c',
    iris: '#6b3a28',
    hairStyle: 'sprout',
    glasses: false,
    sprout: true,
  },
  vine: {
    id: 'vine',
    name: 'Vine',
    skin: '#e8b894',
    blush: '#e09080',
    hair: '#1f6b45',
    hairDark: '#0f3d28',
    shirt: '#16332a',
    accent: '#3cb371',
    pants: '#121212',
    shoes: '#c4a574',
    eye: '#1c1814',
    iris: '#4a6b28',
    hairStyle: 'side',
    glasses: false,
    sprout: false,
  },
  harvest: {
    id: 'harvest',
    name: 'Harvest',
    skin: '#f3c8a8',
    blush: '#f0a898',
    hair: '#d4922a',
    hairDark: '#8a5a12',
    shirt: '#f3e0c2',
    accent: '#c47a1a',
    pants: '#6b4a2a',
    shoes: '#8a5a2a',
    eye: '#3b241c',
    iris: '#8a5a28',
    hairStyle: 'bob',
    glasses: false,
    sprout: false,
  },
  canopy: {
    id: 'canopy',
    name: 'Canopy',
    skin: '#e6b890',
    blush: '#d89080',
    hair: '#1a3d45',
    hairDark: '#0c2428',
    shirt: '#d9ece8',
    accent: '#2a7a7a',
    pants: '#2c3338',
    shoes: '#1c1412',
    eye: '#1c1814',
    iris: '#3a5a58',
    hairStyle: 'neat',
    glasses: true,
    sprout: false,
  },
  pulp: {
    id: 'pulp',
    name: 'Pulp',
    skin: '#efc4a4',
    blush: '#e89888',
    hair: '#8a2a32',
    hairDark: '#5a141c',
    shirt: '#fff0e4',
    accent: '#c45a3a',
    pants: '#2a2420',
    shoes: '#c45a3a',
    eye: '#2c1814',
    iris: '#8a4030',
    hairStyle: 'bob',
    glasses: true,
    sprout: false,
  },
  shade: {
    id: 'shade',
    name: 'Shade',
    skin: '#e8b890',
    blush: '#d08090',
    hair: '#2a1a38',
    hairDark: '#140c1c',
    shirt: '#1c1424',
    accent: '#8a5a9c',
    pants: '#121018',
    shoes: '#8a5a9c',
    eye: '#1c1418',
    iris: '#5a3a68',
    hairStyle: 'side',
    glasses: false,
    sprout: false,
  },
}

export function lookFor(id: string): CompanionLook {
  return LOOKS[id] || LOOKS.ripe
}
