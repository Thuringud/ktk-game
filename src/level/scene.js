// @ts-check
// Сцена этажа: запекание, герой, враги, подбираемое, чекпоинты, арена босса, HUD.
import {
  createPilot, createMoverWorld, createCamera, createLife, createLamp, createWind, createCollider, Z, font, SYM, FONT_TINY, FONT_BOLD, FONT_UI,
} from '../../engine/pixelcore.js';
import { W, H, TILE, DIFFICULTY, ECONOMY } from '../config.js';
import { loadWorld } from './world.js';
import { LEVEL_DEFS } from '../levels/index.js';
import { createPlayer, THROW, CHEAT_MAX, HERO_RAMPS } from '../actors/hero.js';
import { ENEMIES, ENEMY_RAMPS, overlap, segHitsBox } from '../actors/enemies.js';
import { BOSSES } from '../actors/bosses.js';
import { save, settings } from '../save.js';
import { UI } from '../ui/theme.js';
import { drawCurator, CURATOR_LINES, CURATOR_TIME } from '../ui/curator.js';

const ER = ENEMY_RAMPS, OUT = 0x14121a;
/** запечённые уровни: повторный вход (смерть, «заново») не печёт заново */
const cache = new Map();

/** запечённый этаж (меню берёт первый как фон) @param {string} id */
export function getWorld(id) {
  let w = cache.get(id);
  if (!w) { w = loadWorld(LEVEL_DEFS[id]); cache.set(id, w); }
  return w;
}

/**
 * @param {any} app
 * @param {{ level: string, checkpoint?: number, fresh?: boolean }} data
 */
export function levelScene(app, data) {
  const def = LEVEL_DEFS[data.level];
  const WD = getWorld(def.id);
  const { L, grid, map, env, baked, lights } = WD;
  const diff = DIFFICULTY[/** @type {'easy'|'normal'|'hard'} */ (settings.data.difficulty)];
  const arenaX = L.arena.x0 * TILE, hasArena = L.arena.x0 < L.width;
  const cam = createCamera({ viewW: W, viewH: H, seed: app.seed });
  const marks = /** @type {any[]} */ (L.marks);
  const checkpoints = marks.filter((m) => m.ch === 'C').map((m, i) => ({ x: m.x * TILE + 4, y: (m.y + 1) * TILE, on: false, i }));
  const startMark = marks.find((m) => m.ch === 'S');
  const bossMark = marks.find((m) => m.ch === 'B');
  const standY = (/** @type {number} */ x) => standYFor(grid, x);

  /** @type {any} */ let S = null;
  const events = [];
  const emit = (/** @type {string} */ type, /** @type {any} */ e) => { events.push(type); app.events.emit(type, e); sfx(app, type, e); fxOn(type, e); };

  /** частицы: пыль, бумажки, искры — простые точки в мире */
  /** @type {{x:number,y:number,vx:number,vy:number,life:number,c:number,s:number,g:number}[]} */
  let parts = [];
  const puff = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ n, /** @type {number} */ c, sp = 60, g = 200, life = 0.5) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + S.rnd() * 0.6, v = sp * (0.4 + S.rnd() * 0.6);
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * 0.3, life: life * (0.6 + S.rnd() * 0.6), c, s: 1 + Math.floor(S.rnd() * 2), g });
    }
  };
  function fxOn(/** @type {string} */ type, /** @type {any} */ e) {
    if (!S || !e) return;
    if (type === 'enemy_hit' || type === 'boss_hit') puff(e.x, e.y, 6, ER.paper[3], 70);
    if (type === 'enemy_die') { puff(e.x, e.y, 12, ER.paper[2], 90, 160, 0.8); S.shake = Math.max(S.shake, 2); }
    if (type === 'hero_hurt') { puff(e.x, e.y, 8, ER.red[2], 80); S.shake = Math.max(S.shake, 4); S.hitstop = 0.06; if (S.rnd() < 0.1) curator(); }
    if (type === 'land' && e.hard) puff(e.x, e.y, 6, 0x8a8278, 40, 100, 0.35);
    if (type === 'explode') { puff(e.x, e.y, 18, 0xffa040, 140, 120, 0.6); S.shake = Math.max(S.shake, 6); }
    if (type === 'pickup' || type === 'coin') puff(e.x, e.y, 5, ER.brass[3], 40, 0, 0.4);
    if (type === 'cheat') S.flash = 0.35;
    if (type === 'boss_die') { S.shake = 8; S.flash = 0.5; }
  }

  function reset() {
    const cp = data.checkpoint != null && diff.checkpoints ? checkpoints[data.checkpoint] : null;
    // ?x=<px> ставит героя в любую точку уровня (отладка, снимки), ?god=1 — бессмертие
    const dbgX = Number(app.param('x', NaN));
    const sx = dbgX === dbgX ? dbgX : cp ? cp.x : startMark.x * TILE + 4, sy = dbgX === dbgX ? standY(dbgX) : cp ? cp.y : (startMark.y + 1) * TILE;
    const world = createMoverWorld(map);
    const cur = save.data.current && save.data.current.level === def.id ? save.data.current : null;
    const maxHp = diff.hp + (save.data.upgrades.hp | 0);
    const hero = createPlayer(world, sx, sy, { hp: maxHp, onEvent: (t, e) => emit(t, e), ground: (x, y) => map.groundBelow(x, y - 2, H) });
    hero.wallJump = !!save.data.wallJump;
    if (app.param('god', false)) { hero.maxHp = 99; hero.hp = 99; }
    if (cur && cur.hp && !data.fresh) hero.hp = Math.min(maxHp, cur.hp);
    let seed = (app.seed * 7919 + (data.checkpoint ?? 0) * 31) >>> 0;
    const rnd = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const enemies = [];
    for (const m of marks) {
      const f = ENEMIES[m.ch];
      if (!f || (cp && m.x * TILE < cp.x - 8)) continue;
      enemies.push(f(m.x * TILE + 4, (m.y + 1) * TILE, m.opt));
    }
    const picks = marks.filter((m) => 'okZ'.includes(m.ch)).map((m) => ({ ch: m.ch, x: m.x * TILE + 4, y: (m.y + 1) * TILE, got: m.ch === 'Z' && !!save.data.zachetki[def.id], t: 0 }));
    for (const c of checkpoints) c.on = cp ? c.i <= cp.i : false;
    const wind = createWind({ x: 6, gust: 10, seed: app.seed });
    env.areas.length = 0;
    const life = createLife({ wind, events: app.events, collider: createCollider({ tilemap: map }), view: [W, H], seed: app.seed, layers: WD.B.stack });
    for (const [i, l] of lights.entries()) {
      const plane = WD.B.stack.planes.find((/** @type {any} */ p) => p.name === l.layer);
      life.add(createLamp({ x: l.x, y: l.y, color: l.color, intensity: 0.9, soft: true, radius: l.radius, model: i % 5 === 3 ? 'flicker' : 'steady', important: i === 0, name: l.name, ...(plane ? { plane } : {}) }));
    }
    cam.setScene({ pxW: grid.pxW, pxH: grid.pxH });
    cam.snap(hero.ctl.body);
    // ?demo=1: автопилот идёт до арены и бьёт босса — проверка, что этаж проходим от старта до конца
    const demo = !!app.param('demo', false);
    if (demo) { hero.maxHp = 99; hero.hp = 99; }
    const pilot = demo ? createPilot(hero.ctl, [{ to: hasArena ? arenaX + 120 : grid.pxW - 40 }], { onEvent: () => {} }) : null;
    S = {
      demo, pilot,
      world, hero, enemies, picks, life, wind, rnd,
      /** @type {any[]} */ shots: [], /** @type {any[]} */ inks: [],
      boss: null, bossOn: false, bossDone: false, doneT: 0,
      shake: 0, flash: 0, hitstop: 0, time: 0, coins: cur && !data.fresh ? cur.coins | 0 : 0, zach: false,
      cpIndex: cp ? cp.i : -1, banner: 2.6, toast: '', toastT: 0,
      curator: { t: -1, side: 1, line: '', cd: 0, n: 0, forced: !!app.param('curator', false) },
    };
    parts = [];
  }
  reset();

  /** контекст для врагов и боссов */
  const ctx = {
    get hero() { return S.hero; }, map, emit,
    shoot: (/** @type {any} */ p) => S.shots.push(p),
    spawn: (/** @type {any} */ e) => S.enemies.push(e),
    get time() { return S.time; },
    hazard: (/** @type {number} */ x, /** @type {number} */ y, ms = 2500) => S.inks.push({ x, y, t: ms / 1000 }),
    get rnd() { return S.rnd; },
    puff,
    shakeCam: (/** @type {number} */ n) => { S.shake = Math.max(S.shake, n); },
  };

  function damageEnemy(/** @type {any} */ e, /** @type {number} */ dmg, /** @type {number} */ dir) {
    if (e.dead || e.dying) return;
    e.hp -= dmg; e.flash = 0.12;
    if (e.type !== 'u' && e.type !== 'l') { e.vx = dir * 60; e.x += dir * 3; }
    S.hero.cheat = Math.min(CHEAT_MAX, S.hero.cheat + 9);
    emit('enemy_hit', { x: e.x, y: e.y - e.h / 2 });
    if (e.hp <= 0) {
      if (e.onLethal && e.onLethal(ctx)) return;
      e.dead = true;
      if (e.onDie) e.onDie(ctx);
      emit('enemy_die', { x: e.x, y: e.y - e.h / 2 });
      if (!e.noScore && S.rnd() < (e.type === 'sheet' ? ECONOMY.dropSmall : ECONOMY.drop)) S.picks.push({ ch: 'o', x: e.x, y: e.y, got: false, t: 0, vy: -120 });
    }
  }

  function step(/** @type {number} */ dt) {
    const { hero, world, life } = S;
    S.time += dt;
    S.banner = Math.max(0, S.banner - dt); S.toastT = Math.max(0, S.toastT - dt);
    const C = S.curator;
    C.cd = Math.max(0, C.cd - dt);
    if (C.t >= 0) { C.t += dt; if (C.t > CURATOR_TIME) C.t = -1; }
    if (C.forced && S.time > 0.5) { C.forced = false; curator(true); }
    world.update(dt);
    let input = app.input;
    if (S.demo) {
      S.pilot.update(dt);
      input = demoInput(S.pilot.input, S);
    }
    hero.update(dt, input, emit);
    const hb = hero.box();
    // кнопки на полу
    if (map.rectKind ? false : touchesKind(map, grid, hb, 6)) hero.hurt(diff.dmg, -hero.facing);
    // упал в яму
    if (hero.y > grid.pxH + 20 && !hero.dead) { curator(true); hero.hp = Math.max(0, hero.hp - 1); emit('hero_hurt', { x: hero.x, y: grid.pxH }); if (hero.hp <= 0) { hero.dead = true; hero.deadT = 0; } else respawnNear(); }
    // шпаргалка
    if (app.input.pressed('cheat') && hero.cheat >= CHEAT_MAX && !hero.dead) {
      hero.cheat = 0; emit('cheat', { x: hero.x, y: hero.y });
      curator(true);   // поймали со шпаргалкой
      for (const e of S.enemies) if (Math.abs(e.x - (cam.x + W / 2)) < W / 2 + 20) damageEnemy(e, 3, Math.sign(e.x - hero.x) || 1);
      if (S.boss && S.bossOn && !S.boss.dead) S.boss.damage(4, ctx);
    }
    // враги
    const ab = hero.attackBox();
    for (const e of S.enemies) {
      if (e.dead) continue;
      e.update(dt, ctx);
      e.flash = Math.max(0, e.flash - dt);
      const eb = e.box();
      if (ab && !hero.hitIds.has(e.id) && overlap(ab, eb)) { hero.hitIds.add(e.id); damageEnemy(e, 1, hero.facing); S.hitstop = 0.04; }
      for (const s of hero.shots) if (s.life > 0 && overlap({ x: s.x - 2, y: s.y - 2, w: 4, h: 4 }, eb)) { s.life = 0; damageEnemy(e, 1, Math.sign(s.vx)); }
      if (e.contact && !e.dead && overlap(hb, eb)) hero.hurt(diff.dmg, Math.sign(hero.x - e.x) || 1);
    }
    S.enemies = S.enemies.filter((/** @type {any} */ e) => !e.dead);
    // вражеские снаряды
    for (const s of S.shots) {
      s.t = (s.t ?? 0) + dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += (s.g ?? 0) * dt; s.life -= dt;
      if (s.update) s.update(dt, ctx, s);
      if (!s.ghost && map.rectSolid(s.x - 1, s.y - 1, 2, 2)) s.life = 0;
      if (s.life > 0 && overlap({ x: s.x - s.r, y: s.y - s.r, w: s.r * 2, h: s.r * 2 }, hb)) { if (hero.hurt(s.dmg ?? diff.dmg, Math.sign(s.vx) || 1) || !s.pierce) s.life = s.pierce ? s.life : 0; }
      // удар рюкзаком отбивает бумажные снаряды обратно — так «сдают» задания боссу
      if (s.life > 0 && ab && s.reflect && overlap(ab, { x: s.x - s.r, y: s.y - s.r, w: s.r * 2, h: s.r * 2 })) { s.vx = -s.vx * 1.3; s.vy = -Math.abs(s.vy) * 0.3; s.hostile = false; s.mine = true; s.life = 1.5; emit('parry', { x: s.x, y: s.y }); }
    }
    S.shots = S.shots.filter((/** @type {any} */ s) => s.life > 0);
    // чернила
    for (const k of S.inks) { k.t -= dt; if (k.t > 0.3 && hb.y + hb.h >= k.y - 2 && hb.y + hb.h <= k.y + 2 && Math.abs(hero.x - k.x) < 6 && hero.ctl.anim.grounded) hero.hurt(diff.dmg, -hero.facing); }
    S.inks = S.inks.filter((/** @type {any} */ k) => k.t > 0);
    // подбираемое
    for (const p of S.picks) {
      if (p.got) continue;
      p.t += dt;
      if (p.vy != null) { p.vy += 600 * dt; p.y += p.vy * dt; if (map.rectSolid(p.x - 2, p.y, 4, 1)) { p.y = Math.floor(p.y / 8) * 8; p.vy = null; } }
      if (overlap(hb, { x: p.x - 5, y: p.y - 10, w: 10, h: 10 })) {
        p.got = true;
        if (p.ch === 'o') { S.coins++; emit('coin', { x: p.x, y: p.y - 5 }); }
        else if (p.ch === 'k') { hero.heal(1); emit('pickup', { x: p.x, y: p.y - 5 }); toast('Кофе: +1 нерв'); }
        else if (p.ch === 'Z') { S.zach = true; emit('pickup', { x: p.x, y: p.y - 5 }); toast('Зачётка найдена!'); }
      }
    }
    // чекпоинты-кулеры
    for (const c of checkpoints) if (!c.on && Math.abs(hero.x - c.x) < 10 && diff.checkpoints) {
      c.on = true; S.cpIndex = c.i; hero.heal(1); emit('checkpoint', { x: c.x, y: c.y - 16 }); toast('Кулер: сохранено');
      save.data.current = { level: def.id, checkpoint: c.i, coins: S.coins, hp: hero.hp }; save.save();
    }
    // арена босса
    if (hasArena && !S.bossOn && !S.bossDone && hero.x > arenaX + 40) startBoss();
    if (S.bossOn) {
      if (hero.ctl.body.x < arenaX + 2) { hero.ctl.body.place(arenaX + 2, hero.ctl.body.y); hero.ctl.vx = Math.max(0, hero.ctl.vx); }
      const B = S.boss;
      B.update(dt, ctx);
      if (!B.dead) {
        for (const hbx of B.boxes()) {
          if (ab && !hero.hitIds.has('boss' + hbx.part) && overlap(ab, hbx) && hbx.weak !== false) { hero.hitIds.add('boss' + hbx.part); B.damage(1, ctx); S.hitstop = 0.05; hero.cheat = Math.min(CHEAT_MAX, hero.cheat + 6); }
          for (const s of hero.shots) if (s.life > 0 && overlap({ x: s.x - 2, y: s.y - 2, w: 4, h: 4 }, hbx)) { s.life = 0; if (hbx.weak !== false) B.damage(1, ctx); }
          for (const s of S.shots) if (s.mine && s.life > 0 && overlap({ x: s.x - s.r, y: s.y - s.r, w: s.r * 2, h: s.r * 2 }, hbx)) { s.life = 0; B.damage(2, ctx); }
          if (B.contact && overlap(hb, hbx)) hero.hurt(diff.dmg, Math.sign(hero.x - (hbx.x + hbx.w / 2)) || 1);
        }
      }
      if (B.dead && !S.bossDone) { S.bossDone = true; S.doneT = 0; emit('boss_die', { x: B.x, y: B.y - 20 }); app.audio.stopMusic?.(); }
    }
    if (S.bossDone) { S.doneT += dt; if (S.doneT > 3.2 && !S.leaving) finishLevel(); }
    // частицы
    for (const p of parts) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
    parts = parts.filter((p) => p.life > 0);
    life.actor(hero.ctl.body, hero.ctl.anim.vx, hero.ctl.anim.vy);
    life.update(dt, cam);
    cam.update(dt, hero.ctl.body);
    if (S.bossOn || S.bossDone) { cam.x = arenaX; }
    S.shake = Math.max(0, S.shake - dt * 20);
    S.flash = Math.max(0, S.flash - dt);
    if (hero.dead && hero.deadT > 1.4 && !S.leaving) {
      S.leaving = true;
      app.switchTo('gameover', { level: def.id, checkpoint: S.cpIndex >= 0 ? S.cpIndex : undefined });
    }
  }

  function respawnNear() {
    const cp = S.cpIndex >= 0 ? checkpoints[S.cpIndex] : null;
    const x = cp ? cp.x : startMark.x * TILE + 4, y = cp ? cp.y : (startMark.y + 1) * TILE;
    S.hero.place(x, y); cam.snap(S.hero.ctl.body);
  }

  function startBoss() {
    const make = BOSSES[def.boss];
    S.boss = make({ x: bossMark.x * TILE + 4, y: (bossMark.y + 1) * TILE, x0: arenaX, x1: L.arena.x1 * TILE, floorY: (bossMark.y + 1) * TILE }, ctx);
    S.bossOn = true;
    emit('boss_start', { x: S.boss.x, y: S.boss.y });
  }

  function finishLevel() {
    S.leaving = true;
    const n = def.n;
    save.data.unlocked = Math.max(save.data.unlocked, Math.min(5, n + 1));
    const bonus = ECONOMY.sessionBonus + (S.zach ? ECONOMY.zachetkaBonus : 0);
    save.data.coins = (save.data.coins | 0) + S.coins + bonus;
    if (S.zach) save.data.zachetki[def.id] = true;
    const prev = save.data.best[def.id];
    if (!prev || S.time < prev) save.data.best[def.id] = Math.round(S.time);
    if (n === 2) save.data.wallJump = true;
    save.data.current = n < 5 ? { level: `l${n + 1}`, checkpoint: null, coins: 0, hp: 0 } : null;
    save.save();
    app.switchTo(n < 5 ? 'intermission' : 'ending', { level: def.id, coins: S.coins, bonus, time: S.time, zach: S.zach });
  }

  function toast(/** @type {string} */ s) { S.toast = s; S.toastT = 1.8; }

  /** Куратор выглядывает из угла. sure — за дело (шпаргалка, яма), иначе только если пауза прошла. */
  function curator(sure = false) {
    const C = S.curator;
    if (C.t >= 0 || C.cd > 0 || S.hero.dead || S.bossDone) return;
    if (!sure && C.n === 0 && S.time < 5) return;
    C.t = 0; C.cd = 15; C.n++;
    C.side = S.hero.x - cam.x < W / 2 ? 1 : -1;   // из угла подальше от студента, чтобы не закрыть его
    C.line = CURATOR_LINES[C.n === 1 ? 0 : Math.floor(S.rnd() * CURATOR_LINES.length)];
    // окрик: три коротких ноты вниз, как возмущённое «Так-так-так!»
    const A = app.audio;
    if (A.note) { A.note('lead', 76, { gain: 0.5, delay: 0 }); A.note('lead', 72, { gain: 0.5, delay: 0.09 }); A.note('lead', 67, { gain: 0.55, delay: 0.18, len: 0.3 }); }
    A.play('error', { gain: 0.35, pitch: 0.7 });
  }

  return {
    camera: cam,
    enter() {
      app.renderer.setEnvironment(env);
      app.renderer.preloadPalette('lvl-' + def.id);
      app.setLayers(baked);
      app.audio.playMusic?.(def.music);
    },
    update(/** @type {number} */ dt) {
      if (app.input.pressed('pause') && !S.leaving) { app.push('pause', { level: def.id }); return; }
      if (S.hitstop > 0) { S.hitstop -= dt; return; }
      step(dt);
      if (settings.data.shake && S.shake > 0) { cam.shakeX = Math.round((S.rnd() - 0.5) * S.shake); cam.shakeY = Math.round((S.rnd() - 0.5) * S.shake); } else { cam.shakeX = 0; cam.shakeY = 0; }
    },
    time(/** @type {number} */ t) { reset(); for (let i = 0, n = Math.round(t * 60); i < n; i++) step(1 / 60); },
    render(/** @type {any} */ r) {
      const b = r.batch;
      S.life.draw(b, 0, r.camera);
      drawProps(r);
      for (const e of S.enemies) { e.draw(r); if (e.flash > 0) flashBox(r, e.box()); }
      if (S.boss) S.boss.draw(r, ctx);
      S.hero.draw(r);
      drawShots(r);
      S.life.draw(b, 1);
      S.life.drawFx(r.fx);
      S.life.lights(r);
      S.life.areas(env);
      // частицы — точки поверх, неосвещённые: сыплющаяся бумага должна читаться и в тени
      r.fx.style({ blend: 'alpha', z: 0, lit: false });
      for (const p of parts) r.fx.rect(Math.round(p.x), Math.round(p.y), p.s, p.s, p.c, Math.min(1, p.life * 3));
      if (S.flash > 0) { r.fx.style({ blend: 'add', z: 0 }); r.fx.rect(r.camera.x - 4, r.camera.y - 4, W + 8, H + 8, 0xfff4d0, S.flash * 0.8); }
    },
    drawUi(/** @type {any} */ ui) { drawHud(ui); },
    inspect() {
      const A = S.hero.ctl.anim;
      return { stuck: S.pilot ? S.pilot.report().issues.length : 0, level: def.id, x: Math.round(A.x), y: Math.round(A.y), hp: S.hero.hp, enemies: S.enemies.length, boss: S.boss ? Math.max(0, S.boss.hp) : null, bossOn: S.bossOn, done: S.bossDone, camX: Math.round(cam.x), coins: S.coins, dead: S.hero.dead };
    },
    boxes() { const A = S.hero.ctl.anim; return [{ name: 'hero', role: 'hero', state: S.hero.fig.states.state, x: A.x - 9, y: A.y - 28, w: 18, h: 28 }]; },
    /** для отладки и автопрогонов: телепорт */
    set(/** @type {any} */ x) { if (x.heroX != null) { S.hero.place(x.heroX, x.heroY ?? S.hero.y); cam.snap(S.hero.ctl.body); } if (x.god) S.hero.maxHp = S.hero.hp = 99; },
  };

  // ---- рисование ----------------------------------------------------------------------------------------
  function flashBox(/** @type {any} */ r, /** @type {any} */ bx) {
    r.fx.style({ blend: 'add', z: 0 });
    r.fx.rect(bx.x, bx.y, bx.w, bx.h, 0xffffff, 0.45);
  }
  function drawProps(/** @type {any} */ r) {
    const b = r.batch, t = S.time;
    for (const p of S.picks) {
      if (p.got) continue;
      const x = Math.round(p.x), y = Math.round(p.y) - 1 - (Math.floor(t * 3 + p.x) % 2);
      b.style({ z: Z.ACTOR + 0.01, occ: 0, emis: 0, outline: OUT, shade: 'round' });
      if (p.ch === 'o') {
        const w = [3, 2, 1, 2][Math.floor(t * 8 + p.x * 0.1) % 4];
        b.style({ emis: 40 }); b.ellipse(x, y - 5, w, 3.5, 0, ER.brass[2]); b.style({ emis: 0 });
      } else if (p.ch === 'k') {
        b.rect(x - 3, y - 8, 6, 8, ER.coffee[3]);
        b.style({ outline: null, shade: 'flat' }); b.rect(x - 3, y - 6, 6, 3, ER.coffee[1]); b.rect(x + 3, y - 6, 2, 3, ER.coffee[3]);
        r.fx.style({ blend: 'alpha', z: 0 }); r.fx.rect(x - 1 + (Math.floor(t * 4) % 2), y - 12, 1, 3, 0xe8e0d8, 0.5);
      } else if (p.ch === 'Z') {
        b.style({ emis: 60 }); b.rect(x - 4, y - 10, 8, 10, ER.blue[2]); b.style({ emis: 0, outline: null, shade: 'flat' });
        b.rect(x - 2, y - 8, 4, 1, ER.brass[3]); b.rect(x - 2, y - 5, 4, 1, ER.paper[3]);
        r.addLight({ x, y: y - 6, color: [0.3, 0.5, 1], intensity: 0.7, radius: 26, kind: 'glow' });
      }
    }
    // кулеры-чекпоинты
    for (const c of checkpoints) {
      const x = c.x, y = c.y;
      b.style({ z: Z.PROP, occ: 0, emis: 0, outline: OUT, shade: 'round' });
      b.rect(x - 5, y - 14, 10, 14, ER.paper[3]);
      b.style({ shade: 'round', emis: c.on ? 70 : 0 });
      b.rect(x - 4, y - 24, 8, 10, ER.cooler[c.on ? 2 : 1]);
      b.style({ emis: 0, outline: null, shade: 'flat' });
      b.rect(x - 2, y - 11, 4, 2, ER.cooler[0]);
      if (c.on) r.addLight({ x, y: y - 18, color: [0.4, 0.7, 1], intensity: 0.6, radius: 30, kind: 'glow' });
    }
    // таблички-подсказки на штативе
    for (const m of marks) if (m.ch === 'T') {
      const x = m.x * TILE + 4, y = (m.y + 1) * TILE;
      b.style({ z: Z.PROP, occ: 0, emis: 0, outline: OUT, shade: 'flat' });
      b.line(x - 4, y - 10, x - 6, y, 1, 0x6e4c2e); b.line(x + 4, y - 10, x + 6, y, 1, 0x6e4c2e);
      b.rect(x - 7, y - 18, 14, 10, 0x8a6a3e);
      b.style({ outline: null }); b.rect(x - 5, y - 16, 10, 6, 0xe8e4d8); b.rect(x - 4, y - 14, 7, 1, 0x3a56a0);
    }
    // чернильные лужи
    r.fx.style({ blend: 'alpha', z: 0.41 });
    for (const k of S.inks) r.fx.ellipse(k.x, k.y - 1, 6, 1.5, ER.ink[0], Math.min(1, k.t * 2) * 0.9);
    r.fx.style({ z: 0 });
  }
  function drawShots(/** @type {any} */ r) {
    const b = r.batch;
    for (const s of S.shots) {
      if (s.draw) { s.draw(r, s); continue; }
      b.style({ z: Z.ACTOR - 0.02, occ: 0, emis: s.emis ?? 0, outline: OUT, shade: 'round' });
      b.circle(Math.round(s.x), Math.round(s.y), s.r, s.c ?? ER.paper[2]);
      b.style({ emis: 0, outline: null, shade: 'flat' });
    }
  }

  function drawHud(/** @type {any} */ ui) {
    const h = S.hero, T = UI;
    // нервы
    if (h.maxHp > 12) font.draw(ui, `${SYM.heart} ${h.hp}`, 6, 6, { font: FONT_UI, color: 0xe8443a, shadow: 0x000000 });
    else for (let i = 0; i < h.maxHp; i++) font.draw(ui, SYM.heart, 6 + i * 8, 6, { font: FONT_UI, color: i < h.hp ? 0xe8443a : 0x4a3a40, shadow: 0x000000 });
    // конспекты
    for (let i = 0; i < THROW.ammo + (save.data.upgrades.ammo | 0); i++) {
      const on = i < h.ammo;
      ui.rect(6 + i * 7, 17, 5, 6, on ? HERO_RAMPS.paper[2] : 0x3a3a40, 1);
      if (on) ui.rect(7 + i * 7, 19, 3, 1, 0x3a56a0, 1);
    }
    // шпаргалка
    const cw = 40, k = h.cheat / CHEAT_MAX;
    ui.rect(6, 26, cw + 2, 4, 0x000000, 0.6);
    ui.rect(7, 27, Math.round(cw * k), 2, k >= 1 ? (Math.floor(S.time * 6) % 2 ? 0xffe070 : 0xfff6c0) : 0xc0a040, 1);
    if (k >= 1) font.draw(ui, 'I — шпаргалка', 50, 25, { font: FONT_TINY, color: 0xffe070, shadow: 0 });
    // стипендия
    font.draw(ui, `${S.coins}`, W - 6, 6, { font: FONT_UI, color: 0xf0d27a, align: 'right', shadow: 0 });
    ui.rect(W - 14 - font.measure(`${S.coins}`, FONT_UI), 7, 5, 5, 0xc89a2a, 1);
    // название этажа в начале
    if (S.banner > 0) {
      const a = Math.min(1, S.banner);
      ui.rect(0, 70, W, 34, 0x000000, 0.55 * a);
      font.draw(ui, `${def.floor.toUpperCase()}`, W / 2, 76, { font: FONT_TINY, color: 0xc8c0a8, align: 'center', alpha: a });
      font.draw(ui, def.title.toUpperCase(), W / 2, 86, { font: FONT_BOLD, color: 0xfff4dc, align: 'center', shadow: 0x000000, alpha: a });
    }
    // подсказки у табличек
    for (const m of marks) if (m.ch === 'T' && Math.abs(m.x * TILE + 4 - h.x) < 50) {
      const sx = Math.round(m.x * TILE + 4 - cam.x), sy = Math.round((m.y + 1) * TILE - cam.y) - 34;
      const tw = font.measure(m.opt, FONT_UI) + 8;
      ui.rect(sx - tw / 2, sy - 2, tw, 12, 0x0a1a12, 0.85);
      font.draw(ui, m.opt, sx, sy, { font: FONT_UI, color: 0xe8f0d8, align: 'center' });
    }
    // «бла-бла» внутри облака лекции и «Z», которые от неё поднимаются
    const words = ['БЛА', 'БЛА', 'БЛА', '...'];
    for (const e of S.enemies) if (e.label) {
      const sx = Math.round(e.x - cam.x), sy = Math.round(e.y - cam.y);
      font.draw(ui, words[Math.floor(S.time * 2.5 + e.id) % words.length], sx, sy - 14, { font: FONT_UI, color: 0x3a3050, align: 'center' });
      for (let k = 0; k < 3; k++) {
        const ph = (S.time * 0.7 + k / 3 + e.id * 0.17) % 1;
        font.draw(ui, k === 1 ? 'Z' : 'z', sx + 12 + Math.round(ph * 6), sy - 22 - Math.round(ph * 18), { font: FONT_UI, color: 0xc8c0e0, alpha: 1 - ph, shadow: 0x1a1428 });
      }
    }
    // студента клонит в сон: «Z» над головой, пока он в зоне лекции
    if (h.slow > 0 && !h.dead) {
      const ph = (S.time * 0.9) % 1;
      font.draw(ui, 'z', Math.round(h.x - cam.x) - 14 - Math.round(ph * 4), Math.round(h.y - cam.y) - 30 - Math.round(ph * 10), { font: FONT_UI, color: 0xc8c0e0, alpha: 1 - ph * 0.7, shadow: 0x1a1428 });
    }
    // босс
    if (S.boss && (S.bossOn || S.bossDone)) {
      const B = S.boss, bw = 200, x0 = (W - bw) / 2, y0 = H - 16;
      font.draw(ui, B.title, W / 2, y0 - 10, { font: FONT_UI, color: 0xfff0e0, align: 'center', shadow: 0 });
      ui.rect(x0 - 1, y0 - 1, bw + 2, 6, 0x000000, 0.8);
      ui.rect(x0, y0, Math.round(bw * Math.max(0, B.hp) / B.maxHp), 4, 0xd23020, 1);
      if (B.say && B.sayT > 0) {
        const tw = Math.min(220, font.measure(B.say, FONT_UI) + 10), bx = Math.round(Math.min(W - tw - 4, Math.max(4, B.x - cam.x - tw / 2))), by = Math.max(34, Math.round(B.y - cam.y - B.h - 22));
        ui.rect(bx, by, tw, 13, 0xf4f0e4, 0.95);
        font.draw(ui, B.say, bx + 5, by + 3, { font: FONT_UI, color: 0x1a1418, maxWidth: tw - 8 });
      }
    }
    drawCurator(ui, S.curator, W, H);
    if (S.toastT > 0) font.draw(ui, S.toast, W / 2, 40, { font: FONT_UI, color: 0xfff4dc, align: 'center', shadow: 0, alpha: Math.min(1, S.toastT * 2) });
    if (S.bossDone) {
      const a = Math.min(1, S.doneT);
      ui.rect(0, 64, W, 40, 0x000000, 0.6 * a);
      font.draw(ui, 'ЗАЧТЕНО!', W / 2, 74, { font: FONT_BOLD, color: 0xffe070, align: 'center', shadow: 0, alpha: a });
      font.draw(ui, S.boss.defeat ?? '', W / 2, 88, { font: FONT_UI, color: 0xe0d8c8, align: 'center', alpha: a });
    }
    void T;
  }
}

/** верх первой опоры под точкой x */
function standYFor(/** @type {any} */ grid, /** @type {number} */ x) {
  const tx = Math.floor(x / 8);
  for (let ty = 1; ty < grid.h; ty++) { const k = grid.kinds[ty * grid.w + tx], up = grid.kinds[(ty - 1) * grid.w + tx]; if ((k === 1 || k === 2) && up !== 1) return ty * 8; }
  return grid.pxH - 16;
}

/** ввод автопилота плюс удар и бросок, когда враг или босс рядом */
function demoInput(/** @type {any} */ base, /** @type {any} */ S) {
  const h = S.hero, near = S.enemies.some((/** @type {any} */ e) => Math.abs(e.x - h.x) < 22 && Math.abs(e.y - h.y) < 30);
  const bossNear = S.boss && !S.boss.dead && S.bossOn;
  const tick = Math.floor(S.time * 60);
  const atk = near || (bossNear && Math.abs(S.boss.x - h.x) < 26);
  const hop = bossNear && S.boss.y - (S.boss.h ?? 30) < h.y - 40 && Math.abs(S.boss.x - h.x) < 30 && tick % 40 === 0;
  const thr = bossNear && tick % 30 === 0;
  const K = new Set(['left', 'right', 'up', 'down', 'jump']);
  return {
    down: (/** @type {string} */ a) => !K.has(a) ? false : (a === 'right' && bossNear ? Math.abs(S.boss.x - h.x) > 20 && S.boss.x > h.x : a === 'left' && bossNear ? Math.abs(S.boss.x - h.x) > 20 && S.boss.x < h.x : base.down(a)),
    pressed: (/** @type {string} */ a) => (a === 'jump' && hop ? true : a === 'attack' ? atk && tick % 8 === 0 : a === 'throw' ? thr : !K.has(a) ? false : base.pressed(a)),
    buffered: (/** @type {string} */ a, /** @type {number} */ t) => K.has(a) && base.buffered(a, t),
    consume: (/** @type {string} */ a) => { if (K.has(a)) base.consume(a); },
    axisX: () => (bossNear ? (Math.abs(S.boss.x - h.x) > 20 ? Math.sign(S.boss.x - h.x) : 0) : base.axisX()),
    axisY: () => base.axisY(),
  };
}

function touchesKind(/** @type {any} */ map, /** @type {any} */ grid, /** @type {any} */ b, /** @type {number} */ kind) {
  const x0 = Math.floor((b.x + 1) / 8), x1 = Math.floor((b.x + b.w - 2) / 8), y0 = Math.floor(b.y / 8), y1 = Math.floor((b.y + b.h - 1) / 8);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (tx >= 0 && ty >= 0 && tx < grid.w && ty < grid.h && grid.kinds[ty * grid.w + tx] === kind) return true;
  void map;
  return false;
}

/** звуки событий: синт-рецепты движка подбираются по ключевым словам id */
function sfx(/** @type {any} */ app, /** @type {string} */ type, /** @type {any} */ e) {
  const A = app.audio;
  const map = /** @type {Record<string, [string, number?, number?]>} */ ({
    jump: ['jump', 0.6], land: ['land', 0.5], swing: ['whoosh', 0.6, 1.2], throw: ['whoosh', 0.5, 1.6], dash: ['dash', 0.7],
    enemy_hit: ['hit', 0.7], enemy_die: ['explosion', 0.35, 2], hero_hurt: ['hurt', 0.9], hero_die: ['death', 0.9],
    coin: ['coin', 0.5], pickup: ['pickup', 0.7], checkpoint: ['ui_select', 0.8, 0.8], cheat: ['ignite', 1], parry: ['hit', 0.8, 1.6],
    explode: ['explosion', 0.8], laser: ['blip', 0.6, 2], aim: ['blip', 0.3, 1.4], alarm: ['error', 0.5, 1.8], book_hop: ['step', 0.5, 0.8],
    boss_hit: ['hit', 0.9, 0.7], boss_die: ['explosion', 1, 0.6], boss_start: ['growl', 0.8], revive: ['growl', 0.5, 1.6],
  });
  const m = map[type];
  if (!m) return;
  A.play(m[0], { gain: m[1] ?? 1, pitch: m[2] ?? 1, x: e?.x, y: e?.y });
}
