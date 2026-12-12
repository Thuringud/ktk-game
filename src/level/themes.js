// @ts-check
// Материалы этажей. Рампы — от тёмного к светлому, тон середины = цвет материала без света: свет считает движок.

/** @typedef {number[]} Ramp */

const FRAME = [0x4a4e54, 0x767c82, 0xa4aab0, 0xcdd2d6, 0xeef1f2];
const SKY_DAY = [0x5e86b6, 0x7a9ecb, 0x98b6da, 0xb6cce6, 0xd4e2f0];
const TREE = [0x1a2a18, 0x2a4226, 0x3e5e34, 0x587e44, 0x7a9e58];
const TOWN = [0x4c4a50, 0x6a6870, 0x8a8890, 0xaaa8ae, 0xc8c6cc];
const CORK = [0x3e2a18, 0x5e4026, 0x7e5836, 0x9e744a, 0xbc9262];
const PAPER = [0x8e8a80, 0xaeaa9e, 0xcac6ba, 0xe2ded2, 0xf6f4ec];

/**
 * @typedef {Object} Theme
 * @property {string} name
 * @property {Record<string, Ramp>} ramps
 * @property {{ lower: string, upper: string, panel: string, rail: string, lowerTop: number }} wall
 * @property {{ ramp: string, pattern: string, cell: number }} floor
 * @property {{ every: number, w: number, h: number, top: number } | null} windows
 * @property {string[]} decor     что вешать на стену между окнами
 * @property {{ every: number, color: number, radius: number } | null} lamps
 * @property {{ azimuth: number, elevation: number, color: number, intensity: number }} key
 * @property {{ near: number, far: number }} fill
 * @property {number} haze
 * @property {string} desk  'desk' | 'shelf' | 'bench' — как рисовать '-'
 * @property {boolean} outside
 */

/** @type {Record<string, Theme>} */
export const THEMES = {
  // 1 этаж: крашеные зелёные панели, побелка, линолеум, большие окна во двор
  hall: {
    name: 'hall',
    ramps: {
      wallLow: [0x1c2a24, 0x2e443a, 0x466654, 0x648a74, 0x88ac96],
      plaster: [0x58504a, 0x7e766a, 0xa49a88, 0xc6bca6, 0xe2d8c2],
      floor: [0x28181a, 0x452a26, 0x683e36, 0x8c564a, 0xae7462],
      wood: [0x2c1c12, 0x4a3220, 0x6e4c2e, 0x946c44, 0xb88e5e],
      metal: [0x1a222e, 0x2c3a4a, 0x44566a, 0x62768c, 0x8698ae],
      board: [0x0c1c14, 0x163026, 0x224836, 0x30624c, 0x467e64],
      frame: FRAME, sky: SKY_DAY, tree: TREE, town: TOWN, cork: CORK, paper: PAPER,
    },
    wall: { lower: 'wallLow', upper: 'plaster', panel: 'panels', rail: 'wood', lowerTop: 104 },
    floor: { ramp: 'floor', pattern: 'tiles', cell: 0.09 },
    windows: { every: 150, w: 56, h: 66, top: 22 },
    decor: ['door', 'board', 'cork', 'radiator', 'poster'],
    lamps: { every: 220, color: 0xdcecff, radius: 0.55 },
    key: { azimuth: 145, elevation: 58, color: 0xfff0d6, intensity: 1.1 },
    fill: { near: 0.42, far: 0.5 },
    haze: 0xa8b4c0,
    desk: 'bench',
    outside: true,
  },
  // лекционная аудитория: деревянные панели, тёмный паркет, огромная доска
  amphi: {
    name: 'amphi',
    ramps: {
      wallLow: [0x24160e, 0x3e2818, 0x5c3e26, 0x7c5636, 0x9c704a],
      plaster: [0x4e4a52, 0x6e6a74, 0x908c96, 0xb0acb6, 0xcecad2],
      floor: [0x1e120c, 0x362216, 0x523422, 0x704830, 0x8e6040],
      wood: [0x2a1a10, 0x48301e, 0x6a482c, 0x8e6640, 0xb08656],
      metal: [0x1a1e26, 0x2c323e, 0x444c5a, 0x606a7a, 0x828c9c],
      board: [0x0c1a12, 0x142c20, 0x1e4230, 0x2c5a44, 0x40765a],
      frame: FRAME, sky: SKY_DAY, tree: TREE, town: TOWN, cork: CORK, paper: PAPER,
    },
    wall: { lower: 'wallLow', upper: 'plaster', panel: 'boards', rail: 'wood', lowerTop: 96 },
    floor: { ramp: 'floor', pattern: 'boards', cell: 0.035 },
    windows: { every: 260, w: 44, h: 60, top: 18 },
    decor: ['chalk', 'chalk', 'poster', 'clock'],
    lamps: { every: 140, color: 0xfff2dc, radius: 0.55 },
    key: { azimuth: 150, elevation: 58, color: 0xffeccc, intensity: 0.9 },
    fill: { near: 0.4, far: 0.48 },
    haze: 0xa09888,
    desk: 'desk',
    outside: true,
  },
  // компьютерный класс: голубовато-серые стены, плитка, мониторы светятся
  lab: {
    name: 'lab',
    ramps: {
      wallLow: [0x1a2430, 0x2a3a4c, 0x3e5268, 0x587088, 0x7890a8],
      plaster: [0x4c545c, 0x6a747e, 0x8a949e, 0xaab4bc, 0xc8d0d6],
      floor: [0x22262a, 0x383e44, 0x52585e, 0x6e747a, 0x8c9298],
      wood: [0x2a2a2c, 0x444448, 0x626266, 0x828286, 0xa2a2a6],
      metal: [0x161a20, 0x262c36, 0x3a424e, 0x525c6a, 0x707a88],
      board: [0x1e2224, 0x34383c, 0x6a7074, 0xb8bec2, 0xe8ecee],
      screen: [0x08141c, 0x0e2c3a, 0x186074, 0x3a9cb0, 0x8ad8e4],
      frame: FRAME, sky: SKY_DAY, tree: TREE, town: TOWN, cork: CORK, paper: PAPER,
    },
    wall: { lower: 'wallLow', upper: 'plaster', panel: 'panels', rail: 'metal', lowerTop: 100 },
    floor: { ramp: 'floor', pattern: 'tiles', cell: 0.12 },
    windows: { every: 320, w: 50, h: 58, top: 24 },
    decor: ['screen', 'poster', 'board', 'cork'],
    lamps: { every: 120, color: 0xd0e8ff, radius: 0.5 },
    key: { azimuth: 140, elevation: 58, color: 0xf0f4ff, intensity: 0.75 },
    fill: { near: 0.36, far: 0.45 },
    haze: 0x8c9cb0,
    desk: 'desk',
    outside: true,
  },
  // библиотека и столовая: тёплые обои, стеллажи, паркет, лампы с абажурами
  library: {
    name: 'library',
    ramps: {
      wallLow: [0x2a160e, 0x46261a, 0x643a28, 0x84523a, 0xa46e50],
      plaster: [0x5a4630, 0x7c6244, 0x9e805a, 0xbc9e74, 0xd8bc90],
      floor: [0x241408, 0x3e2410, 0x5c381c, 0x7c4e2a, 0x9c683c],
      wood: [0x26160c, 0x422a18, 0x624026, 0x845a36, 0xa6764a],
      metal: [0x22201e, 0x3a3634, 0x56504c, 0x746c66, 0x948a82],
      board: [0x0c1c14, 0x163026, 0x224836, 0x30624c, 0x467e64],
      books: [0x2a0e10, 0x5a1c1c, 0x24405a, 0x3a6a3a, 0xb0884a],
      frame: FRAME, sky: SKY_DAY, tree: TREE, town: TOWN, cork: CORK, paper: PAPER,
    },
    wall: { lower: 'wallLow', upper: 'plaster', panel: 'boards', rail: 'wood', lowerTop: 92 },
    floor: { ramp: 'floor', pattern: 'boards', cell: 0.04 },
    windows: { every: 360, w: 48, h: 64, top: 20 },
    decor: ['shelves', 'shelves', 'poster', 'clock'],
    lamps: { every: 110, color: 0xffd8a0, radius: 0.5 },
    key: { azimuth: 150, elevation: 58, color: 0xffe6c4, intensity: 0.7 },
    fill: { near: 0.36, far: 0.44 },
    haze: 0x9c8a74,
    desk: 'shelf',
    outside: true,
  },
  // 2 этаж у деканата: кремовые стены, двери кабинетов, полумрак, ковровая дорожка
  dean: {
    name: 'dean',
    ramps: {
      wallLow: [0x2a1a1a, 0x462a28, 0x663e38, 0x88564c, 0xa87264],
      plaster: [0x5c5444, 0x807660, 0xa49a7e, 0xc4ba9a, 0xe0d6b6],
      floor: [0x2a0c0e, 0x481418, 0x6a2024, 0x8c3030, 0xac4842],
      wood: [0x2a160c, 0x48281a, 0x6a3c26, 0x8c5434, 0xae6e46],
      metal: [0x241e1a, 0x3c3430, 0x5a5048, 0x7a6e64, 0x9c8e82],
      board: [0x0c1c14, 0x163026, 0x224836, 0x30624c, 0x467e64],
      leather: [0x1e0a08, 0x3a1410, 0x5a2018, 0x7c2e22, 0x9e4232],
      frame: FRAME, sky: [0x3a4a6e, 0x52628a, 0x6e7ea4, 0x8e9cbe, 0xb0bcd6], tree: TREE, town: TOWN, cork: CORK, paper: PAPER,
    },
    wall: { lower: 'wallLow', upper: 'plaster', panel: 'panels', rail: 'wood', lowerTop: 100 },
    floor: { ramp: 'floor', pattern: 'weave', cell: 0.05 },
    windows: { every: 300, w: 46, h: 62, top: 22 },
    decor: ['door', 'door', 'portrait', 'cork'],
    lamps: { every: 150, color: 0xffe0b0, radius: 0.5 },
    key: { azimuth: 150, elevation: 58, color: 0xffd8b0, intensity: 0.6 },
    fill: { near: 0.32, far: 0.42 },
    haze: 0x8a7a70,
    desk: 'bench',
    outside: true,
  },
};
