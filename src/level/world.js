// @ts-check
// Загрузка этажа: сетка → коллизия, план → слои, палитра и свет. Запекание идёт один раз на вход в уровень.
import {
  parseGrid, createTilemap, blockoutScene, bakeScene, buildPalette, registerPalette, hexToLinear,
  shapeOf, formOf, materialOf, paintSurface, shapeMask, shapeFn, formRelief, formPlane, patternOf, Z, setFrame,
} from '../../engine/pixelcore.js';
import { W, H, TILE, FLOOR_Y } from '../config.js';
import { LEGEND } from './layout.js';
import { buildPlan } from './plan.js';
import { THEMES } from './themes.js';
import { HERO_RAMPS } from '../actors/hero.js';
import { ENEMY_RAMPS } from '../actors/enemies.js';
import { BOSS_RAMPS } from '../actors/bosses.js';

const S = setFrame(W, H);

/**
 * @param {{ id: string, theme: string, seed: number, build: () => any, extra?: (L: any, T: any) => { shapes?: any[], lamps?: any[] } }} def
 */
export function loadWorld(def) {
  const L = def.build();
  const T = THEMES[def.theme];
  const rows = L.rows();
  const grid = parseGrid(rows, /** @type {any} */ (LEGEND), { seed: def.seed });
  const start = L.marks.find((/** @type {any} */ m) => m.ch === 'S') ?? { x: 3, y: 20 };
  const extra = def.extra ? def.extra(L, T) : {};
  const plan = buildPlan(L, T, { seed: def.seed, start: [(start.x * TILE) / grid.pxW, 1], extraShapes: extra.shapes, extraLamps: extra.lamps });
  const B = blockoutScene(plan, { view: [W, H], figures: false, spare: 90, paint: { shapeOf, formOf, materialOf, paintSurface } });
  const ramps = [...Object.values(HERO_RAMPS), ...Object.values(ENEMY_RAMPS), ...Object.values(BOSS_RAMPS)];
  registerPalette('lvl-' + def.id, buildPalette({ colors: B.colors, ramps }));
  const env = B.stack.apply({ ...B.env, palette: 'lvl-' + def.id, areas: [], bloom: { halo: 0 }, lights: { dither: 0.02 } });
  const map = createTilemap(grid, { inset: 0 });
  const floor = T.ramps[T.floor.ramp], fl = T.floor;

  /** Пол и стены из клеток материала 1: сверху пол с узором темы, в сечении — бетонные слои. */
  const ground = {
    name: 'ground', paint(/** @type {any} */ ctx) {
      const P = ctx.layers.surface, s = ctx.surface, seed = ctx.seed;
      // ниже уровня пола — бетон перекрытия, выше (ярусы, ступени) — деревянные подступенки темы
      const body = shapeFn(0, 0, s.w, s.h, (/** @type {number} */ x, /** @type {number} */ y) => (s.solid[y * s.w + x] === 1 && (y >= FLOOR_Y || x < 8 || x >= s.w - 8) ? 1 : 0));
      const riser = shapeFn(0, 0, s.w, s.h, (/** @type {number} */ x, /** @type {number} */ y) => (s.solid[y * s.w + x] === 1 && y < FLOOR_Y && x >= 8 && x < s.w - 8 ? 1 : 0));
      paintSurface(P, riser, formRelief({ surface: s, round: 3, seed }), { ramp: T.ramps.wood, body: 2, pattern: patternOf('boards', { cell: [S.px(30), S.px(10)], seed: seed + 3 }), wear: 0.2, occ: 255, seed: seed + 3 }, { z: Z.SURFACE });
      const CONC = [0x1a1a1e, 0x2c2c32, 0x404048, 0x585862, 0x74747e];
      paintSurface(P, body, formRelief({ surface: s, round: 4, bumps: [[0.02 / S.k, S.len(9)], [0.06 / S.k, S.len(4)]], seed }),
        { ramp: CONC, body: 2, pattern: patternOf('courses', { cell: [S.px(40), S.px(8)], seed: seed + 1 }), wear: 0.3, occ: 255, seed: seed + 1 }, { z: Z.SURFACE });
      // верхние 3 px — покрытие пола темы (линолеум, паркет, дорожка), смотрит вверх
      const top = shapeFn(0, 0, s.w, s.h, (/** @type {number} */ x, /** @type {number} */ y) => (s.solid[y * s.w + x] === 1 && s.up[y * s.w + x] <= 3 ? 1 : 0));
      paintSurface(P, top, formPlane({ pitch: 65 }), { ramp: floor, body: 2, pattern: patternOf(/** @type {any} */ (fl.pattern), { cell: Math.round(fl.cell * 180), seed: seed + 2 }), occ: 255 }, { z: Z.SURFACE, ztest: false });
    },
  };
  /** Канцелярские кнопки: ряд блестящих шляпок с остриями вверх. */
  const tacks = {
    name: 'tacks', paint(/** @type {any} */ ctx) {
      const P = ctx.layers.surface;
      for (let ty = 0; ty < grid.h; ty++) for (let tx = 0; tx < grid.w; tx++) {
        if (grid.kinds[ty * grid.w + tx] !== 6) continue;
        const x0 = tx * TILE, y0 = ty * TILE;
        P.brush({ z: Z.PROP, occ: 0 });
        for (let i = 0; i < 2; i++) {
          const cx = x0 + 2 + i * 4;
          P.rect(cx - 1, y0 + 5, 3, 2, i ? 0xc0382c : 0x2c5cc0);
          P.rect(cx, y0 + 2, 1, 3, 0xb8bcc4);
        }
      }
    },
  };
  const baked = bakeScene({ grid, layers: B.stack.layers, stages: [ground, tacks, ...B.stages], view: [W, H], size: B.size, seed: B.seed });
  const lights = B.lamps.map((l, i) => ({ name: `lamp${i + 1}`, ...l, color: hexToLinear(l.color), kind: 'point', intensity: 1, soft: true }));
  return { L, T, grid, map, plan, B, env, baked, lights, rows, floorY: FLOOR_Y };
}
