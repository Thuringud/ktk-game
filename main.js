// @ts-check
// «Кабинет 201» — точка входа: шрифты, ввод, звук, сцены.
import './src/ui/cyrillic.js';
import { createApp, createInput, setFrame } from './engine/pixelcore.js';
import { W, H } from './src/config.js';
import { levelScene } from './src/level/scene.js';
import { SCREENS, applySettings, inputOptions } from './src/ui/screens.js';
import { installMusic } from './src/audio.js';

setFrame(W, H);
const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('view'));
const params = new URLSearchParams(location.search);
const direct = params.get('level');
/** @type {null | (() => void)} */ let musicTick = null;
const app = await createApp({
  canvas, width: W, height: H, seed: 1,
  scenes: { level: levelScene, ...SCREENS },
  initial: direct ? 'level' : 'title',
  initialData: direct ? { level: direct, fresh: true } : undefined,
  input: createInput(inputOptions()),
  audio: { manifest: {}, storageKey: 'kab201.audio' },
  onTick: () => { if (musicTick) musicTick(); },
});
musicTick = installMusic(app);
applySettings(app);
app.start();
canvas.focus();
