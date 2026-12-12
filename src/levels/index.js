// @ts-check
import l1 from './l1.js';
import l2 from './l2.js';
import l3 from './l3.js';
import l4 from './l4.js';
import l5 from './l5.js';

/**
 * @typedef {{ id: string, n: number, title: string, floor: string, theme: string, seed: number, build: () => any, boss: string, music: string, intro: string }} LevelDef
 */

/** @type {Record<string, LevelDef>} */
export const LEVEL_DEFS = {
  l1: { id: 'l1', n: 1, title: 'Проходная', floor: '1 этаж', theme: 'hall', seed: 11, build: l1, boss: 'b1', music: 'l1',
    intro: 'Пропуск забыт дома. Гардероб закрыт. Первая пара уже идёт.' },
  l2: { id: 'l2', n: 2, title: 'Лекционный амфитеатр', floor: '1 этаж, ауд. 105', theme: 'amphi', seed: 23, build: l2, boss: 'b2', music: 'l2',
    intro: 'Третий час лекции. Глаза слипаются.' },
  l3: { id: 'l3', n: 3, title: 'Компьютерный класс', floor: '1 этаж, ауд. 118', theme: 'lab', seed: 37, build: l3, boss: 'b3', music: 'l3',
    intro: 'Перекличка по лазерной указке.' },
  l4: { id: 'l4', n: 4, title: 'Библиотека и столовая', floor: 'переход', theme: 'library', seed: 41, build: l4, boss: 'b4', music: 'l4',
    intro: 'Реферат надо сдать до обеда. Обед через пять минут.' },
  l5: { id: 'l5', n: 5, title: 'Кабинет 201', floor: '2 этаж', theme: 'dean', seed: 53, build: l5, boss: 'b5', music: 'l5',
    intro: 'Деканат. Приёмные часы заканчиваются.' },
};
