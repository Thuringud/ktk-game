// @ts-check
// Уровень 2 «Лекционный амфитеатр»: ярусы парт вверх и вниз, скучные лекции в воздухе, методички на рядах.
import { createLayout } from '../level/layout.js';

const F = 20;

export default function build() {
  const L = createLayout(248);
  L.mark(3, F, 'S');
  L.mark(12, F, 'r');
  // ярусы вверх: каждая ступень — ряд парт
  for (let i = 0; i < 6; i++) { L.step(22 + i * 7, 7, i + 1); L.desk(24 + i * 7, 21 - (i + 1) - 3, 4); }
  L.step(64, 46, 6);
  for (let i = 0; i < 5; i++) { L.step(110 + i * 7, 7, 5 - i); L.desk(112 + i * 7, 21 - (5 - i) - 3, 3); }
  L.mark(30, F - 2, 'm');
  L.mark(36, F - 6, 'l');
  L.mark(43, F - 4, 'o'); L.mark(50, F - 5, 'o'); L.mark(57, F - 6, 'o');
  L.mark(46, F - 4, 'r');
  // верхний проход
  L.mark(68, F - 6, 'T', 'Лекцию можно перебить конспектом (K)');
  L.mark(78, F - 6, 'l');
  L.mark(84, F - 6, 'k');
  L.desk(88, F - 10, 5); L.mark(90, F - 11, 'Z');
  L.mark(96, F - 6, 'x');
  L.mark(104, F - 6, 'C');
  // ярусы вниз с кнопками на рядах
  for (let i = 0; i < 5; i++) L.tacks(110 + i * 7 + 5, 1, 20 - (5 - i));
  L.mark(112, F - 5, 'm');
  L.mark(126, F - 4, 'l');
  L.mark(134, F - 2, 'r');
  // нижний ряд у доски: яма-оркестровка
  L.pit(158, 3);
  L.mark(150, F, 'm');
  L.desk(162, 17, 4); L.desk(168, 14, 4);
  L.mark(170, 13, 'o'); L.mark(171, 13, 'o');
  L.mark(178, F, 'x');
  L.mark(186, F, 'l');
  L.mark(192, F, 'k');
  L.mark(200, F, 'C');
  L.bossArena(208);
  L.block(232, 17, 3, 4, 'lectern');
  L.mark(226, F, 'B');
  return L;
}
