// @ts-check
// Уровень 3 «Компьютерный класс»: столы с мониторами, лазерные указки на перекличке, дедлайны, ручки.
import { createLayout } from '../level/layout.js';

const F = 20;

export default function build() {
  const L = createLayout(252);
  L.mark(3, F, 'S');
  L.desk(10, 17, 6); L.desk(20, 17, 6);
  L.mark(16, F, 'p');
  L.mark(30, F, 'u');
  L.mark(34, F, 'T', 'Красный луч — пригнись за столом или беги');
  L.desk(40, 17, 6); L.desk(50, 14, 5); L.desk(59, 17, 6);
  L.mark(52, 13, 'o'); L.mark(53, 13, 'o');
  L.mark(66, F, 'd');
  L.block(72, 16, 3, 5, 'locker');
  L.mark(80, F, 'u', { delay: 0.8 });
  L.tacks(84, 4);
  L.desk(83, 16, 6);
  L.mark(86, 15, 'k');
  L.mark(94, F, 'p');
  L.mark(104, F, 'C');
  // серверная: высокие стойки, ходы поверху
  L.block(110, 17, 3, 4, 'locker'); L.block(113, 14, 4, 7, 'locker'); L.block(117, 17, 3, 4, 'locker');
  L.desk(113, 10, 4);
  L.mark(115, 9, 'Z');
  L.desk(122, 17, 5);
  L.mark(134, F, 'd'); L.mark(140, F, 'r');
  L.pit(146, 4);
  L.desk(145, 16, 6);
  L.mark(154, F, 'u');
  L.mark(160, F, 'x');
  L.desk(166, 17, 6); L.desk(176, 17, 6);
  L.mark(172, F, 'p'); L.mark(182, F, 'd');
  L.mark(186, F, 'o'); L.mark(188, F, 'o'); L.mark(190, F, 'k');
  L.mark(204, F, 'C');
  L.bossArena(212);
  L.desk(220, 16, 5); L.desk(239, 16, 5);
  L.mark(230, F, 'B');
  return L;
}
