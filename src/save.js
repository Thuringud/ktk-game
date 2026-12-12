// @ts-check
// Сохранение прогресса и настроек. createStore движка не бросает исключений: в приватном окне всё живёт в памяти.
import { createStore } from '../engine/pixelcore.js';

export const save = createStore({
  key: 'kab201.save', version: 1,
  defaults: {
    unlocked: 1,             // сколько этажей открыто
    current: null,           // { level, checkpoint, coins, hp } — для «Продолжить»
    coins: 0,                // стипендия между уровнями
    upgrades: { hp: 0, ammo: 0 },
    zachetki: {},            // id уровня → true
    best: {},                // id уровня → лучшее время, с
    wallJump: false,
    endings: {},
  },
  sanitize: (d) => ({ ...d, unlocked: Math.max(1, Math.min(5, d.unlocked | 0)), coins: Math.max(0, d.coins | 0) }),
});
save.load();

export const settings = createStore({
  key: 'kab201.settings', version: 1,
  defaults: {
    master: 0.8, music: 0.6, sfx: 0.8,
    scale: 0,                // 0 = по окну, иначе целый масштаб
    fullscreen: false,
    quality: 'auto',         // auto | low | high
    shake: true,
    difficulty: 'normal',
    keys: {},                // действие → код клавиши (переназначение)
  },
  sanitize: (d) => ({
    ...d,
    master: clamp01(d.master), music: clamp01(d.music), sfx: clamp01(d.sfx),
    difficulty: ['easy', 'normal', 'hard'].includes(d.difficulty) ? d.difficulty : 'normal',
    quality: ['auto', 'low', 'high'].includes(d.quality) ? d.quality : 'auto',
  }),
});
settings.load();

function clamp01(/** @type {any} */ v) { const n = +v; return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0.8; }
