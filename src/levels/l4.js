// @ts-check
// Уровень 4 «Библиотека и столовая»: стеллажи, полки, стремянки, пересдачи, рефераты, кофе в столовой.
import { createLayout } from '../level/layout.js';

const F = 20;

export default function build() {
  const L = createLayout(260);
  L.mark(3, F, 'S');
  L.mark(10, F, 'T', 'Тихо! Библиотека.');
  L.desk(14, 18, 3);
  L.block(18, 16, 4, 5, 'bookcase');
  L.desk(22, 13, 6, 'shelf');
  L.block(28, 16, 4, 5, 'bookcase');
  L.mark(25, 12, 'o'); L.mark(26, 12, 'o');
  L.mark(36, F, 'x');
  L.mark(42, F, 'r');
  L.desk(44, 18, 3);
  L.block(48, 16, 4, 5, 'bookcase');
  L.ladder(53, 10, 20);
  L.desk(54, 10, 6, 'shelf'); L.mark(57, 9, 'Z');
  L.desk(55, 18, 3);
  L.block(59, 16, 4, 5, 'bookcase');
  L.mark(66, F, 'p');
  L.mark(72, F, 'd');
  L.mark(80, F, 'C');
  // читальный зал: длинные столы, на столах методички
  L.desk(86, 17, 8); L.desk(98, 17, 8);
  L.mark(90, 16, 'm'); L.mark(102, 16, 'm');
  L.mark(95, F, 'x');
  L.tacks(108, 3);
  L.mark(116, F, 'r'); L.mark(120, F, 'x');
  // столовая: подносы, кофе, раздача
  L.mark(128, F, 'T', 'Столовая. Кофе восстанавливает нервы.');
  L.mark(134, F, 'k');
  L.block(140, 17, 10, 4, 'counter');
  L.mark(144, 16, 'o'); L.mark(146, 16, 'o'); L.mark(148, 16, 'p');
  L.pit(152, 3);
  L.desk(158, 17, 5); L.desk(166, 17, 5); L.desk(174, 17, 5);
  L.mark(162, F, 'd'); L.mark(170, F, 'x'); L.mark(178, F, 'l');
  L.mark(186, F, 'k');
  L.desk(186, 18, 3);
  L.block(190, 16, 4, 5, 'bookcase');
  L.mark(198, F, 'm'); L.mark(204, F, 'x');
  L.mark(212, F, 'C');
  L.bossArena(220);
  L.desk(226, 15, 5, 'shelf'); L.desk(249, 15, 5, 'shelf');
  L.mark(240, F, 'B');
  return L;
}
