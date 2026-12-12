// @ts-check
// Враги — бессмысленное образование. Каждый — маленький автомат состояний; рисуются примитивами батча
// (свет движок считает сам, поэтому в цвете только материал).
import { rampFrom, Z } from '../../engine/pixelcore.js';

export const ENEMY_RAMPS = {
  paper: rampFrom([0x6e6a60, 0xa8a496, 0xd6d2c4, 0xf4f2ea], 5),
  ink: rampFrom([0x0e1428, 0x1e2e5a, 0x3a56a0], 4),
  red: rampFrom([0x3a0808, 0x8a1414, 0xd23020, 0xff7a5a], 5),
  book: rampFrom([0x0e2418, 0x1e4a30, 0x387a4e, 0x62a874], 5),
  cloud: rampFrom([0x3a3448, 0x5e5670, 0x8a82a0, 0xbcb6d0], 5),
  clock: rampFrom([0x2a2a2e, 0x5a5a60, 0x9a9aa2, 0xdedee4], 5),
  brass: rampFrom([0x3a2a0a, 0x7a5a1a, 0xc09a3a, 0xf0d27a], 5),
  coffee: rampFrom([0x24120a, 0x5a2e16, 0x9a6a44, 0xe8dccc], 5),
  blue: rampFrom([0x0e1a3a, 0x1e3a7a, 0x3a6ac0, 0x8ab0ea], 5),
  cooler: rampFrom([0x2a4a6a, 0x5a8aba, 0xa8d0ee, 0xe8f6ff], 5),
};
const R = ENEMY_RAMPS, OUT = 0x14121a;

/** @typedef {{ x: number, y: number, w: number, h: number }} Box */

/**
 * @typedef {Object} Ctx
 * @property {any} hero
 * @property {any} map
 * @property {(type: string, e: any) => void} emit
 * @property {(p: any) => void} shoot   вражеский снаряд
 * @property {(e: any) => void} spawn   новый враг (листы из реферата)
 * @property {number} time
 * @property {(x: number, y: number, ms?: number) => void} hazard  чернильная лужа
 */

const G = 700;

/** простая физика ходока: гравитация, стены, разворот у края */
function walk(/** @type {any} */ e, /** @type {number} */ dt, /** @type {any} */ map, /** @type {number} */ speed, edgeTurn = true) {
  e.vy = Math.min(e.vy + G * dt, 300);
  const nx = e.x + e.dir * speed * dt;
  const half = e.w / 2;
  if (map.rectSolid(nx - half, e.y - e.h, e.w, e.h - 1)) e.dir = -e.dir;
  else if (edgeTurn && e.grounded && !map.rectSolid(nx + e.dir * half, e.y + 1, 1, 2) && !isLedge(map, nx + e.dir * half, e.y + 1)) e.dir = -e.dir;
  else e.x = nx;
  fall(e, dt, map);
}
function isLedge(/** @type {any} */ map, /** @type {number} */ x, /** @type {number} */ y) {
  const tx = Math.floor(x / 8), ty = Math.floor(y / 8);
  const k = map.grid ? map.grid.kinds[ty * map.grid.w + tx] : 0;
  return k === 2;
}
function fall(/** @type {any} */ e, /** @type {number} */ dt, /** @type {any} */ map) {
  const ny = e.y + e.vy * dt;
  e.grounded = false;
  if (e.vy >= 0 && (map.rectSolid(e.x - e.w / 2, ny, e.w, 1) || (isLedge(map, e.x, ny) && Math.floor(e.y / 8) < Math.floor(ny / 8) + 1 && e.y <= Math.floor(ny / 8) * 8 + 1))) {
    e.y = Math.floor(ny / 8) * 8; e.vy = 0; e.grounded = true;
  } else if (e.vy < 0 && map.rectSolid(e.x - e.w / 2, ny - e.h, e.w, 1)) { e.vy = 0; }
  else e.y = ny;
  if (e.y > 23 * 8 + 40) e.dead = true;
}

/** @param {any} b @param {string} st */
const style = (b, st = 'round', z = Z.ACTOR) => b.style({ z, occ: 0, emis: 0, outline: OUT, shade: st });

/** база врага */
function base(/** @type {string} */ type, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ hp) {
  return {
    type, x, y, w, h, hp, maxHp: hp, dir: -1, vx: 0, vy: 0, t: 0, grounded: false, dead: false, dying: 0, flash: 0, id: ++uid,
    contact: 1, score: 10,
    box() { return { x: this.x - this.w / 2, y: this.y - this.h, w: this.w, h: this.h }; },
  };
}
let uid = 0;

/** @type {Record<string, (x: number, y: number, opt?: any) => any>} */
export const ENEMIES = {
  // Реферат: стопка листов ползёт по полу; от удара разлетается на два листа
  r(x, y) {
    const e = Object.assign(base('r', x, y, 14, 12, 2), {
      update(/** @type {number} */ dt, /** @type {Ctx} */ c) { e.t += dt; walk(e, dt, c.map, 22); },
      onDie(/** @type {Ctx} */ c) { c.spawn(ENEMIES.sheet(e.x - 4, e.y, { dir: -1 })); c.spawn(ENEMIES.sheet(e.x + 4, e.y, { dir: 1 })); },
      draw(/** @type {any} */ r) {
        const b = r.batch, x0 = Math.round(e.x - 7), y0 = Math.round(e.y), bob = Math.floor(e.t * 6) % 2;
        style(b, 'flat');
        for (let i = 0; i < 4; i++) b.rect(x0 + (i % 2), y0 - 3 - i * 3 - (i === 3 ? bob : 0), 14, 3, R.paper[1 + (i % 2)]);
        b.style({ outline: null });
        b.rect(x0 + 3, y0 - 9, 8, 1, R.ink[1]); b.rect(x0 + 3, y0 - 6, 6, 1, R.ink[1]);
        // глаза — злая стопка
        b.rect(x0 + (e.dir > 0 ? 8 : 3), y0 - 12 - bob, 2, 2, OUT); b.rect(x0 + (e.dir > 0 ? 11 : 6), y0 - 12 - bob, 2, 2, OUT);
      },
    });
    return e;
  },
  sheet(x, y, opt = {}) {
    const e = Object.assign(base('sheet', x, y, 9, 6, 1), {
      dir: opt.dir ?? 1, vy: -120, score: 5,
      update(/** @type {number} */ dt, /** @type {Ctx} */ c) { e.t += dt; walk(e, dt, c.map, 48); },
      draw(/** @type {any} */ r) {
        const b = r.batch, x0 = Math.round(e.x - 5), y0 = Math.round(e.y), f = Math.floor(e.t * 10) % 2;
        style(b, 'flat');
        b.rect(x0, y0 - 5 - f, 10, 4, R.paper[2]);
        b.style({ outline: null });
        b.rect(x0 + 2, y0 - 4 - f, 5, 1, R.ink[1]);
        b.rect(x0 + (e.dir > 0 ? 6 : 2), y0 - 6 - f, 2, 1, OUT);
      },
    });
    return e;
  },
  // Методичка: книга прыгает к студенту и хлопает обложкой
  m(x, y) {
    const e = Object.assign(base('m', x, y, 12, 12, 2), {
      cd: 1, score: 15,
      update(/** @type {number} */ dt, /** @type {Ctx} */ c) {
        e.t += dt; e.cd -= dt;
        if (e.grounded) {
          e.vx *= 0.8;
          const dx = c.hero.x - e.x;
          if (e.cd <= 0 && Math.abs(dx) < 150) { e.dir = Math.sign(dx) || 1; e.vx = e.dir * 70; e.vy = -230; e.cd = 1.3; c.emit('book_hop', { x: e.x, y: e.y }); }
        }
        const nx = e.x + e.vx * dt;
        if (!c.map.rectSolid(nx - e.w / 2, e.y - e.h, e.w, e.h - 1)) e.x = nx; else e.vx = -e.vx;
        e.vy = Math.min(e.vy + G * dt, 300); fall(e, dt, c.map);
      },
      draw(/** @type {any} */ r) {
        const b = r.batch, x0 = Math.round(e.x), y0 = Math.round(e.y), open = !e.grounded ? Math.min(1, Math.abs(e.vy) / 150) : 0;
        style(b, 'round');
        b.rect(x0 - 6, y0 - 11, 12, 11, R.book[2]);                  // обложка
        b.style({ outline: null, shade: 'flat' });
        b.rect(x0 - 6 + (e.dir > 0 ? 0 : 10), y0 - 11, 2, 11, R.book[1]); // корешок
        b.rect(x0 - 4, y0 - 8, 8, 2, R.paper[3]);                     // наклейка
        b.rect(x0 - 3, y0 - 8, 6, 1, R.ink[1]);
        if (open > 0.2) { style(b, 'flat'); b.rect(x0 - 6 + (e.dir > 0 ? 10 : -6), y0 - 11 - Math.round(open * 5), 2, 10, R.paper[2]); }
        b.style({ outline: null });
        b.rect(x0 - 3 + e.dir, y0 - 5, 2, 2, OUT); b.rect(x0 + 1 + e.dir, y0 - 5, 2, 2, OUT);
      },
    });
    return e;
  },
  // Скучная лекция: облако реплики «бла-бла» из комикса плывёт к студенту. Не ранит, только клонит в сон:
  // рядом с ней студент медленнее бегает и ниже прыгает.
  // Слово внутри и «Z» рисует HUD (src/level/scene.js): текст должен читаться точным цветом, без света.
  l(x, y) {
    const e = Object.assign(base('l', x, y - 30, 28, 18, 3), {
      y0: y - 30, aura: 52, score: 20, contact: 0,
      update(/** @type {number} */ dt, /** @type {Ctx} */ c) {
        e.t += dt;
        const dx = c.hero.x - e.x, dy = c.hero.y - 26 - e.y;
        if (Math.abs(dx) < 220) { e.x += Math.sign(dx) * 20 * dt; e.y0 += Math.sign(dy) * 8 * dt; }
        e.y = e.y0 + Math.round(Math.sin(e.t * 2) * 3);
        e.dir = Math.sign(dx) || 1;
        const d = Math.hypot(dx, c.hero.y - 12 - (e.y - 9));
        if (d < e.aura) c.hero.slow = 0.3;
      },
      draw(/** @type {any} */ r) {
        const b = r.batch, x0 = Math.round(e.x), y0 = Math.round(e.y), f = e.dir;
        // облако: контур, белое поле со скруглёнными углами, хвостик к студенту
        b.style({ z: Z.ACTOR, occ: 0, emis: 0, outline: null, shade: 'flat' });
        b.rect(x0 - 14, y0 - 17, 28, 14, OUT);
        b.rect(x0 - 13, y0 - 16, 26, 12, R.paper[3]);
        for (const [cx, cy] of [[-14, -17], [13, -17], [-14, -4], [13, -4]]) b.rect(x0 + cx, y0 + cy, 1, 1, R.cloud[1]);
        const tx = x0 + f * 6;
        b.tri(tx - 3, y0 - 4, tx + 3, y0 - 4, tx + f * 7, y0 + 2, OUT);
        b.tri(tx - 2, y0 - 5, tx + 2, y0 - 5, tx + f * 5, y0 + 0, R.paper[3]);
        // аура сонливости: тусклое кольцо — граница, где герой замедляется
        r.fx.style({ blend: 'alpha', z: 0.5 });
        r.fx.ring(x0, y0 - 9, e.aura, 1, 0x8a82a0, 0.2);
        r.fx.style({ z: 0 });
      },
      label: true,
    });
    return e;
  },
  // Перекличка: лазерная указка на штативе; прицел, затем луч
  u(x, y, opt = {}) {
    const e = Object.assign(base('u', x, y, 10, 16, 3), {
      phase: 'idle', pt: 1 + (opt.delay ?? 0), aim: 0, score: 20, contact: 0, beam: { x0: 0, y0: 0, x1: 0, y1: 0 },
      update(/** @type {number} */ dt, /** @type {Ctx} */ c) {
        e.t += dt; e.pt -= dt;
        const ox = e.x, oy = e.y - 15;
        if (e.phase === 'idle' && e.pt <= 0 && Math.abs(c.hero.x - e.x) < 200) { e.phase = 'aim'; e.pt = 0.7; e.aim = Math.atan2(c.hero.y - 12 - oy, c.hero.x - ox); c.emit('aim', { x: ox, y: oy }); }
        else if (e.phase === 'aim') { const want = Math.atan2(c.hero.y - 12 - oy, c.hero.x - ox); e.aim += Math.max(-1.2 * dt, Math.min(1.2 * dt, want - e.aim)); if (e.pt <= 0) { e.phase = 'fire'; e.pt = 0.3; c.emit('laser', { x: ox, y: oy }); } }
        else if (e.phase === 'fire') {
          const len = castLen(c.map, ox, oy, e.aim, 260);
          e.beam = { x0: ox, y0: oy, x1: ox + Math.cos(e.aim) * len, y1: oy + Math.sin(e.aim) * len };
          if (segHitsBox(e.beam, c.hero.box())) c.hero.hurt(1, Math.sign(Math.cos(e.aim)));
          if (e.pt <= 0) { e.phase = 'idle'; e.pt = 1.8; }
        }
        e.dir = Math.cos(e.aim) >= 0 ? 1 : -1;
      },
      draw(/** @type {any} */ r) {
        const b = r.batch, x0 = Math.round(e.x), y0 = Math.round(e.y);
        style(b, 'flat');
        b.line(x0, y0 - 14, x0 - 5, y0, 1, R.clock[1]); b.line(x0, y0 - 14, x0 + 5, y0, 1, R.clock[1]); b.line(x0, y0 - 14, x0, y0, 1, R.clock[1]);
        style(b, 'round');
        const cx = x0 + Math.round(Math.cos(e.aim) * 5), cy = y0 - 15 + Math.round(Math.sin(e.aim) * 5);
        b.line(x0, y0 - 15, cx, cy, 2, R.clock[2]);
        b.style({ outline: null, emis: e.phase === 'idle' ? 30 : 160 });
        b.rect(cx - 1, cy - 1, 2, 2, R.red[3]);
        b.style({ emis: 0 });
        if (e.phase === 'aim') {
          r.fx.style({ blend: 'add', z: 0 });
          const a = Math.floor(e.t * 20) % 2 ? 0.35 : 0.2;
          r.fx.line(x0, y0 - 15, x0 + Math.cos(e.aim) * 240, y0 - 15 + Math.sin(e.aim) * 240, 1, 0xff3020, a);
        } else if (e.phase === 'fire') {
          r.fx.style({ blend: 'add', z: 0, gain: 2 });
          r.fx.line(e.beam.x0, e.beam.y0, e.beam.x1, e.beam.y1, 3, 0xff4030, 0.9);
          r.fx.style({ gain: 1 });
          r.addLight({ x: e.beam.x1, y: e.beam.y1, color: [1, 0.15, 0.08], intensity: 1.2, radius: 30, kind: 'glow' });
        }
      },
    });
    return e;
  },
  // Дедлайн: будильник гонится за студентом и взрывается
  d(x, y) {
    const e = Object.assign(base('d', x, y - 20, 14, 14, 2), {
      phase: 'idle', fuse: 3.2, score: 25,
      update(/** @type {number} */ dt, /** @type {Ctx} */ c) {
        e.t += dt;
        const dx = c.hero.x - e.x, dy = c.hero.y - 12 - (e.y - 7);
        if (e.phase === 'idle') { e.y += Math.sin(e.t * 3) * 0.2; if (Math.abs(dx) < 130) { e.phase = 'chase'; c.emit('alarm', { x: e.x, y: e.y }); } }
        else if (e.phase === 'chase') {
          const d = Math.hypot(dx, dy) || 1;
          e.x += (dx / d) * 62 * dt; e.y += (dy / d) * 62 * dt; e.fuse -= dt; e.dir = Math.sign(dx) || 1;
          if (e.fuse <= 0 || d < 10) { e.phase = 'boom'; e.pt = 0.3; c.emit('explode', { x: e.x, y: e.y - 7 }); if (Math.hypot(dx, dy) < 30) c.hero.hurt(1, Math.sign(dx)); }
        } else if (e.phase === 'boom') { e.pt -= dt; if (e.pt <= 0) { e.dead = true; e.noScore = true; } }
      },
      draw(/** @type {any} */ r) {
        const b = r.batch, x0 = Math.round(e.x), y0 = Math.round(e.y - 7);
        if (e.phase === 'boom') { r.fx.style({ blend: 'add', z: 0, gain: 2 }); r.fx.circle(x0, y0, 10 + (0.3 - e.pt) * 60, 0xffa040, e.pt * 2.5); r.fx.style({ gain: 1 }); r.addLight({ x: x0, y: y0, color: [1, 0.5, 0.15], intensity: 2, radius: 60, kind: 'glow' }); return; }
        const hot = e.phase === 'chase' && e.fuse < 1.2 && Math.floor(e.t * 12) % 2 === 0;
        style(b, 'round');
        b.circle(x0 - 5, y0 - 7, 2.5, R.brass[2]); b.circle(x0 + 5, y0 - 7, 2.5, R.brass[2]);   // звонки
        b.circle(x0, y0, 6.5, hot ? R.red[2] : R.clock[2]);
        b.style({ outline: null, shade: 'flat' });
        b.circle(x0, y0, 4.5, R.paper[3]);
        const a = e.t * (e.phase === 'chase' ? 12 : 2);
        b.line(x0, y0, x0 + Math.round(Math.cos(a) * 4), y0 + Math.round(Math.sin(a) * 4), 1, OUT);
        b.line(x0, y0, x0 + Math.round(Math.cos(a / 12) * 3), y0 + Math.round(Math.sin(a / 12) * 3), 1, R.red[1]);
        b.line(x0 - 4, y0 + 6, x0 - 6, y0 + 8, 1, OUT); b.line(x0 + 4, y0 + 6, x0 + 6, y0 + 8, 1, OUT);
        if (hot) r.addLight({ x: x0, y: y0, color: [1, 0.2, 0.1], intensity: 0.8, radius: 24, kind: 'glow' });
      },
    });
    return e;
  },
  // Переписать от руки: ручка ходит и оставляет чернильные лужи
  p(x, y) {
    const e = Object.assign(base('p', x, y, 16, 8, 2), {
      drop: 0, score: 15,
      update(/** @type {number} */ dt, /** @type {Ctx} */ c) {
        e.t += dt; walk(e, dt, c.map, 34);
        e.drop -= dt; if (e.drop <= 0 && e.grounded) { e.drop = 0.35; c.hazard(e.x - e.dir * 8, e.y, 2600); }
      },
      draw(/** @type {any} */ r) {
        const b = r.batch, x0 = Math.round(e.x), y0 = Math.round(e.y) - 4, f = e.dir, wob = Math.floor(e.t * 8) % 2;
        style(b, 'round');
        b.capsule(x0 - f * 8, y0 - 2 - wob, x0 + f * 5, y0, 2.5, 2.5, R.blue[2]);
        b.style({ outline: null, shade: 'flat' });
        b.tri(x0 + f * 5, y0 - 2, x0 + f * 5, y0 + 2, x0 + f * 9, y0 + 2, R.clock[3]);
        b.rect(x0 - f * 9 - (f > 0 ? 0 : 2), y0 - 4 - wob, 3, 3, R.blue[0]);
        b.rect(x0 - f * 2, y0 - 3 - wob, 2, 1, OUT);
      },
    });
    return e;
  },
  // Пересдача: листок с двойкой; падает и через две секунды встаёт, если не добить лежачего
  x(x, y) {
    const e = Object.assign(base('x', x, y, 12, 16, 2), {
      down: 0, revived: false, score: 25,
      update(/** @type {number} */ dt, /** @type {Ctx} */ c) {
        e.t += dt;
        if (e.down > 0) { e.down -= dt; e.contact = 0; fall(e, dt, c.map); e.vy = Math.min(e.vy + G * dt, 300); if (e.down <= 0) { e.hp = 2; e.contact = 1; e.revived = true; c.emit('revive', { x: e.x, y: e.y }); } return; }
        walk(e, dt, c.map, e.revived ? 40 : 28);
      },
      /** вместо смерти — падает, если ещё не вставал */
      onLethal(/** @type {Ctx} */ c) { if (e.revived || e.down > 0) return false; e.down = 2; e.hp = 1; c.emit('fall_down', { x: e.x, y: e.y }); return true; },
      draw(/** @type {any} */ r) {
        const b = r.batch, x0 = Math.round(e.x), y0 = Math.round(e.y);
        style(b, 'flat');
        if (e.down > 0) {
          b.rect(x0 - 8, y0 - 4, 16, 4, R.paper[2]);
          b.style({ outline: null }); b.rect(x0 - 2, y0 - 3, 3, 2, R.red[2]);
          if (e.down < 0.8 && Math.floor(e.t * 10) % 2) { r.fx.style({ blend: 'add', z: 0 }); r.fx.rect(x0 - 8, y0 - 5, 16, 5, 0xff5030, 0.4); }
          return;
        }
        const sw = Math.floor(e.t * 6) % 2;
        b.rect(x0 - 6, y0 - 16, 12, 15, R.paper[e.revived ? 1 : 2]);
        b.style({ outline: null });
        // красная «2»
        b.rect(x0 - 3, y0 - 14, 5, 1, R.red[2]); b.rect(x0 + 1, y0 - 13, 1, 2, R.red[2]); b.rect(x0 - 3, y0 - 11, 5, 1, R.red[2]);
        b.rect(x0 - 3, y0 - 10, 1, 2, R.red[2]); b.rect(x0 - 3, y0 - 8, 5, 1, R.red[2]);
        b.rect(x0 - 4 + sw, y0 - 1, 2, 1, OUT); b.rect(x0 + 2 - sw, y0 - 1, 2, 1, OUT);
        b.rect(x0 + (e.dir > 0 ? 2 : -4), y0 - 5, 2, 1, OUT);
      },
    });
    return e;
  },
};

/** длина луча до стены */
export function castLen(/** @type {any} */ map, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ a, /** @type {number} */ max) {
  const dx = Math.cos(a), dy = Math.sin(a);
  for (let d = 4; d < max; d += 2) if (map.rectSolid(x + dx * d, y + dy * d, 1, 1)) return d;
  return max;
}
/** пересекает ли отрезок прямоугольник (выборка по точкам: луч толщиной 3 px) */
export function segHitsBox(/** @type {any} */ s, /** @type {Box} */ b) {
  const n = Math.ceil(Math.hypot(s.x1 - s.x0, s.y1 - s.y0) / 3);
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = s.x0 + (s.x1 - s.x0) * t, y = s.y0 + (s.y1 - s.y0) * t;
    if (x >= b.x - 1 && x <= b.x + b.w + 1 && y >= b.y - 1 && y <= b.y + b.h + 1) return true;
  }
  return false;
}
export const overlap = (/** @type {Box} */ a, /** @type {Box} */ b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
