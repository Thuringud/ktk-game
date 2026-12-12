// @ts-check
// Боссы-преподаватели. Пока это собирательные образы в слотах: когда придёт список от пользователя, меняются имя,
// одежда, реплики и тема атак, а паттерны остаются.
import { rampFrom, createBiped, Z } from '../../engine/pixelcore.js';
import { ENEMIES, ENEMY_RAMPS, castLen, segHitsBox } from './enemies.js';

export const BOSS_RAMPS = {
  skinA: rampFrom([0x2a1810, 0x6a4232, 0xa87a5e, 0xd8ae8e, 0xf2d6bc], 6),
  suit: rampFrom([0x14161c, 0x262a34, 0x3c4250, 0x5a6272, 0x7e8898], 6),
  cardigan: rampFrom([0x2a1430, 0x4a2654, 0x6e3e7c, 0x9662a4, 0xbe92c8], 6),
  coat: rampFrom([0x6a6a66, 0x9a9a94, 0xc4c4bc, 0xe6e6de, 0xfafaf4], 6),
  grey: rampFrom([0x2e2e30, 0x4e4e52, 0x76767c, 0xa0a0a6, 0xcacad0], 6),
  skirt: rampFrom([0x101418, 0x1e2630, 0x303c4a], 5),
  hairG: rampFrom([0x4a4a4e, 0x8a8a90, 0xc6c6cc], 5),
  hairB: rampFrom([0x140a06, 0x341a0e, 0x5a301a], 5),
  hairR: rampFrom([0x3a0e06, 0x7a2410, 0xb8481e], 5),
  gold: rampFrom([0x3a2a06, 0x7a5a14, 0xc89a2a, 0xf6d870], 5),
  dean: rampFrom([0x1a0a0c, 0x34141a, 0x56222a, 0x7a3440, 0xa04e58], 6),
};
const BR = BOSS_RAMPS, ER = ENEMY_RAMPS, OUT = 0x0c0a10;

/**
 * Общее у всех боссов: тело-биped, здоровье, реплики, мигание, смерть.
 * @param {{ title: string, hp: number, x: number, y: number, H: number, skin: number[], top: number[], legs: number[], hair?: number[], head?: number, build?: number, hem?: number, over?: number[], defeat: string, lines: string[] }} o
 */
function teacher(o) {
  const R = createBiped({ H: o.H, skin: o.skin, top: o.top, legs: o.legs, hair: o.hair, outline: OUT, head: o.head ?? 0.24, build: o.build ?? 1.1, hem: o.hem ?? 0.36, over: o.over, z: Z.ACTOR + 0.01, face: true, brow: OUT });
  const B = {
    R, title: o.title, hp: o.hp, maxHp: o.hp, x: o.x, y: o.y, w: 16, h: o.H, dir: -1, t: 0, st: 'intro', stT: 1.2,
    dead: false, dying: 0, flash: 0, contact: true, say: '', sayT: 0, defeat: o.defeat, lines: o.lines, lineI: 0, inv: 0,
    walk: 0, armRaise: 0, hurtT: 0,
    talk(/** @type {string} */ s, dur = 2.2) { B.say = s; B.sayT = dur; },
    nextLine() { B.talk(B.lines[B.lineI++ % B.lines.length]); },
    boxes() { return B.dying ? [] : [{ x: B.x - B.w / 2, y: B.y - B.h, w: B.w, h: B.h, part: 0 }]; },
    damage(/** @type {number} */ n, /** @type {any} */ c) {
      if (B.dying || B.inv > 0) return;
      B.hp -= n; B.flash = 0.15; B.hurtT = 0.2; B.inv = 0.35; c.emit('boss_hit', { x: B.x, y: B.y - B.h / 2 });
      if (B.hp <= 0) { B.dying = 0.01; B.contact = false; B.talk(o.defeat, 3); }
    },
    /** общий тик: таймеры, смерть; true — босс занят смертью */
    tick(/** @type {number} */ dt) {
      B.t += dt; B.sayT = Math.max(0, B.sayT - dt); B.flash = Math.max(0, B.flash - dt); B.inv = Math.max(0, B.inv - dt); B.hurtT = Math.max(0, B.hurtT - dt);
      if (B.dying) { B.dying += dt; if (B.dying > 1.6) B.dead = true; return true; }
      return false;
    },
    /** поза и отрисовка тела */
    drawBody(/** @type {any} */ r, extra = (/** @type {any} */ _r) => {}) {
      const P = R.pose;
      P.turn = B.dir; P.legs = Math.abs(B.walk) > 0.5 ? 'walk' : 'stand'; P.stride = (B.x / (o.H * 0.9)) % 1;
      if (P.stride < 0) P.stride += 1;
      if (B.dying) { P.legs = 'kneel'; P.bow = Math.min(0.6, B.dying); }
      else P.bow = B.hurtT > 0 ? -0.15 : 0;
      if (B.armRaise > 0) { P.hands[0] = 6; P.hands[1] = o.H * (0.6 + 0.35 * B.armRaise); } else { P.hands[0] = NaN; P.hands[1] = NaN; }
      R.build();
      if (B.flash > 0 && Math.floor(B.flash * 40) % 2) return;
      R.draw(r, Math.round(B.x), Math.round(B.y));
      extra(r);
    },
  };
  return B;
}

/** снаряд «бумага»: летит по дуге, отбивается рюкзаком обратно в босса */
function paper(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ vx, /** @type {number} */ vy, o = {}) {
  return { x, y, vx, vy, g: o.g ?? 300, r: o.r ?? 4, life: 3, reflect: o.reflect ?? true, c: o.c ?? ER.paper[3], kind: o.kind ?? 'paper',
    draw(/** @type {any} */ r, /** @type {any} */ s) {
      const b = r.batch, x0 = Math.round(s.x), y0 = Math.round(s.y), f = Math.floor(s.t * 10) % 2;
      b.style({ z: Z.ACTOR - 0.02, occ: 0, emis: s.mine ? 60 : 0, outline: OUT, shade: 'flat' });
      if (s.kind === 'book') { b.rect(x0 - 4, y0 - 3 - f, 8, 6, ER.book[2]); b.style({ outline: null }); b.rect(x0 - 2, y0 - 1 - f, 4, 1, ER.paper[3]); }
      else if (s.kind === 'form') { b.rect(x0 - 6, y0 - 7, 12, 14, s.mine ? 0xfff0a0 : ER.paper[3]); b.style({ outline: null }); for (let i = 0; i < 4; i++) b.rect(x0 - 4, y0 - 5 + i * 3, 8, 1, ER.ink[1]); }
      else if (s.kind === 'two') { b.rect(x0 - 5, y0 - 6, 10, 12, ER.red[2]); b.style({ outline: null }); b.rect(x0 - 2, y0 - 4, 4, 1, ER.paper[3]); b.rect(x0 + 1, y0 - 3, 1, 2, ER.paper[3]); b.rect(x0 - 2, y0 - 1, 4, 1, ER.paper[3]); b.rect(x0 - 2, y0, 1, 2, ER.paper[3]); b.rect(x0 - 2, y0 + 2, 4, 1, ER.paper[3]); }
      else if (s.kind === 'bla') { b.rect(x0 - 6, y0 - 3, 12, 6, ER.cloud[3]); b.style({ outline: null }); b.rect(x0 - 4, y0 - 1, 2, 2, OUT); b.rect(x0 - 1, y0 - 1, 2, 2, OUT); b.rect(x0 + 2, y0 - 1, 2, 2, OUT); }
      else if (s.kind === 'stamp') { b.rect(x0 - 5, y0 - 8, 10, 4, ER.clock[1]); b.rect(x0 - 2, y0 - 12, 4, 4, 0x6a3a20); b.style({ outline: null, emis: 40 }); b.rect(x0 - 5, y0 - 4, 10, 2, ER.red[2]); }
      else if (s.kind === 'order') { b.rect(x0 - 7, y0 - 5, 14, 10, ER.paper[3]); b.style({ outline: null }); b.rect(x0 - 5, y0 - 3, 10, 1, ER.ink[2]); b.rect(x0 - 5, y0 - 1, 8, 1, ER.ink[1]); b.rect(x0 + 1, y0 + 2, 4, 2, ER.red[2]); }
      else { b.rect(x0 - 3, y0 - 3, 6, 6, s.c); }
      b.style({ emis: 0, outline: null });
    } };
}

/** то, что падает сверху с предупреждением-тенью на полу */
function dropper(/** @type {number} */ x, /** @type {number} */ floorY, /** @type {number} */ delay, /** @type {string} */ kind, o = {}) {
  const s = paper(x, -10, 0, 0, { g: 0, reflect: false, kind, r: o.r ?? 5 });
  const baseDraw = s.draw;
  return Object.assign(s, {
    delay, ghost: true, life: delay + 2.5, landed: false, dmg: 1,
    update(/** @type {number} */ dt, /** @type {any} */ c, /** @type {any} */ q) {
      if (q.t < q.delay) { q.y = -10; q.vy = 0; return; }
      if (!q.landed) { q.vy = Math.min(q.vy + 900 * dt, 420); if (q.y >= floorY - q.r) { q.y = floorY - q.r; q.vy = 0; q.landed = true; q.life = Math.min(q.life, 0.25); c.emit('land', { x: q.x, y: floorY, hard: true }); c.shakeCam(3); if (o.onLand) o.onLand(q, c); } }
    },
    draw(/** @type {any} */ r, /** @type {any} */ q) {
      if (q.t < q.delay) { // тень-предупреждение растёт
        const k = q.t / q.delay;
        r.fx.style({ blend: 'alpha', z: 0.41 }); r.fx.ellipse(q.x, floorY - 1, 3 + 5 * k, 1.5, 0x200808, 0.5 + 0.4 * k); r.fx.style({ z: 0 });
        return;
      }
      baseDraw(r, q);
    },
  });
}

/** @type {Record<string, (a: { x: number, y: number, x0: number, x1: number, floorY: number }, c: any) => any>} */
export const BOSSES = {
  // Слот 1 — «Методистка»: кидает методички веером, требует заполнить анкету (отбивается), сыплет рефератами
  b1(a, c) {
    const B = teacher({ title: 'МЕТОДИСТКА', hp: 16, x: a.x, y: a.y, H: 38, skin: BR.skinA, top: BR.cardigan, legs: BR.skirt, hair: BR.hairR, hem: 0.12, head: 0.25,
      defeat: 'Ладно... методичку можно не покупать.', lines: ['Где ваша методичка?', 'Анкету заполнили?', 'По образцу! Только по образцу!', 'Это есть в методичке!'] });
    let atk = 0;
    B.nextLine();
    return Object.assign(B, {
      update(/** @type {number} */ dt) {
        if (B.tick(dt)) return;
        const hx = c.hero.x;
        B.stT -= dt; B.armRaise = Math.max(0, B.armRaise - dt * 3);
        if (B.st === 'intro') { if (B.stT <= 0) { B.st = 'walk'; B.stT = 1.6; } return; }
        if (B.st === 'walk') {
          B.dir = hx < B.x ? -1 : 1;
          const tx = Math.max(a.x0 + 40, Math.min(a.x1 - 40, hx - B.dir * 70));
          B.walk = Math.sign(tx - B.x) * 45; B.x += B.walk * dt;
          if (Math.abs(tx - B.x) < 3) B.walk = 0;
          if (B.stT <= 0) { B.walk = 0; B.st = ['fan', 'form', 'stack'][atk++ % 3]; B.stT = 0.6; if (atk % 2 === 0) B.nextLine(); }
        } else if (B.st === 'fan') {
          B.armRaise = 1;
          if (B.stT <= 0) { const n = B.hp < 7 ? 5 : 3; for (let i = 0; i < n; i++) c.shoot(paper(B.x, B.y - 30, B.dir * (60 + i * 45), -210 + i * 15, { kind: 'book', reflect: false })); c.emit('throw', { x: B.x, y: B.y - 30 }); B.st = 'walk'; B.stT = 1.6; }
        } else if (B.st === 'form') {
          B.armRaise = 1;
          if (B.stT <= 0) { c.shoot(paper(B.x + B.dir * 8, B.y - 24, B.dir * 70, 0, { kind: 'form', g: 0, r: 6 })); B.talk('Анкету! Сдайте анкету!'); B.st = 'walk'; B.stT = 2.2; }
        } else if (B.st === 'stack') {
          if (B.stT <= 0) { c.spawn(ENEMIES.sheet(B.x - 10, B.y, { dir: -1 })); c.spawn(ENEMIES.sheet(B.x + 10, B.y, { dir: 1 })); c.shakeCam(3); c.emit('land', { x: B.x, y: B.y, hard: true }); B.st = 'walk'; B.stT = 1.8; }
        }
      },
      draw(/** @type {any} */ r) {
        B.drawBody(r, () => {
          const b = r.batch; b.style({ z: Z.ACTOR, occ: 0, emis: 0, outline: OUT, shade: 'flat' });
          // очки
          b.style({ outline: null }); b.rect(Math.round(B.x) + (B.dir > 0 ? 1 : -4), Math.round(B.y - B.h * 0.86), 4, 1, 0x1a1418);
        });
      },
    });
  },

  // Слот 2 — «Лектор»: волны «бла» поперёк аудитории; клонит в сон; уязвим, когда пьёт воду
  b2(a, c) {
    const B = teacher({ title: 'ЛЕКТОР', hp: 20, x: a.x, y: a.y, H: 42, skin: BR.skinA, top: BR.suit, legs: BR.suit, hair: BR.hairG, head: 0.22, build: 1.2,
      defeat: 'Звонок... Все свободны.', lines: ['Запишите дословно...', 'Это будет на экзамене.', 'Как я уже говорил сорок минут назад...', 'Не отвлекаемся!', 'Продолжаем. Глава двадцать семь.'] });
    let atk = 0, waveT = 0;
    B.nextLine();
    return Object.assign(B, {
      water: 0,
      boxes() { return B.dying ? [] : [{ x: B.x - B.w / 2, y: B.y - B.h, w: B.w, h: B.h, part: 0, weak: B.water > 0 || B.hp > B.maxHp - 3 ? true : B.st !== 'lecture' }]; },
      update(/** @type {number} */ dt) {
        if (B.tick(dt)) return;
        B.stT -= dt; B.armRaise = Math.max(0, B.armRaise - dt * 2);
        c.hero.slow = Math.max(c.hero.slow, B.st === 'lecture' ? 0.05 : 0);
        if (B.st === 'intro') { if (B.stT <= 0) { B.st = 'lecture'; B.stT = 4; } return; }
        B.dir = c.hero.x < B.x ? -1 : 1;
        if (B.st === 'lecture') {
          waveT -= dt;
          if (waveT <= 0) {
            waveT = B.hp < 9 ? 0.55 : 0.8;
            const lane = (atk++ % 3), y = a.floorY - 10 - lane * 22, ph = atk;
            const s = paper(B.x + B.dir * 10, y, B.dir * 95, 0, { g: 0, kind: 'bla', reflect: true, r: 5 });
            s.update = (/** @type {number} */ _dt, /** @type {any} */ _c, /** @type {any} */ q) => { q.y = y + Math.sin(q.t * 5 + ph) * 8; };
            c.shoot(s);
            if (atk % 5 === 0) B.nextLine();
          }
          if (B.stT <= 0) { B.st = 'water'; B.stT = 2.6; B.water = 2.6; B.talk('*пьёт воду*', 2.4); }
        } else if (B.st === 'water') {
          B.water -= dt; B.armRaise = 1;
          if (B.stT <= 0) { B.st = 'move'; B.stT = 1.2; B.tx = B.x < (a.x0 + a.x1) / 2 ? a.x1 - 50 : a.x0 + 50; }
        } else if (B.st === 'move') {
          B.walk = Math.sign(B.tx - B.x) * 70; B.x += B.walk * dt;
          if (Math.abs(B.tx - B.x) < 3 || B.stT <= 0) { B.walk = 0; B.st = 'lecture'; B.stT = B.hp < 9 ? 3.2 : 4.2; }
        }
      },
      draw(/** @type {any} */ r) {
        B.drawBody(r, () => {
          const b = r.batch;
          if (B.st === 'water') { b.style({ z: Z.ACTOR, occ: 0, emis: 0, outline: OUT, shade: 'round' }); b.rect(Math.round(B.x + B.dir * 6) - 2, Math.round(B.y - B.h * 0.9), 4, 7, ER.cooler[2]); }
          b.style({ outline: null, shade: 'flat' }); b.rect(Math.round(B.x) - 3, Math.round(B.y - B.h * 0.6), 6, 2, 0x8a1414); // галстук
        });
        // сонная виньетка: вокруг арены тянет в дрёму
        if (B.st === 'lecture') { r.fx.style({ blend: 'alpha', z: 0 }); const k = 0.12 + 0.05 * Math.sin(B.t * 2); r.fx.rect(r.camera.x, r.camera.y, 320, 10, 0x1a1428, k); r.fx.rect(r.camera.x, r.camera.y + 170, 320, 10, 0x1a1428, k); }
      },
    });
  },

  // Слот 3 — «Преподаватель с презентацией»: лазерная указка по полу, падающие слайды, кликер
  b3(a, c) {
    const B = teacher({ title: 'ПРЕЗЕНТАТОР', hp: 22, x: a.x, y: a.y, H: 40, skin: BR.skinA, top: BR.grey, legs: BR.suit, hair: BR.hairB, head: 0.23,
      defeat: 'Следующий слайд... последний. Вопросы?', lines: ['Слайд сто сорок два!', 'Читаю со слайда!', 'Мелко? Подойдите ближе!', 'Пропускаем, это вам не надо.'] });
    let atk = 0;
    B.nextLine();
    return Object.assign(B, {
      beam: null, sweep: 0,
      update(/** @type {number} */ dt) {
        if (B.tick(dt)) return;
        B.stT -= dt; B.armRaise = Math.max(0, B.armRaise - dt * 2); B.beam = null;
        if (B.st === 'intro') { if (B.stT <= 0) { B.st = 'walk'; B.stT = 1.4; } return; }
        if (B.st === 'walk') {
          B.dir = c.hero.x < B.x ? -1 : 1;
          const tx = B.x < (a.x0 + a.x1) / 2 ? a.x0 + 36 : a.x1 - 36;
          B.walk = Math.sign(tx - B.x) * 40; B.x += B.walk * dt;
          if (B.stT <= 0) { B.walk = 0; B.st = ['laser', 'slides', 'laser', 'click'][atk++ % 4]; B.stT = B.st === 'laser' ? 2.4 : 1; B.sweep = 0; if (atk % 2) B.nextLine(); }
        } else if (B.st === 'laser') {
          B.armRaise = 1; B.sweep += dt;
          if (B.sweep > 0.6) {
            const k = (B.sweep - 0.6) / 1.8, ox = B.x + B.dir * 8, oy = B.y - B.h * 0.75;
            const target = B.dir > 0 ? a.x0 + 20 + k * 280 : a.x1 - 20 - k * 280;
            const ang = Math.atan2(a.floorY - 2 - oy, (B.dir > 0 ? a.x1 - 20 - k * 280 : a.x0 + 20 + k * 280) - ox);
            const len = castLen(c.map, ox, oy, ang, 360);
            B.beam = { x0: ox, y0: oy, x1: ox + Math.cos(ang) * len, y1: oy + Math.sin(ang) * len };
            if (segHitsBox(B.beam, c.hero.box())) c.hero.hurt(1, B.dir);
            void target;
          }
          if (B.stT <= 0) { B.st = 'walk'; B.stT = 1.2; }
        } else if (B.st === 'slides') {
          B.armRaise = 1;
          if (B.stT <= 0) { const n = B.hp < 10 ? 6 : 4; for (let i = 0; i < n; i++) c.shoot(dropper(a.x0 + 30 + ((i * 53 + atk * 29) % 260), a.floorY, 0.5 + i * 0.25, 'form', { r: 6 })); B.talk('Следующий слайд!'); B.st = 'walk'; B.stT = 2.2; }
        } else if (B.st === 'click') {
          if (B.stT <= 0) { for (let i = -1; i <= 1; i++) c.shoot(paper(B.x, B.y - 30, B.dir * 150, -60 + i * 60, { g: 0, kind: 'form', r: 5 })); c.emit('laser', { x: B.x, y: B.y }); B.st = 'walk'; B.stT = 1.6; }
        }
      },
      draw(/** @type {any} */ r) {
        B.drawBody(r, () => {
          if (B.beam) {
            r.fx.style({ blend: 'add', z: 0, gain: 2 }); r.fx.line(B.beam.x0, B.beam.y0, B.beam.x1, B.beam.y1, 2, 0xff3020, 0.9); r.fx.style({ gain: 1 });
            r.addLight({ x: B.beam.x1, y: B.beam.y1 - 2, color: [1, 0.1, 0.05], intensity: 1.4, radius: 28, kind: 'glow' });
          } else if (B.st === 'laser') {
            r.fx.style({ blend: 'add', z: 0 }); r.fx.circle(B.x + B.dir * 8, B.y - B.h * 0.75, 2, 0xff3020, 0.8);
          }
        });
      },
    });
  },

  // Слот 4 — «Проверяющий»: сыплет двойками сверху, призывает пересдачи, рывок с красной ручкой
  b4(a, c) {
    const B = teacher({ title: 'ПРОВЕРЯЮЩИЙ', hp: 24, x: a.x, y: a.y, H: 42, skin: BR.skinA, top: BR.coat, legs: BR.suit, hair: BR.hairG, head: 0.22, hem: 0.2,
      defeat: 'Хм. Удовлетворительно. Свободны.', lines: ['Не засчитано!', 'Переписать!', 'Где поля в четыре сантиметра?', 'Шрифт не тот!', 'На пересдачу!'] });
    let atk = 0;
    B.nextLine();
    return Object.assign(B, {
      update(/** @type {number} */ dt) {
        if (B.tick(dt)) return;
        B.stT -= dt; B.armRaise = Math.max(0, B.armRaise - dt * 2);
        if (B.st === 'intro') { if (B.stT <= 0) { B.st = 'walk'; B.stT = 1.2; } return; }
        if (B.st === 'walk') {
          B.dir = c.hero.x < B.x ? -1 : 1;
          B.walk = B.dir * 30; B.x = Math.max(a.x0 + 24, Math.min(a.x1 - 24, B.x + B.walk * dt));
          if (B.stT <= 0) { B.walk = 0; B.st = ['twos', 'charge', 'summon', 'charge'][atk++ % 4]; B.stT = 0.7; B.nextLine(); }
        } else if (B.st === 'twos') {
          B.armRaise = 1;
          if (B.stT <= 0) { const n = B.hp < 11 ? 7 : 5; for (let i = 0; i < n; i++) c.shoot(dropper(Math.max(a.x0 + 16, Math.min(a.x1 - 16, c.hero.x + (i - (n >> 1)) * 34)), a.floorY, 0.45 + i * 0.18, 'two', { r: 6 })); B.st = 'walk'; B.stT = 2; }
        } else if (B.st === 'charge') {
          if (B.stT > 0) { B.walk = 0; return; }
          B.walk = B.dir * 190; B.x += B.walk * dt; B.contact = true;
          if (B.x < a.x0 + 20 || B.x > a.x1 - 20) { B.x = Math.max(a.x0 + 20, Math.min(a.x1 - 20, B.x)); B.walk = 0; c.shakeCam(4); c.emit('land', { x: B.x, y: B.y, hard: true }); B.st = 'stun'; B.stT = 1.1; B.talk('Ох...'); }
        } else if (B.st === 'stun') {
          if (B.stT <= 0) { B.st = 'walk'; B.stT = 1.2; }
        } else if (B.st === 'summon') {
          if (B.stT <= 0) { c.spawn(ENEMIES.x(B.x - B.dir * 30, a.floorY)); if (B.hp < 11) c.spawn(ENEMIES.x(B.x + B.dir * 40, a.floorY)); c.emit('revive', { x: B.x, y: B.y }); B.st = 'walk'; B.stT = 1.8; }
        }
      },
      draw(/** @type {any} */ r) {
        B.drawBody(r, () => {
          const b = r.batch; b.style({ z: Z.ACTOR, occ: 0, emis: B.st === 'charge' ? 80 : 0, outline: OUT, shade: 'round' });
          const hx = Math.round(B.x + B.dir * 9), hy = Math.round(B.y - B.h * 0.5);
          b.capsule(hx, hy, hx + B.dir * 10, hy - 3, 1.5, 1.5, ER.red[2]); // огромная красная ручка
          b.style({ emis: 0, outline: null });
          if (B.st === 'stun') for (let i = 0; i < 3; i++) { const a2 = B.t * 6 + i * 2.1; r.fx.style({ blend: 'add', z: 0 }); r.fx.star(B.x + Math.cos(a2) * 8, B.y - B.h - 4 + Math.sin(a2) * 2, 2, 0xffe070, 0.9); }
        });
      },
    });
  },

  // Финал — «Деканат, кабинет 201»: секретарь со штампами → бумажная буря → декан с приказом об отчислении
  b5(a, c) {
    const sec = teacher({ title: 'ДЕКАНАТ: СЕКРЕТАРЬ', hp: 12, x: a.x, y: a.y, H: 38, skin: BR.skinA, top: BR.cardigan, legs: BR.skirt, hair: BR.hairB, hem: 0.12, head: 0.25,
      defeat: '', lines: ['Приёмные часы закончились!', 'Справку? Через две недели.', 'Без подписи не приму!', 'Вас нет в списках.'] });
    const dean = teacher({ title: 'ДЕКАН', hp: 22, x: a.x, y: a.y, H: 48, skin: BR.skinA, top: BR.dean, legs: BR.suit, hair: BR.hairG, head: 0.21, build: 1.3, hem: 0.3,
      defeat: 'Допущен... Допущен к сессии!', lines: ['Вы у меня на карандаше.', 'Приказ уже подписан!', 'Отчислить!', 'Ваша посещаемость — ноль!', 'Объяснительную! В трёх экземплярах!'] });
    let phase = 1, atk = 0, stormT = 0, stormHp = 10, folderX = a.x, folderY = a.floorY - 60;
    const B = /** @type {any} */ ({
      title: sec.title, hp: 12 + 10 + 22, maxHp: 44, x: a.x, y: a.y, h: 38, dead: false, contact: true, say: '', sayT: 0, defeat: 'Допущен к сессии!',
      get say_() { return ''; },
      boxes() {
        if (phase === 1) return sec.boxes();
        if (phase === 2) return [{ x: folderX - 8, y: folderY - 10, w: 16, h: 20, part: 1 }];
        return dean.boxes();
      },
      damage(/** @type {number} */ n, /** @type {any} */ cc) {
        if (phase === 1) { sec.damage(n, cc); if (sec.dying) { phase = 'p1out'; B.say = 'Сами вы... по коридору налево!'; B.sayT = 2; } }
        else if (phase === 2) { stormHp -= n; cc.emit('boss_hit', { x: folderX, y: folderY }); if (stormHp <= 0) { phase = 3; dean.x = (a.x0 + a.x1) / 2; dean.st = 'intro'; dean.stT = 1.5; dean.talk('Кто посмел?!', 2); cc.shakeCam(6); } }
        else if (phase === 3) dean.damage(n, cc);
        B.hp = Math.max(0, sec.hp) + Math.max(0, stormHp) + Math.max(0, dean.hp);
      },
      update(/** @type {number} */ dt) {
        const cur = phase === 3 ? dean : sec;
        B.title = phase === 1 || phase === 'p1out' ? sec.title : phase === 2 ? 'ДЕКАНАТ: БУМАЖНАЯ БУРЯ' : 'ДЕКАН';
        if (phase === 1 || phase === 'p1out') {
          if (sec.tick(dt) && sec.dead) { phase = 2; stormT = 0; B.say = 'Сейчас я вам всё оформлю!'; B.sayT = 2.5; }
          if (phase === 1) {
            sec.stT -= dt; sec.armRaise = Math.max(0, sec.armRaise - dt * 2);
            if (sec.st === 'intro') { if (sec.stT <= 0) { sec.st = 'walk'; sec.stT = 1; } }
            else if (sec.st === 'walk') {
              sec.dir = c.hero.x < sec.x ? -1 : 1; sec.walk = sec.dir * 50; sec.x = Math.max(a.x0 + 24, Math.min(a.x1 - 24, sec.x + sec.walk * dt));
              if (sec.stT <= 0) { sec.walk = 0; sec.st = atk++ % 2 ? 'stamps' : 'throw'; sec.stT = 0.6; sec.nextLine(); }
            } else if (sec.st === 'stamps') {
              sec.armRaise = 1;
              if (sec.stT <= 0) { for (let i = 0; i < 5; i++) c.shoot(dropper(Math.max(a.x0 + 14, Math.min(a.x1 - 14, c.hero.x + (i - 2) * 28)), a.floorY, 0.5 + Math.abs(i - 2) * 0.2, 'stamp')); sec.st = 'walk'; sec.stT = 1.6; }
            } else if (sec.st === 'throw') {
              sec.armRaise = 1;
              if (sec.stT <= 0) { c.shoot(paper(sec.x, sec.y - 26, sec.dir * 110, -120, { kind: 'stamp', reflect: true })); c.shoot(paper(sec.x, sec.y - 26, sec.dir * 70, -200, { kind: 'stamp', reflect: true })); sec.st = 'walk'; sec.stT = 1.4; }
            }
          }
        } else if (phase === 2) {
          stormT += dt;
          folderX = (a.x0 + a.x1) / 2 + Math.sin(stormT * 0.9) * 110; folderY = a.floorY - 48 + Math.sin(stormT * 1.7) * 16;
          if (Math.floor(stormT * 60) % 26 === 0) {
            const fromL = Math.floor(stormT * 3) % 2 === 0, y = a.floorY - 8 - ((Math.floor(stormT * 7) % 4) * 18);
            c.shoot(paper(fromL ? a.x0 + 4 : a.x1 - 4, y, (fromL ? 1 : -1) * (110 + stormT * 4), 0, { g: 0, kind: 'order', reflect: true, r: 5 }));
          }
        } else if (phase === 3) {
          if (dean.tick(dt)) { if (dean.dead) B.dead = true; return; }
          dean.stT -= dt; dean.armRaise = Math.max(0, dean.armRaise - dt * 2);
          if (dean.st === 'intro') { if (dean.stT <= 0) { dean.st = 'walk'; dean.stT = 1.2; } }
          else if (dean.st === 'walk') {
            dean.dir = c.hero.x < dean.x ? -1 : 1; dean.walk = dean.dir * 38; dean.x = Math.max(a.x0 + 26, Math.min(a.x1 - 26, dean.x + dean.walk * dt));
            if (dean.stT <= 0) { dean.walk = 0; dean.st = ['orders', 'slam', 'stamps', 'orders', 'jump'][atk++ % 5]; dean.stT = 0.7; dean.nextLine(); }
          } else if (dean.st === 'orders') {
            dean.armRaise = 1;
            if (dean.stT <= 0) { const n = dean.hp < 11 ? 5 : 3; for (let i = 0; i < n; i++) c.shoot(paper(dean.x, dean.y - 36, dean.dir * (90 + i * 30), -150 + i * 30, { kind: 'order', reflect: true })); dean.st = 'walk'; dean.stT = 1.5; }
          } else if (dean.st === 'slam') {
            if (dean.stT <= 0) {
              c.shakeCam(7); c.emit('explode', { x: dean.x, y: a.floorY });
              for (const d of [-1, 1]) c.shoot({ x: dean.x, y: a.floorY - 4, vx: d * 160, vy: 0, r: 4, life: 2, ghost: false, reflect: false,
                draw(/** @type {any} */ r, /** @type {any} */ s) { r.fx.style({ blend: 'add', z: 0, gain: 1.5 }); r.fx.rect(s.x - 5, s.y - 6, 10, 8, 0xd23020, 0.7); r.fx.style({ gain: 1 }); } });
              dean.st = 'walk'; dean.stT = 1.6;
            }
          } else if (dean.st === 'stamps') {
            dean.armRaise = 1;
            if (dean.stT <= 0) { for (let i = 0; i < 7; i++) c.shoot(dropper(a.x0 + 22 + i * 46, a.floorY, 0.4 + (i % 2) * 0.35, 'stamp')); dean.st = 'walk'; dean.stT = 1.8; }
          } else if (dean.st === 'jump') {
            if (!dean.jy) { dean.jy = 1; dean.jt = 0; dean.jx0 = dean.x; dean.jx1 = Math.max(a.x0 + 30, Math.min(a.x1 - 30, c.hero.x)); }
            dean.jt += dt; const k = Math.min(1, dean.jt / 0.8);
            dean.x = dean.jx0 + (dean.jx1 - dean.jx0) * k; dean.y = a.floorY - Math.sin(k * Math.PI) * 60;
            if (k >= 1) { dean.y = a.floorY; dean.jy = 0; c.shakeCam(8); c.emit('explode', { x: dean.x, y: a.floorY }); dean.st = 'stun'; dean.stT = 1; }
          } else if (dean.st === 'stun') { if (dean.stT <= 0) { dean.st = 'walk'; dean.stT = 1.2; } }
        }
        B.x = cur.x; B.y = cur.y; B.h = cur.h;
        if (phase === 2) { B.x = folderX; B.y = folderY + 10; B.h = 20; }
        const src = phase === 3 ? dean : sec;
        if (src.sayT > 0) { B.say = src.say; B.sayT = src.sayT; } else B.sayT = Math.max(0, B.sayT - dt);
        B.contact = phase === 1 || phase === 3;
      },
      draw(/** @type {any} */ r) {
        if (phase === 1 || phase === 'p1out') sec.drawBody(r);
        else if (phase === 2) {
          const b = r.batch, x0 = Math.round(folderX), y0 = Math.round(folderY);
          b.style({ z: Z.ACTOR, occ: 0, emis: 50, outline: OUT, shade: 'round' });
          b.rect(x0 - 8, y0 - 10, 16, 20, 0x8a5a2a);
          b.style({ outline: null, emis: 0, shade: 'flat' });
          b.rect(x0 - 6, y0 - 12, 12, 3, ER.paper[3]); b.rect(x0 - 4, y0 - 4, 8, 3, ER.paper[2]);
          r.addLight({ x: x0, y: y0, color: [1, 0.6, 0.3], intensity: 0.8, radius: 40, kind: 'glow' });
        } else {
          dean.drawBody(r, () => {
            const b = r.batch, hx = Math.round(dean.x + dean.dir * 12), hy = Math.round(dean.y - dean.h * 0.62);
            b.style({ z: Z.ACTOR - 0.005, occ: 0, emis: 90, outline: OUT, shade: 'flat' });
            b.rect(hx - 6, hy - 8, 12, 15, ER.paper[3]);
            b.style({ outline: null, emis: 120 }); b.rect(hx - 4, hy - 6, 8, 2, ER.red[2]); b.style({ emis: 0 });
            b.rect(hx - 4, hy - 2, 8, 1, ER.ink[1]); b.rect(hx - 4, hy + 1, 6, 1, ER.ink[1]);
            r.addLight({ x: hx, y: hy, color: [1, 0.12, 0.08], intensity: 0.9, radius: 40, kind: 'glow' });
          });
        }
      },
    });
    B.say = 'Кабинет двести один. Вы по какому вопросу?'; B.sayT = 2.5;
    return B;
  },
};
