// @ts-check
// Пасхалка: куратор выглядывает из нижнего угла экрана и требует объяснительную. Рисуется в интерфейсе
// точными цветами, как иконка из строк: свет сцены его не трогает, он «поверх игры».
import { makeIcon, scaleIcon, drawIcon, font, FONT_UI } from '../../engine/pixelcore.js';

// голова и плечи, лицом влево (выглядывает из правого угла); для левого угла строки зеркалятся
const ART = [
  '........kkkk........',
  '......kkhhhhkk......',
  '.....khhHHhhhk......',
  '....kkhhhhhhhhkk....',
  '...khhhhhhhhhhhhk...',
  '...khhsssssssshhk...',
  '..khhsssssssssshk...',
  '..khsggggsggggshk...',
  '..khsgwwgsgwwgsshk..',
  '..khsgkwgsgkwgssk...',
  '..khssggggsggggssk..',
  '...kssssSSssssssk...',
  '...ksssskkkkssssk...',
  '...kssskmmmmksssk...',
  '...kssskmttmksssk...',
  '....ksssskkksssk....',
  '.....kssssssssk.....',
  '......kkSSSSkk......',
  '....kkjjcccjjjkk....',
  '..kkjjjjcccjjjjjkk..',
  '.kjjJjjjjcjjjjJjjk..',
  'kjjJjjjjjcjjjjjJjjk.',
  'kjjJjjjjjjjjjjjJjjjk',
  'kjjjjjjjjjjjjjjjjjjk',
].map((r) => r.padEnd(20, '.'));

const COLORS = {
  k: 0x14121a, h: 0x5a301a, H: 0x7a4a24, s: 0xe0b08a, S: 0xb07858, g: 0x1a1418, w: 0xd8e8f0,
  m: 0x5a1010, t: 0xf0f0e8, j: 0x2a3a6a, J: 0x3e5490, c: 0xe8e4d8,
};
const SCALE = 2, IW = 20 * SCALE, IH = ART.length * SCALE;
const RIGHT = scaleIcon(makeIcon(ART.join('/'), COLORS), SCALE);
const LEFT = scaleIcon(makeIcon(ART.map((r) => [...r].reverse().join('')).join('/'), COLORS), SCALE);

export const CURATOR_LINES = ['Объяснительную!', 'Объяснительную!', 'Объяснительную на моё имя!', 'Где объяснительная?!'];

/** время выезда, показа и ухода, с */
const IN = 0.18, HOLD = 1.3, OUT = 0.22;
export const CURATOR_TIME = IN + HOLD + OUT;

/**
 * @param {any} ui @param {{ t: number, side: number, line: string }} c t — сколько секунд идёт показ
 * @param {number} W @param {number} H
 */
export function drawCurator(ui, c, W, H) {
  if (c.t < 0 || c.t > CURATOR_TIME) return;
  const k = c.t < IN ? c.t / IN : c.t < IN + HOLD ? 1 : 1 - (c.t - IN - HOLD) / OUT;
  // выезжает снизу вверх целыми пикселями, с отскоком в конце выезда
  const pop = c.t < IN ? k : c.t < IN + 0.08 ? 1 + 0.06 * Math.sin(((c.t - IN) / 0.08) * Math.PI) : k;
  const y = Math.round(H - IH * pop), right = c.side > 0;
  const x = right ? W - IW - 2 : 2;
  drawIcon(ui, right ? RIGHT : LEFT, x, y);
  if (k < 0.9) return;
  // облако реплики к центру экрана; на крике оно чуть дрожит
  const tw = font.measure(c.line, FONT_UI), bw = tw + 10, bh = 14;
  const jit = Math.floor(c.t * 30) % 2;
  const bx = right ? x - bw - 2 + jit : x + IW + 2 - jit, by = y + 6;
  ui.rect(bx - 1, by - 1, bw + 2, bh + 2, 0x14121a, 1);
  ui.rect(bx, by, bw, bh, 0xfff8e8, 1);
  const tx = right ? bx + bw : bx - 4;
  ui.rect(tx, by + 6, 4, 3, 0xfff8e8, 1);
  font.draw(ui, c.line, bx + 5, by + 4, { font: FONT_UI, color: 0xb01818 });
}
