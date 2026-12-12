// @ts-check
// Экраны вне уровня: главное меню, выбор этажа, настройки, клавиши, пауза, магазин, «Отчислен», концовка.
import { createMenu, font, FONT_UI, FONT_BOLD, FONT_TINY, panel, SYM, makeIcon, drawIcon, scaleIcon } from '../../engine/pixelcore.js';
import { W, H, LEVELS, DIFFICULTY, ECONOMY } from '../config.js';
import { THEME, UI } from './theme.js';
import { save, settings } from '../save.js';
import { LEVEL_DEFS } from '../levels/index.js';
import { getWorld } from '../level/scene.js';

const SD = settings.data;
const ONOFF = ['Вкл', 'Выкл'];

// ---- ввод и переназначение клавиш -------------------------------------------------------------------------
/** действие → «виртуальная» клавиша, на которую движок уже настроен */
export const REBIND = { jump: 'Space', attack: 'KeyJ', throw: 'KeyK', dash: 'ShiftLeft', cheat: 'KeyI' };
const ACTION_NAMES = { jump: 'Прыжок', attack: 'Удар рюкзаком', throw: 'Бросок конспекта', dash: 'Рывок', cheat: 'Шпаргалка' };

export function inputOptions() {
  return {
    preset: 'platformer', extraActions: ['throw', 'cheat'],
    extraKeys: {
      Space: ['jump', 'confirm'], KeyZ: ['jump', 'confirm'], ArrowUp: ['up', 'jump'], KeyW: ['up', 'jump'],
      KeyJ: ['attack'], KeyX: ['attack', 'cancel'],
      KeyK: ['throw'], KeyC: ['throw'],
      ShiftLeft: ['dash'], ShiftRight: ['dash'], KeyL: ['dash'],
      KeyI: ['cheat'], KeyV: ['cheat'],
    },
  };
}

/** физическая клавиша → виртуальная: пользовательские привязки подменяют событие до движка */
let remap = new Map();
function rebuildRemap() {
  remap = new Map();
  for (const [a, code] of Object.entries(SD.keys || {})) if (code && REBIND[/** @type {keyof typeof REBIND} */ (a)] && code !== REBIND[/** @type {keyof typeof REBIND} */ (a)]) remap.set(code, REBIND[/** @type {keyof typeof REBIND} */ (a)]);
}
/** @type {null | ((code: string) => void)} */ let captureKey = null;
for (const type of ['keydown', 'keyup']) {
  window.addEventListener(type, (ev) => {
    const e = /** @type {KeyboardEvent} */ (ev);
    if (!e.isTrusted) return;
    if (captureKey && type === 'keydown') { e.preventDefault(); e.stopImmediatePropagation(); const f = captureKey; captureKey = null; f(e.code); return; }
    const to = remap.get(e.code);
    if (!to) return;
    e.preventDefault(); e.stopImmediatePropagation();
    (e.target || window).dispatchEvent(new KeyboardEvent(type, { code: to, key: to, bubbles: true, repeat: e.repeat }));
  }, true);
}
rebuildRemap();

/** @param {string} code */
const keyLabel = (code) => code.replace(/^Key/, '').replace(/^Digit/, '').replace('ShiftLeft', 'SHIFT').replace('ShiftRight', 'R-SHIFT').replace('Space', 'ПРОБЕЛ')
  .replace('ArrowLeft', SYM.left).replace('ArrowRight', SYM.right).replace('ArrowUp', SYM.up).replace('ArrowDown', SYM.down).replace('Enter', 'ENTER').replace('Escape', 'ESC').toUpperCase();

// ---- применение настроек -----------------------------------------------------------------------------------
/** @param {any} app */
export function applySettings(app) {
  app.audio.setVolume('master', SD.master);
  app.audio.setVolume('music', SD.music);
  app.audio.setVolume('sfx', SD.sfx);
  app.audio.setVolume('ui', SD.sfx);
  const c = /** @type {HTMLCanvasElement} */ (document.getElementById('view'));
  if (SD.scale > 0) { c.style.width = `${W * SD.scale}px`; c.style.height = `${H * SD.scale}px`; c.style.margin = 'auto'; c.style.position = 'absolute'; c.style.inset = '0'; }
  else { c.style.width = '100vw'; c.style.height = '100vh'; c.style.position = ''; c.style.inset = ''; }
  try {
    if (SD.quality === 'auto') app.renderer.setAutoQuality?.(true);
    else app.renderer.setQuality?.(SD.quality === 'low' ? 'low' : 'high');
  } catch { /* рендерер без уровней качества */ }
}
function setFullscreen(/** @type {boolean} */ on) {
  try {
    if (on && !document.fullscreenElement) document.documentElement.requestFullscreen?.();
    if (!on && document.fullscreenElement) document.exitFullscreen?.();
  } catch { /* браузер не дал */ }
}

// ---- общий фон: холл первого этажа, камера медленно едет --------------------------------------------------
function backdrop(/** @type {any} */ app) {
  const WD = getWorld('l1');
  const cam = { x: 0, y: 4, shakeX: 0, shakeY: 0 };
  return {
    cam,
    enter() { app.renderer.setEnvironment(WD.env); app.renderer.preloadPalette('lvl-l1'); app.setLayers(WD.baked); },
    tick(/** @type {number} */ dt) { cam.x = (cam.x + dt * 12) % (WD.grid.pxW - W - 330); },
    render(/** @type {any} */ r) {
      // лампы холла горят и в меню
      for (const l of WD.lights) if (Math.abs(l.x - cam.x - W / 2) < W) r.addLight({ x: l.x, y: l.y, color: l.color, intensity: 0.9, radius: l.radius, kind: 'point', soft: true });
    },
  };
}

/** затемнение и доска-панель по центру */
function board(/** @type {any} */ ui, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ w, /** @type {number} */ h, a = 1) {
  panel(ui, x, y, w, h, THEME.panels.window, a);
}
const title = (/** @type {any} */ ui, /** @type {string} */ s, /** @type {number} */ y) => font.draw(ui, s, W / 2, y, { font: FONT_BOLD, color: UI.chalk, align: 'center', shadow: 0x000000 });
const hint = (/** @type {any} */ ui, /** @type {string} */ s) => font.draw(ui, s, W / 2, H - 10, { font: FONT_TINY, color: UI.chalkDim, align: 'center', shadow: 0 });

/** общий обработчик меню: звук и возврат события */
function menuTick(/** @type {any} */ app, /** @type {any} */ m) {
  const e = m.update(1 / 60, app.input);
  if (!e) return null;
  if (e.type === 'move') app.audio.ui('ui_move');
  else if (e.type === 'select') app.audio.ui('ui_select');
  else if (e.type === 'back') app.audio.ui('ui_back');
  else if (e.type === 'change') app.audio.ui('ui_move');
  return { ...e };
}

function startLevel(/** @type {any} */ app, /** @type {string} */ id, /** @type {any} */ extra = {}) {
  app.audio.stopMusic?.();
  app.switchTo('level', { level: id, ...extra });
}

// ---- сцены ---------------------------------------------------------------------------------------------------
/** @type {Record<string, (app: any, data?: any) => any>} */
export const SCREENS = {
  title(app) {
    const bg = backdrop(app);
    const hasSave = !!save.data.current || save.data.unlocked > 1;
    const m = createMenu([
      ...(hasSave ? [{ id: 'cont', label: 'Продолжить' }] : []),
      { id: 'new', label: 'Новая игра' },
      { id: 'select', label: 'Выбор этажа' },
      { id: 'settings', label: 'Настройки' },
      { id: 'controls', label: 'Управление' },
      { id: 'credits', label: 'Авторы' },
    ], { theme: THEME });
    let t = 0;
    return {
      camera: bg.cam,
      enter() { bg.enter(); app.audio.playMusic?.('title'); },
      update(/** @type {number} */ dt) {
        t += dt; bg.tick(dt);
        const e = menuTick(app, m);
        if (!e || e.type !== 'select') return;
        if (e.id === 'cont') { const c = save.data.current; startLevel(app, c ? c.level : LEVELS[Math.min(4, save.data.unlocked - 1)], c && c.checkpoint != null ? { checkpoint: c.checkpoint } : { fresh: true }); }
        if (e.id === 'new') { save.data.current = null; save.data.coins = 0; save.data.upgrades = { hp: 0, ammo: 0 }; save.data.wallJump = false; save.save(); app.switchTo('story', { next: 'l1' }); }
        if (e.id === 'select') app.push('select');
        if (e.id === 'settings') app.push('settings');
        if (e.id === 'controls') app.push('controls');
        if (e.id === 'credits') app.push('credits');
      },
      render(/** @type {any} */ r) { bg.render(r); },
      drawUi(/** @type {any} */ ui) {
        ui.rect(0, 0, W, H, 0x000000, 0.35);
        // табличка «КАБИНЕТ №201» как на двери
        const tw = 176, tx = (W - tw) / 2, ty = 18 + Math.round(Math.sin(t * 1.4));
        ui.rect(tx - 2, ty - 2, tw + 4, 40, 0x3a2410, 1);
        ui.rect(tx, ty, tw, 36, 0xc8a050, 1);
        ui.rect(tx + 2, ty + 2, tw - 4, 32, 0xe4c878, 1);
        font.draw(ui, 'КАБИНЕТ №201', W / 2, ty + 7, { font: FONT_BOLD, color: 0x2a1408, align: 'center' });
        font.draw(ui, 'ДЕКАНАТ', W / 2, ty + 22, { font: FONT_UI, color: 0x5a3414, align: 'center' });
        font.draw(ui, 'студент против бессмысленной учёбы', W / 2, ty + 44, { font: FONT_UI, color: UI.chalk, align: 'center', shadow: 0 });
        board(ui, W / 2 - 64, 84, 128, m.items.length * 13 + 10);
        m.draw(ui, W / 2, 90, { align: 'center' });
        hint(ui, '↑↓ выбор · ENTER подтвердить');
      },
    };
  },

  story(app, data) {
    const lines = [
      'Понедельник. 8:29.',
      'Студент колледжа бежит на первую пару.',
      'Впереди — пять этажей бесполезных лекций,',
      'бессмысленных заданий и преподавателей,',
      'которые требуют методичку по образцу.',
      'А в конце коридора — кабинет 201. Деканат.',
      'Там решат: допуск к сессии или отчисление.',
    ];
    let t = 0;
    const bg = backdrop(app);
    return {
      camera: bg.cam,
      enter() { bg.enter(); },
      update(/** @type {number} */ dt) {
        t += dt; bg.tick(dt);
        if (t > 0.4 && (app.input.pressed('confirm') || app.input.pressed('jump') || app.input.pressed('pause'))) {
          if (t < lines.length * 1.1) t = lines.length * 1.1; else startLevel(app, data.next, { fresh: true });
        }
      },
      render(/** @type {any} */ r) { bg.render(r); },
      drawUi(/** @type {any} */ ui) {
        ui.rect(0, 0, W, H, 0x000000, 0.75);
        lines.forEach((s, i) => { const a = Math.max(0, Math.min(1, t * 1.1 - i * 1.0)); if (a > 0) font.draw(ui, s, W / 2, 40 + i * 14, { font: FONT_UI, color: i === lines.length - 1 ? UI.accent : UI.chalk, align: 'center', alpha: a }); });
        if (t > lines.length * 1.1) hint(ui, 'ENTER — на пару');
      },
    };
  },

  select(app) {
    const items = LEVELS.map((id, i) => {
      const d = LEVEL_DEFS[id];
      return { id, label: d ? `${i + 1}. ${d.title}` : `${i + 1}. ???`, disabled: !d || i + 1 > save.data.unlocked };
    });
    const m = createMenu([...items, { id: 'back', label: 'Назад' }], { theme: THEME });
    return {
      modal: true, transparent: true,
      update() {
        const e = menuTick(app, m);
        if (!e) return;
        if (e.type === 'back' || (e.type === 'select' && e.id === 'back')) { app.pop(); return; }
        if (e.type === 'select') { app.pop(); startLevel(app, e.id, { fresh: true }); }
      },
      drawUi(/** @type {any} */ ui) {
        ui.rect(0, 0, W, H, 0x000000, 0.85);
        board(ui, 40, 20, W - 80, H - 40);
        title(ui, 'ВЫБОР ЭТАЖА', 28);
        m.draw(ui, 56, 48, { align: 'left', width: W - 112 });
        m.items.forEach((it, i) => {
          if (it.id === 'back' || it.disabled) return;
          const best = save.data.best[it.id], z = save.data.zachetki[it.id];
          font.draw(ui, `${best ? fmtTime(best) : '--:--'} ${z ? 'З' : '·'}`, W - 56, 49 + i * 13, { font: FONT_TINY, color: z ? UI.accent : UI.chalkDim, align: 'right' });
        });
        hint(ui, 'З — найдена зачётка · ESC назад');
      },
    };
  },

  settings(app) {
    const scaleChoices = ['По окну', '×2', '×3', '×4', '×5', '×6'];
    const qChoices = ['Авто', 'Низкое', 'Высокое'], qIds = ['auto', 'low', 'high'];
    const dIds = ['easy', 'normal', 'hard'], dChoices = dIds.map((d) => DIFFICULTY[/** @type {'easy'} */ (d)].label);
    const m = createMenu([
      { id: 'master', label: 'Громкость', type: 'slider', value: SD.master, min: 0, max: 1, step: 0.1 },
      { id: 'music', label: 'Музыка', type: 'slider', value: SD.music, min: 0, max: 1, step: 0.1 },
      { id: 'sfx', label: 'Звуки', type: 'slider', value: SD.sfx, min: 0, max: 1, step: 0.1 },
      { id: 'scale', label: 'Масштаб', type: 'choice', choices: scaleChoices, value: scaleChoices[SD.scale ? SD.scale - 1 : 0] },
      { id: 'fullscreen', label: 'Полный экран', type: 'choice', choices: ONOFF, value: ONOFF[document.fullscreenElement ? 0 : 1] },
      { id: 'quality', label: 'Эффекты', type: 'choice', choices: qChoices, value: qChoices[qIds.indexOf(SD.quality)] },
      { id: 'shake', label: 'Тряска экрана', type: 'choice', choices: ONOFF, value: ONOFF[SD.shake ? 0 : 1] },
      { id: 'difficulty', label: 'Сложность', type: 'choice', choices: dChoices, value: dChoices[dIds.indexOf(SD.difficulty)] },
      { id: 'keys', label: 'Клавиши…' },
      { id: 'back', label: 'Назад' },
    ], { theme: THEME });
    return {
      modal: true, transparent: true,
      update() {
        const e = menuTick(app, m);
        if (!e) return;
        if (e.type === 'back' || (e.type === 'select' && e.id === 'back')) { settings.save(); app.pop(); return; }
        if (e.type === 'select' && e.id === 'keys') { app.push('controls'); return; }
        if (e.type !== 'change') return;
        const v = e.value;
        if (e.id === 'master' || e.id === 'music' || e.id === 'sfx') SD[e.id] = Math.round(Number(v) * 10) / 10;
        if (e.id === 'scale') { const i = scaleChoices.indexOf(String(v)); SD.scale = i <= 0 ? 0 : i + 1; }
        if (e.id === 'fullscreen') { SD.fullscreen = v === ONOFF[0]; setFullscreen(SD.fullscreen); }
        if (e.id === 'quality') SD.quality = qIds[qChoices.indexOf(String(v))];
        if (e.id === 'shake') SD.shake = v === ONOFF[0];
        if (e.id === 'difficulty') SD.difficulty = dIds[dChoices.indexOf(String(v))];
        applySettings(app); settings.save();
      },
      drawUi(/** @type {any} */ ui) {
        ui.rect(0, 0, W, H, 0x000000, 0.85);
        board(ui, 30, 10, W - 60, H - 20);
        title(ui, 'НАСТРОЙКИ', 17);
        m.draw(ui, 46, 34, { align: 'left', width: W - 92, lineHeight: 12 });
        const it = m.items[m.index];
        const tip = it.id === 'difficulty' ? 'Сложность — со следующего входа на этаж' : it.id === 'quality' ? 'Низкое — проще свет, для слабых ноутбуков' : '←→ изменить · ESC назад';
        hint(ui, tip);
      },
    };
  },

  controls(app) {
    const acts = /** @type {(keyof typeof REBIND)[]} */ (Object.keys(REBIND));
    const label = (/** @type {keyof typeof REBIND} */ a) => `${ACTION_NAMES[a]}: ${keyLabel((SD.keys || {})[a] || REBIND[a])}`;
    const m = createMenu([...acts.map((a) => ({ id: a, label: label(a) })), { id: 'reset', label: 'Сбросить' }, { id: 'back', label: 'Назад' }], { theme: THEME });
    let waiting = /** @type {string | null} */ (null);
    return {
      modal: true, transparent: true,
      update() {
        if (waiting) return;
        const e = menuTick(app, m);
        if (!e) return;
        if (e.type === 'back' || (e.type === 'select' && e.id === 'back')) { settings.save(); app.pop(); return; }
        if (e.type !== 'select') return;
        if (e.id === 'reset') { SD.keys = {}; rebuildRemap(); settings.save(); acts.forEach((a, i) => { m.items[i].label = label(a); }); return; }
        waiting = e.id;
        captureKey = (code) => {
          const a = /** @type {keyof typeof REBIND} */ (waiting);
          if (code !== 'Escape') { SD.keys = { ...(SD.keys || {}), [a]: code }; rebuildRemap(); settings.save(); }
          m.items[acts.indexOf(a)].label = label(a);
          waiting = null;
        };
      },
      drawUi(/** @type {any} */ ui) {
        ui.rect(0, 0, W, H, 0x000000, 0.85);
        board(ui, 30, 12, W - 60, H - 24);
        title(ui, 'УПРАВЛЕНИЕ', 19);
        font.draw(ui, `Ходьба: ${SYM.left} ${SYM.right} / A D   Лестница: ${SYM.up} ${SYM.down}   Пауза: ESC`, W / 2, 33, { font: FONT_TINY, color: UI.chalkDim, align: 'center' });
        m.draw(ui, 50, 46, { align: 'left', width: W - 100, lineHeight: 13 });
        hint(ui, waiting ? 'Нажмите новую клавишу (ESC — отмена)' : 'ENTER — переназначить');
      },
    };
  },

  credits(app) {
    return {
      modal: true, transparent: true,
      update() { if (app.input.pressed('confirm') || app.input.pressed('cancel')) { app.audio.ui('ui_back'); app.pop(); } },
      drawUi(/** @type {any} */ ui) {
        ui.rect(0, 0, W, H, 0x000000, 0.92);
        board(ui, 40, 18, W - 80, H - 36);
        title(ui, 'АВТОРЫ', 26);
        const L = ['Игра для студентов КТК', 'Сделано под руководством преподавателя', 'Зорина Леонида Дмитриевича', '', 'Движок и пиксель-арт: pixelcore (MIT)', 'Графика, свет и музыка — процедурные.', '', 'Преподаватели-боссы вымышлены.', 'Совпадения случайны. Почти.'];
        L.forEach((s, i) => font.draw(ui, s, W / 2, 46 + i * 11, { font: FONT_UI, color: i === 2 ? UI.accent : UI.chalk, align: 'center' }));
        hint(ui, 'ESC назад');
      },
    };
  },

  pause(app, data) {
    const m = createMenu([
      { id: 'resume', label: 'Продолжить' },
      { id: 'restart', label: 'Начать этаж заново' },
      { id: 'settings', label: 'Настройки' },
      { id: 'controls', label: 'Управление' },
      { id: 'menu', label: 'В главное меню' },
    ], { theme: THEME });
    return {
      modal: true, transparent: true,
      enter() { app.audio.ui('ui_back'); },
      update() {
        if (app.input.pressed('pause')) { app.pop(); return; }
        const e = menuTick(app, m);
        if (!e) return;
        if (e.type === 'back') { app.pop(); return; }
        if (e.type !== 'select') return;
        if (e.id === 'resume') app.pop();
        if (e.id === 'restart') { app.pop(); startLevel(app, data.level, { fresh: true }); }
        if (e.id === 'settings') app.push('settings');
        if (e.id === 'controls') app.push('controls');
        if (e.id === 'menu') { app.pop(); app.audio.stopMusic?.(); app.switchTo('title'); }
      },
      drawUi(/** @type {any} */ ui) {
        ui.rect(0, 0, W, H, 0x050a08, 0.6);
        board(ui, W / 2 - 80, 34, 160, 100);
        title(ui, 'ПАУЗА', 42);
        font.draw(ui, 'перемена 5 минут', W / 2, 54, { font: FONT_TINY, color: UI.chalkDim, align: 'center' });
        m.draw(ui, W / 2, 66, { align: 'center', lineHeight: 12 });
      },
    };
  },

  gameover(app, data) {
    const m = createMenu([
      ...(data.checkpoint != null ? [{ id: 'retry', label: 'Пересдать (с кулера)' }] : []),
      { id: 'restart', label: 'Начать этаж заново' },
      { id: 'menu', label: 'В главное меню' },
    ], { theme: THEME });
    let t = 0;
    return {
      camera: { x: 0, y: 0 },
      enter() { app.audio.stopMusic?.(); app.audio.playMusic?.('army'); },
      update(/** @type {number} */ dt) {
        t += dt;
        const e = menuTick(app, m);
        if (!e || e.type !== 'select') return;
        if (e.id === 'retry') startLevel(app, data.level, { checkpoint: data.checkpoint });
        if (e.id === 'restart') startLevel(app, data.level, { fresh: true });
        if (e.id === 'menu') app.switchTo('title');
      },
      drawUi(/** @type {any} */ ui) {
        ui.rect(0, 0, W, H, 0x0a0606, 1);
        // бланк приказа
        // студент в форме слева, приказ справа
        drawIcon(ui, SOLDIER, 14, 14 + (Math.floor(t * 2) % 2));
        const cx = 200;
        ui.rect(104, 12, 192, 92, 0xeeeadc, 1);
        font.draw(ui, 'ПРИКАЗ', cx, 20, { font: FONT_BOLD, color: 0x1a1418, align: 'center' });
        font.draw(ui, 'об отчислении студента', cx, 34, { font: FONT_UI, color: 0x3a3438, align: 'center' });
        font.draw(ui, 'за нервное истощение.', cx, 46, { font: FONT_UI, color: 0x3a3438, align: 'center' });
        font.draw(ui, 'Теперь придётся идти на СВО.', cx, 60, { font: FONT_UI, color: 0x3a3438, align: 'center' });
        const k = Math.min(1, t * 2);
        if (k > 0.5) { ui.rect(184, 78, 54, 20, 0xc02820, 0.85); font.draw(ui, 'ОТЧИСЛЕН', 211, 85, { font: FONT_TINY, color: 0xffffff, align: 'center' }); }
        m.draw(ui, W / 2, 114, { align: 'center' });
      },
    };
  },

  intermission(app, data) {
    const d = LEVEL_DEFS[data.level], nextId = LEVELS[d.n];
    const U = save.data.upgrades;
    const items = () => [
      { id: 'hp', label: `Термос кофе: +1 нерв (${ECONOMY.price.hp(U.hp)})`, disabled: U.hp >= 3 },
      { id: 'ammo', label: `Тетрадь: +1 конспект (${ECONOMY.price.ammo(U.ammo)})`, disabled: U.ammo >= 2 },
      { id: 'next', label: 'На следующий этаж' },
      { id: 'menu', label: 'В главное меню' },
    ];
    const m = createMenu(items(), { theme: THEME, index: 2 });
    let msg = d.n === 2 ? 'Открыт прыжок от стены: прыгайте, прижавшись к стене' : '';
    return {
      camera: { x: 0, y: 0 },
      enter() { app.audio.playMusic?.('victory'); },
      update() {
        const e = menuTick(app, m);
        if (!e || e.type !== 'select') return;
        if (e.id === 'hp' || e.id === 'ammo') {
          const cost = e.id === 'hp' ? ECONOMY.price.hp(U.hp) : ECONOMY.price.ammo(U.ammo);
          if (save.data.coins >= cost) { save.data.coins -= cost; U[e.id]++; save.save(); msg = 'Куплено!'; app.audio.play('coin'); }
          else { msg = 'Не хватает стипендии'; app.audio.play('error', { gain: 0.5 }); }
          const idx = m.index; m.items.splice(0, m.items.length, ...items()); m.select(idx);
        }
        if (e.id === 'next') startLevel(app, nextId, { fresh: true });
        if (e.id === 'menu') app.switchTo('title');
      },
      drawUi(/** @type {any} */ ui) {
        ui.rect(0, 0, W, H, 0x0c1410, 1);
        title(ui, 'СЕССИЯ СДАНА', 12);
        font.draw(ui, `${d.floor}: ${d.title}`, W / 2, 26, { font: FONT_UI, color: UI.chalkDim, align: 'center' });
        font.draw(ui, `Время ${fmtTime(data.time)}   Монеты +${data.coins}   За сессию +${ECONOMY.sessionBonus}   ${data.zach ? `Зачётка +${ECONOMY.zachetkaBonus}` : 'Зачётки нет'}`, W / 2, 40, { font: FONT_TINY, color: UI.chalk, align: 'center' });
        // кофейный автомат
        ui.rect(20, 54, 64, 100, 0x6a1a1a, 1); ui.rect(24, 58, 56, 40, 0x1a2a3a, 1); ui.rect(28, 62, 48, 12, 0x3a8ab0, 1);
        font.draw(ui, 'КОФЕ', 52, 65, { font: FONT_TINY, color: 0xe8f8ff, align: 'center' });
        ui.rect(40, 110, 24, 20, 0x1a1414, 1); ui.rect(46, 116, 12, 12, 0xe8dccc, 1);
        board(ui, 96, 54, 208, 66);
        m.draw(ui, 104, 60, { align: 'left', width: 192, lineHeight: 14 });
        font.draw(ui, `Стипендия: ${save.data.coins}`, 200, 128, { font: FONT_UI, color: 0xf0d27a, align: 'center' });
        if (msg) font.draw(ui, msg, 200, 142, { font: FONT_TINY, color: UI.accent, align: 'center', maxWidth: 200 });
      },
    };
  },

  ending(app, data) {
    const all = LEVELS.every((id) => save.data.zachetki[id]);
    save.data.endings[all ? 'good' : 'normal'] = true; save.save();
    let t = 0;
    const lines = all
      ? ['Декан открывает зачётку и видит все пять подписей.', '«Допущен. И... автоматом. Идите уже.»', 'Студент выходит из 201-го кабинета', 'в коридор, где больше нет ни одной методички.', '', 'ХОРОШАЯ КОНЦОВКА']
      : ['«Допущен к сессии», — бурчит декан.', 'Студент выходит из кабинета 201.', 'Впереди сессия. Но это уже другая история.', '', 'Найдите все пять зачёток', 'и вернитесь за хорошей концовкой.'];
    return {
      camera: { x: 0, y: 0 },
      enter() { app.audio.playMusic?.('victory'); },
      update(/** @type {number} */ dt) { t += dt; if (t > 3 && (app.input.pressed('confirm') || app.input.pressed('pause'))) app.switchTo('title'); },
      drawUi(/** @type {any} */ ui) {
        ui.rect(0, 0, W, H, 0x0a0c10, 1);
        title(ui, 'ДОПУЩЕН!', 24);
        lines.forEach((s, i) => { const a = Math.max(0, Math.min(1, t - i * 0.6)); font.draw(ui, s, W / 2, 50 + i * 14, { font: FONT_UI, color: i === lines.length - 1 && all ? UI.accent : UI.chalk, align: 'center', alpha: a }); });
        font.draw(ui, `Время: ${fmtTime(data.time)}`, W / 2, 148, { font: FONT_TINY, color: UI.chalkDim, align: 'center' });
        if (t > 3) hint(ui, 'ENTER — в главное меню');
      },
    };
  },
};

// Студент после приказа: каска, форма, автомат, а за спиной всё тот же красный рюкзак.
// Строка — ряд пикселей, символ — цвет; рисуется в интерфейсе точными цветами, поверх затемнения.
const SOLDIER_ART = [
  '.......kkkkkk.........',
  '.....kkGGGGGGkk.......',
  '....kGGGggggggGk......',
  '....kgggggggggggk.....',
  '...kddddddddddddk.....',
  '......ksssssssk.......',
  '......ksssssesk.......',
  '......kssssssSk.......',
  '......ksssSSssk.......',
  '.......ksssssk........',
  '........kSSSk.........',
  '....kkkgggggggkk......',
  '...kppgGGggggggk......',
  '..kpppgGgggggggk......',
  '..kpppgkrrrkmmmmmmmmmk',
  '..kpppgkrrsmmmmmkk....',
  '..kpppggkssk.mmk......',
  '..kpppgggggk..mmk.....',
  '...kppgggggk...kk.....',
  '....kddddddddk........',
  '....kgggggggggk.......',
  '....kggggkggggk.......',
  '....kgggk.kgggk.......',
  '....kgggk.kgggk.......',
  '....kGggk.kGggk.......',
  '....kgggk.kgggk.......',
  '....kbbbk.kbbbk.......',
  '...kbbbbk.kbbbbk......',
  '...kkkkkk.kkkkkk......',
];
const SOLDIER = scaleIcon(makeIcon(SOLDIER_ART.join('/'), {
  k: 0x14161a, G: 0x7a8a44, g: 0x55652e, d: 0x2e3a1a, s: 0xe0b08a, S: 0xb07858, e: 0x1a1418,
  p: 0xc0382c, r: 0x7a4a24, m: 0x2c2e32, b: 0x1a1a1c,
}), 3);

function fmtTime(/** @type {number} */ s) { s = Math.round(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
