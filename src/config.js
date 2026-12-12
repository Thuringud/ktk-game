// @ts-check
// Общие числа игры. Кадр 320×180: герой 22 px читается лицом, а ×4 и ×6 дают 1280×720 и 1920×1080 без дробного
// масштаба.
export const W = 320, H = 180;
export const TILE = 8;
/** высота всех уровней в тайлах: 184 px, камера по вертикали почти не ходит */
export const ROWS = 23;
/** верх пола: два тайла сечения (16 px, 9 % кадра — по правилу скилла сечение не больше 12 %) */
export const FLOOR_ROW = 21;
export const FLOOR_Y = FLOOR_ROW * TILE;

export const HERO_H = 26;

/** порядок уровней: id совпадает с файлом src/levels/<id>.js */
export const LEVELS = ['l1', 'l2', 'l3', 'l4', 'l5'];

/** сложности: сколько «нервов» и есть ли чекпоинты */
export const DIFFICULTY = {
  easy: { label: 'Бюджет', hp: 8, checkpoints: true, dmg: 1 },
  normal: { label: 'Норма', hp: 5, checkpoints: true, dmg: 1 },
  hard: { label: 'Отчисление', hp: 3, checkpoints: false, dmg: 1 },
};
