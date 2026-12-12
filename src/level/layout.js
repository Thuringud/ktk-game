// @ts-check
// Уровень описывается командами (пол, яма, парта, шкаф, враг), а не 23 строками по 200 символов: так проще
// двигать препятствия при балансе. На выходе — строки для parseGrid движка.
import { ROWS, FLOOR_ROW } from '../config.js';

/** Легенда клеток: [TILE, материал]. Материал 1 — пол и стены, 2 — мебель, 3 — канцелярские кнопки. */
export const LEGEND = {
  '#': [1, 1],   // SOLID, пол/стена
  '=': [1, 2],   // SOLID, шкаф/тумба
  '-': [2, 1],   // ONEWAY, парта
  '_': [2, 2],   // ONEWAY, полка
  'H': [3, 0],   // LADDER, стремянка
  '^': [6, 3],   // HAZARD, кнопки
};

/**
 * @param {number} width ширина в тайлах
 */
export function createLayout(width) {
  const cells = Array.from({ length: ROWS }, () => new Array(width).fill('.'));
  const set = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ ch) => {
    if (x >= 0 && x < width && y >= 0 && y < ROWS) cells[y][x] = ch;
  };
  // пол и боковые стены
  for (let y = FLOOR_ROW; y < ROWS; y++) for (let x = 0; x < width; x++) set(x, y, '#');
  for (let y = 0; y < ROWS; y++) { set(0, y, '#'); set(width - 1, y, '#'); }

  const L = {
    width,
    /** @type {{ x: number, w: number }[]} */ pits: [],
    /** @type {{ x: number, y: number, w: number, kind: string }[]} */ ledges: [],
    /** @type {{ x: number, y: number, w: number, h: number, kind: string }[]} */ blocks: [],
    /** @type {{ x: number, y0: number, y1: number }[]} */ ladders: [],
    /** @type {{ x: number, y: number, ch: string, opt?: any }[]} */ marks: [],
    /** @type {{ x0: number, x1: number }} */ arena: { x0: width, x1: width },
    /** яма в полу: x, ширина */
    pit(/** @type {number} */ x, /** @type {number} */ w) { for (let i = 0; i < w; i++) for (let y = FLOOR_ROW; y < ROWS; y++) set(x + i, y, '.'); L.pits.push({ x, w }); return L; },
    /** парта (проходится снизу); row — ряд столешницы */
    desk(/** @type {number} */ x, /** @type {number} */ row, /** @type {number} */ w, kind = 'desk') { for (let i = 0; i < w; i++) set(x + i, row, kind === 'shelf' ? '_' : '-'); L.ledges.push({ x, y: row, w, kind }); return L; },
    /** сплошной предмет: шкаф, тумба, кафедра */
    block(/** @type {number} */ x, /** @type {number} */ row, /** @type {number} */ w, /** @type {number} */ h, kind = 'cabinet') {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, row + j, kind === 'wall' ? '#' : '=');
      L.blocks.push({ x, y: row, w, h, kind }); return L;
    },
    /** ступенька из пола (часть пола, тот же материал) */
    step(/** @type {number} */ x, /** @type {number} */ w, /** @type {number} */ h) { for (let j = 1; j <= h; j++) for (let i = 0; i < w; i++) set(x + i, FLOOR_ROW - j, '#'); return L; },
    ladder(/** @type {number} */ x, /** @type {number} */ y0, /** @type {number} */ y1) { for (let y = y0; y <= y1; y++) set(x, y, 'H'); L.ladders.push({ x, y0, y1 }); return L; },
    /** кнопки на полу: урон при касании */
    tacks(/** @type {number} */ x, /** @type {number} */ w, row = FLOOR_ROW - 1) { for (let i = 0; i < w; i++) set(x + i, row, '^'); return L; },
    /** метка сущности (враг, кофе, чекпоинт): стоит НА ряду row (ноги на верхней грани row+1) */
    mark(/** @type {number} */ x, /** @type {number} */ row, /** @type {string} */ ch, opt) { L.marks.push({ x, y: row, ch, opt }); return L; },
    /** арена босса: от x0 до конца уровня */
    bossArena(/** @type {number} */ x0) { L.arena = { x0, x1: width }; return L; },
    rows() { return cells.map((r) => r.join('')); },
    cells,
  };
  return L;
}
