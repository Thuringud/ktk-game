// @ts-check
// Студент: контроллер платформера движка плюс то, чего в нём нет — удар рюкзаком, бросок конспекта, рывок,
// «нервы», неуязвимость после урона и шкала шпаргалки.
import { createPlatformer, createHero, rampFrom, Z } from '../../engine/pixelcore.js';
import { HERO_H } from '../config.js';

export const HERO_RAMPS = {
  skin: rampFrom([0x2c1810, 0x6e4030, 0xb07858, 0xdcaa84, 0xf6dcc0], 6),
  top: rampFrom([0x1a2a4a, 0x2c4a7a, 0x4a72a8, 0x7a9ccc, 0xb4ccea], 6),     // синяя толстовка
  legs: rampFrom([0x101216, 0x22262e, 0x383e4a], 5),                        // тёмные джинсы
  hair: rampFrom([0x1e1008, 0x4a2a14, 0x7a4a24], 5),
  bag: rampFrom([0x3a0e0e, 0x7a1e1a, 0xc0382c, 0xe8705a], 5),               // красный рюкзак: акцент героя
  paper: rampFrom([0x9a968c, 0xd8d4c8, 0xfaf8f0], 4),
};

// рюкзак раскручивают за лямку: достаёт на 24 px от края тела, а не на длину руки
export const ATTACK = { time: 0.26, active: [0.05, 0.18], reach: 24, cd: 0.1 };
export const THROW = { ammo: 3, regen: 1.4, speed: 230, cd: 0.25 };
export const DASH = { time: 0.16, speed: 290, cd: 0.6 };
export const CHEAT_MAX = 100;

/**
 * @param {any} world createMoverWorld
 * @param {number} x @param {number} y ноги
 * @param {{ hp: number, onEvent: (type: string, e: any) => void, ground: (x: number, y: number) => number }} o
 */
export function createPlayer(world, x, y, o) {
  const ctl = createPlatformer(world, x - 4, y - 20, { feel: { BODY_H: 20, JUMP_SPEED: 295, RUN_MAX: 105 }, onEvent: o.onEvent });
  const fig = createHero({
    H: HERO_H, skin: HERO_RAMPS.skin, top: HERO_RAMPS.top, legs: HERO_RAMPS.legs, hair: HERO_RAMPS.hair, brow: HERO_RAMPS.hair[0],
    outline: 0x0a0c11, head: 0.36, z: Z.HERO, name: 'hero', face: true, hem: 0.4,
    cloth: { joint: 'neck', ramp: HERO_RAMPS.bag, n: 4 }, ground: o.ground,
  });
  const P = {
    ctl, fig,
    hp: o.hp, maxHp: o.hp, inv: 0, dead: false, deadT: 0,
    atkT: 0, atkCd: 0, hitIds: new Set(),
    ammo: THROW.ammo, ammoT: 0, throwCd: 0,
    dashT: 0, dashCd: 0, dashDir: 1,
    cheat: 0, coins: 0, slow: 0, wallJump: false,
    /** @type {{x:number,y:number,vx:number,vy:number,life:number,spin:number}[]} */ shots: [],
    get x() { return ctl.anim.x; },
    get y() { return ctl.anim.y; },
    get facing() { return ctl.anim.facing; },
    /** прямоугольник тела (для урона) */
    box() { const b = ctl.body; return { x: b.x, y: b.y, w: b.w, h: b.h }; },
    /** удар рюкзаком: зона перед героем в активные кадры, иначе null */
    attackBox() {
      const t = ATTACK.time - P.atkT;
      if (P.atkT <= 0 || t < ATTACK.active[0] || t > ATTACK.active[1]) return null;
      const f = ctl.anim.facing, b = ctl.body;
      return { x: f > 0 ? b.x + b.w : b.x - ATTACK.reach, y: b.y - 2, w: ATTACK.reach, h: b.h };
    },
    place(/** @type {number} */ nx, /** @type {number} */ ny) { ctl.place(nx - 4, ny - 20); fig.reset(ctl.anim.x, ctl.anim.y, 1); P.inv = 1; },
    /** урон: dir — откуда пришёл (−1/1); возвращает true, если урон прошёл */
    hurt(/** @type {number} */ dmg, /** @type {number} */ dir) {
      if (P.inv > 0 || P.dead || P.dashT > 0) return false;
      P.hp = Math.max(0, P.hp - dmg); P.inv = 1.1;
      ctl.vx = (dir || -ctl.anim.facing) * 140; ctl.vy = -170;
      o.onEvent(P.hp <= 0 ? 'hero_die' : 'hero_hurt', { x: P.x, y: P.y - 10 });
      if (P.hp <= 0) { P.dead = true; P.deadT = 0; }
      return true;
    },
    heal(/** @type {number} */ n) { P.hp = Math.min(P.maxHp, P.hp + n); },
    /**
     * @param {number} dt
     * @param {any} input
     * @param {(type: string, e: any) => void} emit
     */
    update(dt, input, emit) {
      if (P.dead) { P.deadT += dt; ctl.vx *= 0.9; ctl.update(dt, NULL_INPUT); fig.update(dt, ctl.anim); return; }
      P.inv = Math.max(0, P.inv - dt); P.atkCd = Math.max(0, P.atkCd - dt); P.throwCd = Math.max(0, P.throwCd - dt); P.dashCd = Math.max(0, P.dashCd - dt);
      if (P.ammo < THROW.ammo) { P.ammoT += dt; if (P.ammoT >= THROW.regen) { P.ammoT = 0; P.ammo++; } }
      // сонливость от «Скучной лекции»: урона нет, но бег вялый и прыжок ниже (35 px вместо 48):
      // высокие шкафы под лекцией не взять, пока её не прогонишь
      ctl.feel.RUN_MAX = P.slow > 0 ? 58 : 105; ctl.feel.JUMP_SPEED = P.slow > 0 ? 245 : 295; P.slow = Math.max(0, P.slow - dt);
      if (input.pressed('attack') && P.atkCd <= 0 && P.atkT <= 0) { P.atkT = ATTACK.time; P.hitIds.clear(); emit('swing', { x: P.x, y: P.y - 12 }); }
      if (input.pressed('throw') && P.throwCd <= 0 && P.ammo > 0) {
        P.ammo--; P.throwCd = THROW.cd; const f = ctl.anim.facing;
        P.shots.push({ x: P.x + f * 6, y: P.y - 14, vx: f * THROW.speed, vy: -30, life: 1.2, spin: 0 });
        emit('throw', { x: P.x, y: P.y - 14 });
      }
      if (input.pressed('dash') && P.dashCd <= 0) {
        P.dashT = DASH.time; P.dashCd = DASH.cd; P.dashDir = input.axisX() ? Math.sign(input.axisX()) : ctl.anim.facing;
        emit('dash', { x: P.x, y: P.y - 10 });
      }
      if (P.atkT > 0) P.atkT = Math.max(0, P.atkT - dt);
      ctl.feel.WALL_JUMP_X = P.wallJump ? 160 : 0;
      ctl.feel.WALL_SLIDE_MAX = P.wallJump ? 70 : 0;
      ctl.update(dt, input);
      if (P.dashT > 0) { P.dashT -= dt; ctl.vx = P.dashDir * DASH.speed; ctl.vy = Math.min(ctl.vy, 0) * 0.2; }
      for (const s of P.shots) { s.x += s.vx * dt; s.vy += 260 * dt; s.y += s.vy * dt; s.life -= dt; s.spin += dt * 20; if (world.tilemap.rectSolid(s.x - 2, s.y - 2, 4, 4)) s.life = 0; }
      P.shots = P.shots.filter((s) => s.life > 0);
      fig.update(dt, ctl.anim);
      // поза удара: рука с рюкзаком вперёд; движок собрал позу в update, поэтому пересобираем
      if (P.atkT > 0) {
        const k = 1 - P.atkT / ATTACK.time, R = fig.R;
        R.pose.hands[0] = 4 + 8 * Math.sin(Math.min(1, k * 1.6) * Math.PI * 0.5); R.pose.hands[1] = HERO_H * 0.55;
        R.build();
      } else if (!Number.isNaN(fig.R.pose.hands[0])) { fig.R.pose.hands[0] = NaN; fig.R.pose.hands[1] = NaN; }
    },
    /** @param {any} r */
    draw(r) {
      // мигание при неуязвимости: пропуск кадров по целым тикам, без полупрозрачности
      if (P.inv > 0 && !P.dead && Math.floor(P.inv * 15) % 2 === 1) return;
      fig.draw(r);
      const b = r.batch, f = ctl.anim.facing;
      if (P.atkT > 0) {
        const k = 1 - P.atkT / ATTACK.time, R = fig.R, sw = Math.sin(Math.min(1, k * 1.6) * Math.PI * 0.5);
        const handX = Math.round(fig.x + f * (4 + 8 * sw)), hy = Math.round(fig.y - HERO_H * 0.55);
        const hx = Math.round(fig.x + f * (6 + 17 * sw));
        b.style({ z: Z.HERO - 0.01, occ: 0, emis: 0, outline: null, shade: 'flat' });
        b.line(handX, hy, hx, hy, 1, HERO_RAMPS.bag[0]);   // лямка
        b.style({ z: Z.HERO - 0.01, occ: 0, emis: 0, outline: 0x0a0c11, shade: 'round' });
        b.rect(hx - 5, hy - 5, 10, 10, HERO_RAMPS.bag[2]);
        b.rect(hx - 3, hy - 2, 6, 2, HERO_RAMPS.bag[1]);
        // след взмаха в активные кадры: видно, докуда достаёт удар
        if (P.attackBox()) { r.fx.style({ blend: 'alpha', z: 0 }); r.fx.rect(Math.min(fig.x + f * 6, hx), hy - 1, Math.abs(hx - fig.x - f * 6), 2, 0xf4e8d8, 0.35); }
        b.style({ outline: null, shade: 'flat' });
        void R;
      }
      b.style({ z: Z.HERO - 0.02, occ: 0, emis: 0, outline: 0x3a3830, shade: 'round' });
      for (const s of P.shots) b.circle(Math.round(s.x), Math.round(s.y), 2.5, HERO_RAMPS.paper[2]);
      b.style({ outline: null, shade: 'flat' });
    },
  };
  return P;
}

const NULL_INPUT = { down: () => false, pressed: () => false, buffered: () => false, consume: () => {}, axisX: () => 0, axisY: () => 0 };
