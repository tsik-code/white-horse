export const HALL_WIDTH = 1000
export const HALL_HEIGHT = 680
export const SEAT_SIZE = 22

export const categoryColors = {
  blue: '#4c6ef5',
  teal: '#2fb8a6',
  green: '#5ec269',
  red: '#e0433f',
}

export const categoryOrder = ['blue', 'teal', 'green', 'red']

export const tableGeometry = [
  {
    id: 1,
    x: 215,
    y: 430,
    width: 84,
    height: 22,
    coords: [
      [-32, -34],
      [0, -34],
      [32, -34],
      [-32, 34],
      [0, 34],
      [32, 34],
    ],
  },
  {
    id: 2,
    x: 215,
    y: 235,
    width: 78,
    height: 22,
    coords: [
      [-22, -32],
      [22, -32],
      [-22, 32],
      [22, 32],
    ],
  },
  {
    id: 3,
    x: 215,
    y: 110,
    width: 78,
    height: 22,
    coords: [
      [-22, -32],
      [22, -32],
      [-22, 32],
      [22, 32],
    ],
  },
  {
    id: 4,
    x: 345,
    y: 110,
    width: 78,
    height: 22,
    coords: [
      [-22, -32],
      [22, -32],
      [-22, 32],
      [22, 32],
    ],
  },
  {
    id: 5,
    x: 345,
    y: 235,
    width: 78,
    height: 22,
    coords: [
      [-22, -32],
      [22, -32],
      [-22, 32],
      [22, 32],
    ],
  },
  {
    id: 6,
    x: 500,
    y: 110,
    width: 78,
    height: 22,
    coords: [
      [-28, -34],
      [0, -34],
      [28, -34],
      [-48, 0],
      [-28, 34],
      [28, 34],
    ],
  },
  {
    id: 7,
    x: 590,
    y: 110,
    width: 52,
    height: 22,
    coords: [
      [0, -34],
      [0, 34],
    ],
  },
  {
    id: 8,
    x: 690,
    y: 110,
    width: 86,
    height: 22,
    coords: [
      [-45, -34],
      [-15, -34],
      [15, -34],
      [45, -34],
      [-45, 34],
      [-15, 34],
      [15, 34],
      [45, 34],
    ],
  },
  {
    id: 9,
    x: 815,
    y: 110,
    width: 86,
    height: 22,
    coords: [
      [-45, -34],
      [-15, -34],
      [15, -34],
      [45, -34],
      [-45, 34],
      [-15, 34],
      [15, 34],
      [45, 34],
    ],
  },
  {
    id: 10,
    x: 945,
    y: 110,
    width: 62,
    height: 22,
    coords: [
      [-20, -32],
      [20, -32],
    ],
  },
  {
    id: 11,
    x: 945,
    y: 330,
    width: 28,
    height: 86,
    vertical: true,
    coords: [
      [-36, -30],
      [-36, 0],
      [-36, 30],
      [36, -30],
      [36, 0],
      [36, 30],
    ],
  },
]

export const zoneGeometry = [
  { code: 'zone-dance', name: 'Танцпол', color: '#f3cf86' },
  { code: 'zone-meet', name: 'Meet&Greet', color: '#c5a5ef' },
  { code: 'zone-backstage', name: 'Backstage', color: '#f0b3ae' },
]

export const walls = [
  { left: 416, top: 8, width: 4, height: 512 },
  { left: 894, top: 8, width: 4, height: 512 },
  { left: 404, top: 552, width: 4, height: 118 },
]
