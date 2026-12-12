// @ts-check
// Цвета интерфейса: школьная доска и мел. UI рисуется после снапа палитры точными цветами.
import { createUiTheme, FONT_UI, FONT_BOLD, FONT_TINY } from '../../engine/pixelcore.js';

export const UI = {
  ink: 0x0a1410, board: 0x1c3a2c, boardHi: 0x2a5240, chalk: 0xeef0e4, chalkDim: 0x9cae9e, accent: 0xffd860, red: 0xe8443a,
};

export const THEME = createUiTheme({
  ink: UI.ink, fill: UI.board, fillAlpha: 1, frame: 0x8a6a3e, frameLo: 0x4a3420, inner: UI.boardHi,
  text: UI.chalkDim, textHi: UI.chalk, textDim: 0x6a7e70, textOff: 0x4a5a50, accent: UI.accent,
  barFrom: 0x6a8a74, barTo: UI.accent, cell: 0x14281e,
  font: FONT_UI, fontBold: FONT_BOLD, fontTiny: FONT_TINY,
});
