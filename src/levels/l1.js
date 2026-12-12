// @ts-check
// Уровень 1 «Проходная»: обучение. Скамейки, шкафчики гардероба, ремонтная яма, первые рефераты и методички.
import { createLayout } from '../level/layout.js';

const F = 20; // ряд, на котором стоят на полу

export default function build() {
  const L = createLayout(232);
  L.mark(3, F, 'S');
  L.mark(6, F, 'T', '← →  ходить');
  L.mark(20, F, 'T', 'ПРОБЕЛ — прыжок');
  L.block(24, 19, 3, 2, 'locker');
  L.mark(34, F, 'T', 'J — удар рюкзаком');
  L.mark(44, F, 'r');
  L.mark(52, F, 'o'); L.mark(54, F, 'o'); L.mark(56, F, 'o');
  L.desk(60, 18, 5);
  L.mark(62, 17, 'o');
  L.mark(68, F, 'T', 'K — бросок конспектом');
  L.mark(80, F, 'r');
  L.mark(86, F, 'r');
  // гардероб: ряд шкафчиков, по ним прыгать
  L.block(92, 17, 4, 4, 'locker');
  L.block(99, 15, 4, 6, 'locker');
  L.mark(100, 14, 'k');
  L.block(106, 17, 4, 4, 'locker');
  L.mark(112, F, 'C');
  L.mark(114, F, 'T', 'SHIFT — рывок');
  // ремонтная яма с кнопками
  L.pit(120, 4);
  L.mark(118, F, 'm');
  L.tacks(130, 3);
  L.desk(129, 17, 5);
  L.mark(131, 16, 'o');
  L.mark(140, F, 'r');
  L.mark(146, F, 'm');
  L.desk(150, 18, 4); L.desk(157, 15, 4); L.desk(164, 12, 4);
  L.mark(165, 11, 'Z');
  L.mark(170, F, 'r');
  L.pit(176, 3);
  L.mark(182, F, 'o'); L.mark(184, F, 'o');
  L.mark(186, F, 'k');
  L.mark(188, F, 'C');
  L.bossArena(192);
  L.mark(214, F, 'B');
  return L;
}
