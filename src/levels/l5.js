// @ts-check
// Уровень 5 «Коридор второго этажа»: все враги разом, двери кабинетов, очередь за справкой — и кабинет 201.
import { createLayout } from '../level/layout.js';

const F = 20;

export default function build() {
  const L = createLayout(272);
  L.mark(3, F, 'S');
  L.mark(10, F, 'T', 'Кабинет 201 — в конце коридора');
  L.mark(18, F, 'r'); L.mark(24, F, 'm');
  L.desk(28, 17, 5); L.desk(36, 14, 5);
  L.mark(38, 13, 'o'); L.mark(39, 13, 'o');
  L.mark(44, F, 'u');
  L.mark(52, F, 'x'); L.mark(58, F, 'd');
  L.tacks(64, 3);
  L.desk(62, 16, 7);
  L.mark(74, F, 'l'); L.mark(80, F, 'p');
  L.mark(86, F, 'k');
  L.mark(92, F, 'C');
  // очередь за справкой: стопки бумаг-ступени
  L.block(100, 19, 3, 2, 'counter'); L.block(105, 17, 3, 4, 'counter'); L.block(110, 15, 3, 6, 'counter');
  L.mark(111, 14, 'Z');
  L.block(115, 17, 3, 4, 'counter');
  L.mark(122, F, 'x'); L.mark(126, F, 'x');
  L.pit(132, 4);
  L.desk(131, 16, 6);
  L.mark(142, F, 'd'); L.mark(146, F, 'd');
  L.mark(152, F, 'u', { delay: 0.5 });
  L.mark(160, F, 'l'); L.mark(166, F, 'm'); L.mark(170, F, 'r');
  L.desk(174, 17, 5); L.desk(182, 14, 5);
  L.mark(184, 13, 'k');
  L.mark(192, F, 'p'); L.mark(198, F, 'x');
  L.tacks(204, 4);
  L.desk(203, 16, 6);
  L.mark(214, F, 'k');
  L.mark(222, F, 'C');
  L.bossArena(232);
  L.desk(238, 16, 5); L.desk(259, 16, 5);
  L.mark(252, F, 'B');
  return L;
}
