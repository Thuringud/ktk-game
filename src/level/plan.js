// @ts-check
// Из раскладки уровня и темы этажа собирается plan.json в формате движка (world/blockout.js): плоскости, стены с
// окнами, мебель, лампы, ключевой свет. Блок-аут движка сам строит из него слои, палитру с освещёнными тонами и
// окружение света, а коллизию даёт наша сетка.
import { W, H, TILE, FLOOR_Y } from '../config.js';
import { makeRng } from '../../engine/pixelcore.js';

const WALL_P = 0.9, OUT_P = 0.35;

/** размер слоя плоскости с параллаксом p для сцены sw×sh (как layerSize в world/bake.js) */
const layerBox = (/** @type {number} */ sw, /** @type {number} */ sh, /** @type {number} */ p) =>
  [Math.ceil(Math.max(0, sw - W) * p) + W, Math.ceil(Math.max(0, sh - H) * p) + H];

/**
 * @param {ReturnType<import('./layout.js').createLayout>} L
 * @param {import('./themes.js').Theme} T
 * @param {{ seed: number, start: [number, number], extraShapes?: any[], extraLamps?: any[] }} o
 */
export function buildPlan(L, T, o) {
  const sw = L.width * TILE, sh = 23 * TILE;
  const rng = makeRng(o.seed);
  /** @type {any[]} */ const shapes = [];
  /** @type {any[]} */ const lamps = [];
  /** @type {any[]} */ const regions = [];
  const [ww, wh] = layerBox(sw, sh, WALL_P), [ow, oh] = layerBox(sw, sh, OUT_P);
  let n = 0;
  /** прямоугольник в px своего слоя → доли */
  const box = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ bw, /** @type {number} */ bh) =>
    [x / bw, y / bh, w / bw, h / bh];
  const add = (/** @type {string} */ plane, /** @type {number[]} */ b, /** @type {any} */ form, /** @type {any} */ material, /** @type {any} */ extra = {}) => {
    const lb = plane === 'play' ? [sw, sh] : plane === 'room' ? [ww, wh] : plane === 'yard' ? [ow, oh] : [W, H];
    const s = { id: extra.id ?? `${plane}${n++}`, plane, role: extra.role ?? 'mass', shape: { box: box(b[0], b[1], b[2], b[3], lb[0], lb[1]) }, form, material, ...(extra.group ? { group: extra.group } : {}) };
    shapes.push(s);
    return s;
  };
  const flat = { kind: 'flat' };

  // ---- небо и двор за окнами -------------------------------------------------------------------------------
  if (T.outside) {
    add('sky', [0, 0, W, H], flat, { ramp: 'sky', body: 3, cast: 'none' }, { id: 'sky' });
    // дома: разной высоты, окна-панели; деревья перед ними
    for (let x = -10; x < ow; ) {
      const bw = 40 + Math.floor(rng() * 50), bh = 50 + Math.floor(rng() * 60);
      add('yard', [x, 130 - bh, bw, bh + 60], { kind: 'flat' }, { ramp: 'town', body: 1 + Math.floor(rng() * 3), pattern: { kind: 'panels', cell: 0.05 }, cast: 'none' }, { group: 'house' });
      x += bw + 6 + Math.floor(rng() * 30);
    }
    for (let x = 0; x < ow; x += 30 + Math.floor(rng() * 40)) {
      const r = 14 + Math.floor(rng() * 12);
      add('yard', [x - r, 118 - r, r * 2, r * 2 + 10], { kind: 'relief' }, { ramp: 'tree', body: 2, pattern: { kind: 'clumps', cell: 0.03 }, cast: 'none' }, { group: 'tree' });
    }
    add('yard', [0, 128, ow, oh - 128], { kind: 'plane', pitch: 70 }, { ramp: 'tree', body: 1, pattern: { kind: 'grain', cell: 0.04 }, cast: 'none' }, { id: 'yard' });
  }

  // ---- задняя стена: окна — это проёмы между простенками ------------------------------------------------------
  const lowTop = T.wall.lowerTop;
  /** @type {[number, number][]} */ const holes = [];
  if (T.windows) {
    const wi = T.windows;
    for (let x = 60 + Math.floor(rng() * 40); x + wi.w < ww - 20; x += wi.every + Math.floor(rng() * 30)) holes.push([x, x + wi.w]);
  }
  const winTop = T.windows ? T.windows.top : 0, winBot = T.windows ? T.windows.top + T.windows.h : 0;
  // над окнами и под ними — штукатурка во всю длину, между окнами простенки
  add('room', [0, 0, ww, T.windows ? winTop : lowTop], { kind: 'relief' }, { ramp: T.wall.upper, body: 2, pattern: { kind: 'marks', cell: 0.02 }, cast: 'none' }, { id: 'plaster' });
  if (T.windows) {
    add('room', [0, winBot, ww, lowTop - winBot], flat, { ramp: T.wall.upper, body: 2, pattern: { kind: 'marks', cell: 0.02 }, cast: 'none' });
    let px = 0;
    for (const [a, b] of holes) {
      add('room', [px, winTop, a - px, winBot - winTop], flat, { ramp: T.wall.upper, body: 2, pattern: { kind: 'marks', cell: 0.02 }, cast: 'none' });
      // рама: четыре бруска, импост и подоконник
      const fm = { ramp: 'frame', body: 3, cast: 'form' };
      add('room', [a, winTop, b - a, 3], { kind: 'plane', pitch: -40 }, fm, { group: 'frame' });
      add('room', [a, winBot - 3, b - a, 3], { kind: 'plane', pitch: 40 }, fm, { group: 'frame' });
      add('room', [a, winTop, 3, winBot - winTop], { kind: 'plane', yaw: -40 }, fm, { group: 'frame' });
      add('room', [b - 3, winTop, 3, winBot - winTop], { kind: 'plane', yaw: 40 }, fm, { group: 'frame' });
      add('room', [Math.round((a + b) / 2) - 1, winTop, 2, winBot - winTop], flat, fm, { group: 'frame' });
      add('room', [a, winTop + Math.round((winBot - winTop) * 0.3), b - a, 2], flat, fm, { group: 'frame' });
      add('room', [a - 4, winBot, b - a + 8, 4], { kind: 'plane', pitch: 60 }, { ramp: 'frame', body: 3, cast: 'form' }, { group: 'sill' });
      px = b;
    }
    add('room', [px, winTop, ww - px, winBot - winTop], flat, { ramp: T.wall.upper, body: 2, pattern: { kind: 'marks', cell: 0.02 }, cast: 'none' });
  }
  // крашеная панель снизу и поручень-плинтус над ней
  add('room', [0, lowTop, ww, wh - lowTop], flat, { ramp: T.wall.lower, body: 2, pattern: { kind: T.wall.panel, cell: 0.16 }, cast: 'none' }, { id: 'panel' });
  add('room', [0, lowTop - 3, ww, 3], { kind: 'plane', pitch: 50 }, { ramp: T.wall.rail, body: 3, cast: 'form' }, { id: 'rail' });

  // ---- что висит на стене между окнами -------------------------------------------------------------------
  const free = /** @type {[number, number][]} */ ([]);
  {
    let px = 0;
    for (const [a, b] of [...holes, [ww, ww]]) { if (a - px > 70) free.push([px + 12, a - 12]); px = b; }
  }
  const floorWall = Math.round(FLOOR_Y * (wh / sh));
  for (const [a, b] of free) {
    for (let x = a; x < b - 40; ) {
      const kind = T.decor[Math.floor(rng() * T.decor.length)];
      const w = decorOnWall(kind, x, b, floorWall, lowTop, winTop, add, rng);
      x += Math.max(w, 20) + 16 + Math.floor(rng() * 30);
    }
  }
  // дневной свет из окон: мягкое пятно на стене под проёмом — свет пересекает плоскую стену
  if (T.windows) for (const [a, b] of holes) lamps.push({ x: ((a + b) / 2) / ww, y: (winBot + 6) / wh, plane: 'room', color: 0xfff0d8, radius: 0.42 });
  // батареи под окнами
  for (const [a, b] of holes) add('room', [a + 4, lowTop + 10, b - a - 8, 20], { kind: 'flat', ridged: { along: 'u', period: 0.025, profile: 'round' } }, { ramp: 'frame', body: 2, cast: 'form' }, { group: 'radiator' });

  // ---- мебель на игровой плоскости ------------------------------------------------------------------------
  for (const d of L.ledges) furniture(d, T, add, rng, L.cells);
  for (const b of L.blocks) cabinet(b, T, add, rng);

  // ---- лампы под потолком ---------------------------------------------------------------------------------
  if (T.lamps) {
    for (let x = 80; x < sw - 40; x += T.lamps.every) {
      const lw = 26;
      add('play', [x - lw / 2, 2, lw, 3], flat, { ramp: 'frame', body: 4, emis: 110, cast: 'none' }, { role: 'light', group: 'lamp' });
      lamps.push({ x: x / sw, y: 8 / sh, plane: 'play', color: T.lamps.color, radius: T.lamps.radius });
    }
  }
  for (const s of o.extraShapes ?? []) shapes.push(s);
  for (const l of o.extraLamps ?? []) lamps.push(l);

  regions.push({ name: 'back-wall', box: [0.05, lowTop / sh, 0.4, (FLOOR_Y - lowTop) / sh], shape: 'panel' });

  const ramps = /** @type {Record<string, number[]>} */ ({ ...T.ramps });
  return {
    version: 1, size: [W, H], scene: [sw, sh], start: o.start, seed: o.seed, tones: 'local', source: { kind: 'brief' },
    palette: { colors: [], ramps },
    planes: [
      { name: 'play', depth: 0, value: [12, 80] },
      { name: 'room', depth: 0.25, parallax: WALL_P, value: [22, 66] },
      ...(T.outside ? [{ name: 'yard', depth: 0.7, parallax: OUT_P, value: [40, 72] }, { name: 'sky', depth: 1, value: [60, 88] }] : []),
    ],
    shapes,
    light: {
      key: { azimuth: T.key.azimuth, elevation: T.key.elevation, behind: false, color: T.key.color, intensity: T.key.intensity },
      fill: T.fill, haze: { color: T.haze, from: 0.15, to: 0.55 }, lamps, mirrors: [],
    },
    motion: [], regions,
  };
}

/**
 * Предмет на стене. Возвращает занятую ширину.
 * @param {string} kind @param {number} x @param {number} xMax @param {number} floor @param {number} lowTop @param {number} winTop
 * @param {Function} add @param {any} rng
 */
function decorOnWall(kind, x, xMax, floor, lowTop, winTop, add, rng) {
  const flat = { kind: 'flat' };
  const room = xMax - x;
  if (kind === 'door' && room >= 40) {
    const dw = 34, dh = 66;
    add('room', [x - 3, floor - dh - 3, dw + 6, dh + 3], flat, { ramp: 'frame', body: 2, cast: 'none' }, { group: 'doorframe' });
    add('room', [x, floor - dh, dw, dh], { kind: 'flat' }, { ramp: 'wood', body: 2, pattern: { kind: 'panels', cell: 0.14 }, cast: 'none' }, { group: 'door' });
    add('room', [x + dw - 7, floor - dh / 2, 4, 2], flat, { ramp: 'metal', body: 4, cast: 'form' }, { group: 'handle' });
    add('room', [x + 9, floor - dh + 8, 16, 7], flat, { ramp: 'paper', body: 3, cast: 'none' }, { group: 'plate' });
    return dw + 6;
  }
  if ((kind === 'board' || kind === 'chalk') && room >= 70) {
    const bw = kind === 'chalk' ? Math.min(room, 110 + Math.floor(rng() * 30)) : 64, bh = kind === 'chalk' ? 46 : 36, y = lowTop - bh - 6;
    add('room', [x - 3, y - 3, bw + 6, bh + 6], flat, { ramp: 'wood', body: 2, cast: 'form' }, { group: 'boardframe' });
    add('room', [x, y, bw, bh], flat, { ramp: 'board', body: kind === 'chalk' ? 2 : 3, pattern: { kind: 'marks', cell: 0.02 }, cast: 'none' }, { group: 'board' });
    add('room', [x, y + bh + 3, bw, 2], { kind: 'plane', pitch: 60 }, { ramp: 'wood', body: 3, cast: 'form' }, { group: 'chalkrail' });
    return bw + 6;
  }
  if (kind === 'cork' && room >= 50) {
    const bw = 44, bh = 30, y = lowTop - bh - 10;
    add('room', [x - 2, y - 2, bw + 4, bh + 4], flat, { ramp: 'wood', body: 2, cast: 'form' }, { group: 'corkframe' });
    add('room', [x, y, bw, bh], flat, { ramp: 'cork', body: 2, pattern: { kind: 'marks', cell: 0.015 }, cast: 'none' }, { group: 'cork' });
    for (let i = 0; i < 3; i++) {
      const pw = 9 + Math.floor(rng() * 3), ph = 11 + Math.floor(rng() * 4);
      add('room', [x + 3 + i * 14, y + 3 + Math.floor(rng() * 6), pw, ph], flat, { ramp: 'paper', body: 2 + Math.floor(rng() * 2), cast: 'form' }, { group: 'note' });
    }
    return bw;
  }
  if (kind === 'poster' && room >= 30) {
    const pw = 20 + Math.floor(rng() * 8), ph = 28;
    add('room', [x, lowTop - ph - 14, pw, ph], flat, { ramp: 'paper', body: 3, pattern: { kind: 'streaks', cell: 0.02 }, cast: 'form' }, { group: 'poster' });
    return pw;
  }
  if (kind === 'clock' && room >= 24) {
    add('room', [x, winTop + 4, 16, 16], { kind: 'round', of: 'sphere' }, { ramp: 'paper', body: 3, cast: 'form' }, { group: 'clock' });
    return 16;
  }
  if (kind === 'portrait' && room >= 30) {
    add('room', [x, lowTop - 44, 24, 32], flat, { ramp: 'wood', body: 3, cast: 'form' }, { group: 'pframe' });
    add('room', [x + 3, lowTop - 41, 18, 26], flat, { ramp: 'metal', body: 1, pattern: { kind: 'grain', cell: 0.03 }, cast: 'none' }, { group: 'portrait' });
    return 24;
  }
  if (kind === 'screen' && room >= 70) {
    add('room', [x, winTop + 2, 64, 50], flat, { ramp: 'paper', body: 4, cast: 'form' }, { group: 'screen' });
    add('room', [x - 2, winTop - 1, 68, 3], { kind: 'round', of: 'cylinderX' }, { ramp: 'metal', body: 2, cast: 'form' }, { group: 'screenroll' });
    return 64;
  }
  if (kind === 'shelves' && room >= 60) {
    const bw = 56, top = lowTop - 60;
    add('room', [x, top, bw, floor - top], flat, { ramp: 'wood', body: 1, pattern: { kind: 'boards', cell: 0.035 }, cast: 'form' }, { group: 'bookcase' });
    for (let sy = top + 4; sy < floor - 12; sy += 18) {
      add('room', [x + 3, sy, bw - 6, 13], flat, { ramp: 'books', body: 1 + Math.floor(rng() * 3), pattern: { kind: 'boards', along: 'v', cell: 0.02 }, cast: 'none' }, { group: 'books' });
      add('room', [x + 2, sy + 13, bw - 4, 3], { kind: 'plane', pitch: 55 }, { ramp: 'wood', body: 3, cast: 'form' }, { group: 'shelfboard' });
    }
    return bw;
  }
  if (kind === 'radiator') return 0;
  return 0;
}

/** Парта, скамья или полка над рядом one-way тайлов. @param {any} d @param {any} T @param {Function} add @param {any} rng @param {string[][]} cells */
function furniture(d, T, add, rng, cells) {
  const x = d.x * TILE, y = d.y * TILE, w = d.w * TILE;
  const kind = d.kind === 'desk' ? T.desk : d.kind;
  // ножки стоят на первой сплошной клетке под столешницей (ярус, шкаф или пол)
  let row = d.y + 1;
  while (row < cells.length && cells[row][d.x] !== '#' && cells[row][d.x] !== '=') row++;
  const legsTo = row * TILE, gap = legsTo - y;
  if (kind === 'shelf') {
    add('play', [x, y, w, 3], { kind: 'plane', pitch: 55 }, { ramp: 'wood', body: 3, pattern: { kind: 'boards', cell: 0.03 }, cast: 'form' }, { group: 'shelf' });
    add('play', [x + 3, y + 3, 3, 6], flat3(), { ramp: 'metal', body: 2, cast: 'form' }, { group: 'bracket' });
    add('play', [x + w - 6, y + 3, 3, 6], flat3(), { ramp: 'metal', body: 2, cast: 'form' }, { group: 'bracket' });
    return;
  }
  const top = kind === 'bench' ? 'wood' : 'wood';
  add('play', [x, y, w, 3], { kind: 'plane', pitch: 60 }, { ramp: top, body: 3, pattern: { kind: 'boards', cell: 0.03 }, cast: 'form' }, { group: kind + 'top' });
  if (kind === 'desk') add('play', [x + 2, y + 3, w - 4, 6], { kind: 'flat' }, { ramp: top, body: 1, pattern: { kind: 'boards', cell: 0.04 }, cast: 'form' }, { group: 'apron' });
  // компьютерный класс: на каждом столе мониторы, экраны чуть светятся
  if (T.name === 'lab' && kind === 'desk') for (let mx = x + 4; mx + 12 <= x + w - 2; mx += 18) {
    const mw = 11 + Math.floor(rng() * 3);
    add('play', [mx, y - 10, mw, 9], { kind: 'flat' }, { ramp: 'metal', body: 1, cast: 'none' }, { group: 'monitor' });
    add('play', [mx + 1, y - 9, mw - 2, 6], { kind: 'flat' }, { ramp: 'screen', body: 2 + Math.floor(rng() * 2), emis: 40, cast: 'none' }, { group: 'screen' });
    add('play', [mx + Math.floor(mw / 2) - 1, y - 1, 2, 1], { kind: 'flat' }, { ramp: 'metal', body: 2, cast: 'none' }, { group: 'stand' });
  }
  if (gap <= 72) {
    const lw = 2, lm = kind === 'bench' ? 'metal' : 'wood';
    add('play', [x + 3, y + 3, lw, gap - 3], { kind: 'round', of: 'cylinder' }, { ramp: lm, body: 2, cast: 'form' }, { group: 'leg' });
    add('play', [x + w - 3 - lw, y + 3, lw, gap - 3], { kind: 'round', of: 'cylinder' }, { ramp: lm, body: 2, cast: 'form' }, { group: 'leg' });
  }
}

const flat3 = () => ({ kind: 'flat' });

/** Шкаф, тумба, кафедра, стеллаж. @param {any} b @param {any} T @param {Function} add @param {any} rng */
function cabinet(b, T, add, rng) {
  const x = b.x * TILE, y = b.y * TILE, w = b.w * TILE, h = b.h * TILE;
  if (b.kind === 'room') return;
  if (b.kind === 'bookcase') {
    add('play', [x, y, w, h], { kind: 'flat' }, { ramp: 'wood', body: 1, cast: 'form' }, { group: 'bookcase' });
    for (let sy = y + 3; sy < y + h - 8; sy += 12) {
      add('play', [x + 2, sy, w - 4, 9], { kind: 'flat' }, { ramp: 'books', body: 1 + Math.floor(rng() * 3), pattern: { kind: 'boards', along: 'v', cell: 0.018 }, cast: 'none' }, { group: 'books' });
      add('play', [x + 1, sy + 9, w - 2, 3], { kind: 'plane', pitch: 55 }, { ramp: 'wood', body: 3, cast: 'form' }, { group: 'shelfboard' });
    }
    add('play', [x, y, w, 3], { kind: 'plane', pitch: 60 }, { ramp: 'wood', body: 3, cast: 'form' }, { group: 'cabtop' });
    return;
  }
  const ramp = b.kind === 'locker' ? 'metal' : b.kind === 'lectern' ? 'wood' : 'metal';
  add('play', [x, y + 3, w, h - 3], { kind: 'flat' }, { ramp, body: 2, pattern: { kind: 'panels', cell: b.kind === 'locker' ? 0.09 : 0.12 }, cast: 'form' }, { group: b.kind });
  add('play', [x, y, w, 3], { kind: 'plane', pitch: 60 }, { ramp, body: 3, cast: 'form' }, { group: 'cabtop' });
}
