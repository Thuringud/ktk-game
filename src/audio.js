// @ts-check
// Музыка без файлов: секвенсор движка играет ноты синтом на шине music. Мелодии написаны для этой игры.
import { createSequencer } from '../engine/pixelcore.js';

/** @type {Record<string, any>} */
const SONGS = {
  // меню: неторопливый «звонок на пару»
  title: { bpm: 96, tracks: [
    { voice: 'bell', steps: ['E5', null, 'C5', null, 'D5', null, 'G4', null, null, null, 'G4', null, 'D5', null, 'E5', null, 'C5', null, null, null, null, null, null, null, null, null, null, null, null, null, null, null], gain: 0.35 },
    { voice: 'pad', steps: ['C3', null, null, null, null, null, null, null, 'A2', null, null, null, null, null, null, null, 'F2', null, null, null, null, null, null, null, 'G2', null, null, null, null, null, null, null], len: 7, gain: 0.25 },
  ] },
  // 1 этаж: бодрый марш опоздавшего
  l1: { bpm: 132, tracks: [
    { voice: 'kick', steps: 'x...x...x...x...', gain: 0.5 },
    { voice: 'hat', steps: '..x...x...x...xx', gain: 0.25 },
    { voice: 'bass', steps: ['C2', null, 'C2', null, 'G1', null, 'G1', null, 'A1', null, 'A1', null, 'F1', null, 'G1', null], len: 1.5, gain: 0.45 },
    { voice: 'pluck', steps: ['E4', null, 'G4', 'C5', null, 'G4', 'E4', null, 'D4', null, 'G4', 'B4', null, 'G4', 'D4', null, 'C4', null, 'E4', 'A4', null, 'E4', 'C4', null, 'F4', 'E4', 'D4', null, 'B3', null, 'G3', null], gain: 0.3 },
  ] },
  // лекционная: сонный вальс с органом
  l2: { bpm: 84, stepsPerBeat: 2, tracks: [
    { voice: 'organ', steps: ['A2', 'E3', 'E3', 'F2', 'C3', 'C3', 'D2', 'A2', 'A2', 'E2', 'B2', 'B2'], gain: 0.25 },
    { voice: 'bowed', steps: ['A4', null, null, 'C5', null, 'B4', 'A4', null, null, 'G#4', null, null, 'A4', null, 'E4', 'F4', null, 'D4', 'E4', null, null, null, null, null], len: 2, gain: 0.22 },
  ] },
  // компьютерный класс: чиптюн с арпеджио
  l3: { bpm: 140, tracks: [
    { voice: 'kick', steps: 'x..x..x.x..x..x.', gain: 0.45 },
    { voice: 'snare', steps: '....x.......x...', gain: 0.3 },
    { voice: 'lead', steps: ['D4', 'F4', 'A4', 'D5', 'A4', 'F4', 'D4', 'F4', 'C4', 'E4', 'G4', 'C5', 'G4', 'E4', 'C4', 'E4', 'Bb3', 'D4', 'F4', 'Bb4', 'F4', 'D4', 'Bb3', 'D4', 'A3', 'C#4', 'E4', 'A4', 'E4', 'C#4', 'A3', 'C#4'], gain: 0.18 },
    { voice: 'bass', steps: ['D2', null, null, 'D2', null, null, 'D2', null, 'C2', null, null, 'C2', null, null, 'C2', null, 'Bb1', null, null, 'Bb1', null, null, 'Bb1', null, 'A1', null, null, 'A1', null, null, 'A1', null], gain: 0.4 },
  ] },
  // библиотека: тихо, но тревожно
  l4: { bpm: 100, tracks: [
    { voice: 'pluck', steps: ['E4', null, 'B4', null, 'G4', null, 'B4', null, 'F#4', null, 'B4', null, 'D#4', null, 'B4', null], gain: 0.28 },
    { voice: 'pad', steps: ['E2', null, null, null, null, null, null, null, 'C2', null, null, null, null, null, null, null, 'A1', null, null, null, null, null, null, null, 'B1', null, null, null, null, null, null, null], len: 7, gain: 0.3 },
    { voice: 'hat', steps: 'x.......x...x...', gain: 0.15 },
  ] },
  // коридор у деканата: марш к кабинету 201
  l5: { bpm: 120, tracks: [
    { voice: 'kick', steps: 'x.....x.x.......', gain: 0.55 },
    { voice: 'snare', steps: '....x.......x..x', gain: 0.3 },
    { voice: 'bass', steps: ['G1', null, 'G1', 'G1', null, null, 'Bb1', null, 'C2', null, 'C2', 'C2', null, null, 'D2', 'C2'], gain: 0.5 },
    { voice: 'organ', steps: ['G3', null, null, null, 'Bb3', null, null, null, 'A3', null, null, null, 'F#3', null, null, null], len: 3, gain: 0.2 },
  ] },
  // босс: одинаковый каркас, быстрее и громче
  boss: { bpm: 156, tracks: [
    { voice: 'kick', steps: 'x.x.x.x.x.x.x.xx', gain: 0.5 },
    { voice: 'snare', steps: '....x.......x.x.', gain: 0.35 },
    { voice: 'bass', steps: ['E2', 'E2', 'E3', 'E2', 'G2', 'E2', 'A2', 'E2', 'E2', 'E2', 'E3', 'E2', 'B2', 'A2', 'G2', 'F#2'], gain: 0.45 },
    { voice: 'lead', steps: ['E5', null, 'B4', null, 'G4', null, 'B4', 'C5', null, 'B4', 'A4', null, 'G4', null, 'F#4', null], gain: 0.16 },
  ] },
  // «Отчислен»: строевой марш — дробь малого барабана, бас тоника-доминанта, горн на нотах трезвучия
  army: { bpm: 112, tracks: [
    { voice: 'kick', steps: 'x...x...x...x...', gain: 0.55 },
    { voice: 'snare', steps: 'x.xxx.x.x.xxx.xx', gain: 0.3 },
    { voice: 'bass', steps: ['C2', null, null, null, 'G1', null, null, null, 'C2', null, null, null, 'G1', null, 'G1', null], len: 2, gain: 0.5 },
    { voice: 'lead', steps: ['G4', null, 'G4', 'C5', null, null, 'E5', null, 'C5', null, 'G4', null, 'E4', null, null, null,
      'G4', null, 'G4', 'C5', null, null, 'E5', null, 'G5', null, null, 'E5', 'C5', null, null, null,
      'E5', null, 'E5', 'G5', null, null, 'E5', null, 'C5', null, 'E5', null, 'G4', null, null, null,
      'C5', null, 'G4', 'E4', null, null, 'G4', null, 'C5', null, null, null, null, null, null, null], len: 1.5, gain: 0.2 },
  ] },
  victory: { bpm: 120, tracks: [
    { voice: 'bell', steps: ['C5', 'E5', 'G5', 'C6', null, 'G5', 'C6', null, null, null, null, null, null, null, null, null], gain: 0.35 },
    { voice: 'pad', steps: ['C3', null, null, null, null, null, null, null, null, null, null, null, null, null, null, null], len: 14, gain: 0.3 },
  ] },
};

/** @param {any} app */
export function installMusic(app) {
  /** @type {any} */ let seq = null, name = '', t = 0, once = false;
  app.audio.playMusic = (/** @type {string} */ id) => {
    if (id === name) return;
    name = id; t = 0; once = id === 'victory';
    const s = SONGS[id];
    seq = s ? createSequencer({ bpm: s.bpm, stepsPerBeat: s.stepsPerBeat ?? 4, tracks: s.tracks }) : null;
  };
  app.audio.stopMusic = () => { seq = null; name = ''; };
  app.audio.musicName = () => name;
  // секвенсор идёт по тикам приложения, а не сцены: пауза-оверлей не обрывает музыку
  return () => {
    if (!seq) return;
    t += 1 / 60;
    if (once && t > 4) { seq = null; return; }
    seq.update(t, app.audio);
  };
}
