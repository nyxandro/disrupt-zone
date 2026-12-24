/** Темы первых четырёх уровней: приёмная, шахта, лес, поезд. Как читать запись — в score.ts. */
import type { Score } from './score';

/**
 * «Мы вам перезвоним»: босса-нова из телефонного ожидания. В драке та же приёмная бегает галопом,
 * у Эйчарицы — помпезный марш, где главная тема растянута и переведена в минор, а в долю бьёт печать.
 */
export const hr: Score = {
  echo: 0.3,
  moods: [
    {
      bpm: 100, swing: 0.16, gain: 0.250, form: 'AAB', low: 57,
      chords: { A: 'Cmaj7 A7 Dm7 G7 Em7 A7 Dm7 G7', B: 'Fmaj7 Fm6 Em7 A7 Dm7 G7 C6 G7' },
      layers: [
        { i: 'marimba', g: 1.49, in: 'A', to: 'echo', m: 'e5:3 g5:3 b5:6 a5:2 g5:2 | e5:6 r:2 c#5:3 e5:3 g5:2 | f5:3 a5:3 c6:6 b5:2 a5:2 | b5:6 r:10 | g5:3 b5:3 d6:6 b5:2 g5:2 | c#6:4 a5:6 r:2 e5:2 g5:2 | f5:3 e5:3 d5:4 a5:2 g5:2 f5:2 | d5:6 r:10' },
        { i: 'glock', g: 1.09, in: 'B', to: 'echo', m: 'a5:4 c6:4 e6:6 r:2 | d6:4 c6:4 ab5:6 r:2 | g5:4 b5:4 d6:6 r:2 | c#6:4 b5:4 a5:8 | f5:2 a5:2 d6:4 c6:4 a5:4 | b5:4 a5:4 g5:4 f5:4 | e5:6 g5:2 c6:8 | r:16' },
        // «оставайтесь на линии»
        { i: 'glock', g: 0.73, to: 'echo', bar: 'last', p: '........X.......', n: -5 }, { i: 'glock', g: 0.59, to: 'echo', bar: 'last', p: '............X...', n: -8 },
        { i: 'ep', g: 0.36, c: 'x..x.....x..x...', d: 3, to: 'L', strum: 0.01 },
        { i: 'upright', g: 0.66, b: '0 . . 0 7 . . 7 12 . . 12 7 . . <', d: 2.4 },
        { i: 'softKick', g: 1.1, p: 'x.....o.x.....o.' }, { i: 'rim', g: 0.67, p: 'x..x..x...x..x..', to: 'R' }, { i: 'shaker', g: 0.68, p: 'xoxoxoxoxoxoxoxo', to: 'R' }, { i: 'brush', g: 0.96, p: '....x.......x...', to: 'L' },
        { i: 'pizz', g: 1, in: 'B', a: '. . 1 . . 2 . . . . 1 . . 3 . .', to: 'R' }, { i: 'typing', g: 0.88, bar: 'last', p: '..x.xx.xxx.x....', to: 'L' },
      ],
    },
    {
      bpm: 138, gain: 0.177, form: 'ABAC', low: 57,
      chords: { A: 'C C A7 A7 Dm G7 C G7', B: 'Am Am F F Dm Dm E7 E7', C: 'C Eb F Ab C Eb F G' },
      layers: [
        { i: 'marimba', g: 1.24, in: 'A', m: 'g5:2 e5:2 g5:2 e5:2 c6:4 g5:4 | e5:2 g5:2 c6:2 e6:2 g6:4 e6:4 | c#6:2 a5:2 c#6:2 a5:2 e6:4 c#6:4 | g5:2 a5:2 c#6:2 e6:2 g6:4 e6:4 | f6:2 d6:2 f6:2 d6:2 a6:4 f6:4 | d6:2 b5:2 d6:2 f6:2 b5:4 g5:4 | c6:2 b5:2 c6:2 d6:2 e6:4 c6:4 | d6:2 c6:2 b5:2 a5:2 g5:4 r:4', n: -12, to: 'echo' },
        { i: 'glock', g: 0.48, in: 'A', m: 'g5:2 e5:2 g5:2 e5:2 c6:4 g5:4 | e5:2 g5:2 c6:2 e6:2 g6:4 e6:4 | c#6:2 a5:2 c#6:2 a5:2 e6:4 c#6:4 | g5:2 a5:2 c#6:2 e6:2 g6:4 e6:4 | f6:2 d6:2 f6:2 d6:2 a6:4 f6:4 | d6:2 b5:2 d6:2 f6:2 b5:4 g5:4 | c6:2 b5:2 c6:2 d6:2 e6:4 c6:4 | d6:2 c6:2 b5:2 a5:2 g5:4 r:4', to: 'echo' },
        { i: 'brass', g: 0.82, in: 'B', m: 'a4:4 c5:4 e5:6 d5:2 | c5:4 b4:4 a4:8 | f4:4 a4:4 c5:6 b4:2 | a4:4 g4:4 f4:8 | d5:4 f5:4 a5:6 g5:2 | f5:4 e5:4 d5:8 | e5:6 g#5:2 b5:8 | b5:4 g#5:4 e5:4 r:4' },
        { i: 'brass', g: 0.82, in: 'C', m: 'c5:6 e5:2 g5:8 | bb5:6 g5:2 eb5:8 | a5:6 f5:2 c5:8 | ab5:4 c6:4 eb6:8 | e6:6 c6:2 g5:8 | eb6:6 bb5:2 g5:8 | f5:4 a5:4 c6:8 | b5:4 d6:4 g5:8', n: -12 }, { i: 'marimba', g: 0.47, in: 'C', a: '0 2 1 2 3 2 1 2 0 2 1 2 3 4 3 2', n: 12, to: 'echo' },
        { i: 'strings', g: 0.48, in: 'BC', c: 'X...............', d: 15, to: 'pump' },
        { i: 'pizz', g: 0.55, c: '..x...x...x...x.', d: 2, to: 'L' }, { i: 'bass', g: 0.88, b: '0 . . . 7 . . . 0 . . . 7 . < .', d: 2.6, to: 'pump' }, { i: 'tuba', g: 0.52, in: 'A', b: '0 . . . 7 . . . 0 . . . 7 . . .', n: 12 },
        { i: 'kick', g: 1.07, p: 'X...x...X...x...' }, { i: 'snare', g: 0.49, p: '..x...x...x...xo' }, { i: 'clap', g: 0.86, p: '....x.......x...' }, { i: 'hat', g: 0.76, p: 'o.xoo.xoo.xoo.xo', to: 'R' },
        { i: 'typing', g: 0.93, in: 'BC', p: 'xxoxxxoxxxoxxxxx', to: 'L' }, { i: 'tom', g: 0.79, bar: 'last', p: '........x.x.xxxx' }, { i: 'bell', g: 0.79, bar: 'last', p: '............X...', to: 'R' },
      ],
    },
    {
      bpm: 118, gain: 0.179, form: 'ABAC', low: 55,
      chords: { A: 'Cm Ab Fm G7 Cm Ab Db G7', B: 'Cm Cm Db Db Cm Cm G7 G7', C: 'Fm Cm Ab Eb Fm Cm Db G7' },
      layers: [
        { i: 'brass', g: 0.79, in: 'A', m: 'g4:3 c5:3 eb5:6 d5:2 c5:2 | eb5:6 c5:2 ab4:3 c5:3 eb5:2 | f5:3 ab5:3 c6:6 bb5:2 ab5:2 | b5:6 g5:4 f5:3 d5:3 | eb5:3 g5:3 c6:6 b5:2 c6:2 | ab5:6 eb5:2 c5:4 eb5:4 | f5:4 ab5:4 db6:4 c6:4 | b5:8 g5:4 b4:4', n: -12, to: 'echo' },
        { i: 'trumpet', g: 0.54, in: 'A', m: 'g4:3 c5:3 eb5:6 d5:2 c5:2 | eb5:6 c5:2 ab4:3 c5:3 eb5:2 | f5:3 ab5:3 c6:6 bb5:2 ab5:2 | b5:6 g5:4 f5:3 d5:3 | eb5:3 g5:3 c6:6 b5:2 c6:2 | ab5:6 eb5:2 c5:4 eb5:4 | f5:4 ab5:4 db6:4 c6:4 | b5:8 g5:4 b4:4', to: 'R' },
        // музыкальная шкатулка ожидания, застрявшая на полутоне
        { i: 'glock', g: 1.5, in: 'B', to: 'echo', m: 'g5:2 eb5:2 g5:2 eb5:2 c6:4 g5:4 | eb5:2 g5:2 c6:2 eb6:2 g6:4 eb6:4 | ab5:2 f5:2 ab5:2 f5:2 db6:4 ab5:4 | f5:2 ab5:2 db6:2 f6:2 ab6:4 f6:4 | g5:2 eb5:2 g5:2 eb5:2 c6:4 g5:4 | eb5:2 g5:2 c6:2 eb6:2 g6:4 eb6:4 | g6:4 f6:4 d6:4 b5:4 | g5:4 f5:4 d5:4 b4:4' },
        { i: 'choir', g: 0.42, in: 'BC', c: 'X...............', d: 15.5, to: 'echo' }, { i: 'choir', g: 1.04, in: 'C', m: 'ab4:16 | g4:16 | c5:16 | bb4:16 | ab4:16 | c5:16 | db5:16 | b4:16' },
        { i: 'organ', g: 0.36, c: 'X.......x.......', d: 7, to: 'pump' }, { i: 'spicc', g: 0.62, in: 'AC', a: '0 0 0 0 1 1 1 1 2 2 2 2 1 1 1 1', d: 0.8, to: 'L' },
        { i: 'bass', g: 0.93, b: '0 . . 0 . . 0 . 0 . . 0 . . 7 .', d: 2, to: 'pump' }, { i: 'tuba', g: 0.5, b: '0 . . . . . . . 7 . . . < . . .', n: 12, d: 4 },
        { i: 'stampHit', g: 0.93, p: 'X...............' }, { i: 'timp', g: 0.74, b: '. . . . . . . . 0 . . . 7 . 7 .', d: 8 },
        { i: 'kick', g: 1, p: 'X..x..x.X..x..x.' }, { i: 'snap', g: 0.73, p: '....X.......X...' }, { i: 'snare', g: 0.32, p: 'x.xxxoxox.xxxoxx' }, { i: 'hat', g: 0.73, in: 'BC', p: 'x.x.x.x.x.x.x.x.', to: 'R' }, { i: 'tom', g: 0.7, bar: 'last', p: '........X.xxX.xx' },
      ],
    },
  ],
};

/**
 * «Кабель-менеджмент»: одинокий синтезатор над пропастью; сетка с самого начала быстрая, поэтому драка — драм-н-бейс —
 * включается без смены темпа. Червь приносит дисторшн и пищалки из девяностых.
 */
export const cables: Score = {
  echo: 0.523,
  moods: [
    {
      bpm: 172, gain: 0.236, form: 'AABA', span: 32, low: 55,
      chords: { A: 'Am9 Fmaj7 Dm9 E7', B: 'Am9 Bb F E7' },
      layers: [
        { i: 'lead', g: 0.72, in: 'A', odds: 0.8, to: 'echo', m: 'e5:12 d5:4 | c5:8 a4:8 | c5:12 b4:4 | a4:12 r:4 | f5:12 e5:4 | d5:8 a4:8 | g#4:12 b4:4 | e5:14 r:2' },
        { i: 'pad', g: 0.69, c: 'X...............................', d: 31 }, { i: 'strings', g: 0.47, in: 'B', c: 'X...............................', d: 31, n: 12 },
        { i: 'pluck', g: 0.62, a: '0 . . 1 . . 2 . 3 . . 2 . . 4 . . . 3 . . 2 . . 1 . . . 4 . . .', n: 12, to: 'echo' }, { i: 'pluck', g: 1.3, in: 'B', a: '. . 6 . . . . . . . 5 . . . . .', n: 12, to: 'echo' },
        { i: 'sub', g: 0.42, b: '0 . . . . . . . . . . . 0 . . . . . . . . . . . . . . . 7 . . .', n: 0, d: 11 },
        { i: 'softKick', g: 0.84, p: 'X.........x.....................' }, { i: 'rim', g: 0.46, p: '................X...............', to: 'echo' },
        { i: 'relay', g: 0.71, p: '..x...o.x..xx.....o...x.xx.x..o.', to: 'R' }, { i: 'relay', g: 0.5, in: 'B', p: 'xxxxxx....xxx.x.', n: 5, to: 'L' }, { i: 'shaker', g: 1.16, p: 'o...x...o...x...', to: 'L' },
      ],
    },
    {
      bpm: 172, gain: 0.183, form: 'ABAC', low: 55,
      chords: { A: 'Am Am F G Am Am Bb E7', B: 'Am Am Dm Dm F F E7 E7', C: 'Am F Dm E7 Am F Bb E7' },
      layers: [
        { i: 'lead', g: 0.85, in: 'A', to: 'echo', m: 'a4:6 c5:2 e5:6 d5:2 | c5:4 d5:4 e5:8 | f5:6 e5:2 c5:8 | d5:6 b4:2 g4:8 | a4:6 c5:2 e5:6 a5:2 | g5:4 e5:4 a5:8 | bb5:6 a5:2 f5:4 d5:4 | e5:6 g#5:2 b5:8' },
        { i: 'stab', g: 0.61, in: 'BC', c: '...x..x....x..x.', d: 1.4, to: 'pump' }, { i: 'pad', g: 0.83, c: 'X...............', d: 15, to: 'pump' },
        { i: 'arp', g: 0.45, in: 'AC', a: '0 1 2 3 4 3 2 1 0 2 4 5 4 2 1 0', n: 12, to: 'sweep' }, { i: 'pluck', g: 0.58, in: 'B', a: '0 . 3 . 2 . 5 . 4 . 3 . 2 . 1 .', n: 12, to: 'echo' },
        { i: 'reese', g: 0.56, b: '0 . . . . . 0 . . . 0 . . . 7 .', d: 5, to: 'pump' }, { i: 'acid', g: 0.46, in: 'C', b: '0 12 . 0 3 . 0 . 12 . 0 10 . 0 7 .', n: 12, to: 'pump' },
        { i: 'kick', g: 0.97, p: 'X.........X.....' }, { i: 'snap', g: 0.84, p: '....X..o.o..X..o' }, { i: 'hat', g: 0.55, p: 'x.xox.xox.xox.xx', to: 'R' }, { i: 'ohat', g: 0.91, p: '..x.......x.....', to: 'R', d: 2 },
        { i: 'relay', g: 0.81, p: '.x..x..xx..x.x.x', to: 'L' }, { i: 'metal', g: 0.42, bar: 'first', p: 'X...............', to: 'echo' }, { i: 'snare', g: 0.33, bar: 'last', p: '........x.x.xxxx' },
      ],
    },
    {
      bpm: 176, gain: 0.198, form: 'ABCA', low: 55,
      chords: { A: 'Am Am Bb Bb Am Am F E7', B: 'Am G F E7 Am G Bb E7', C: 'Am Am Bb Bb Dm Dm E7 E7' },
      layers: [
        { i: 'brass', g: 0.84, in: 'A', m: 'a4:4 r:2 a4:2 e5:8 | d5:4 c5:4 b4:4 c5:4 | bb4:4 r:2 bb4:2 f5:8 | e5:4 d5:4 bb4:8 | a4:4 r:2 a4:2 e5:8 | g5:4 f5:4 e5:4 c5:4 | a5:8 f5:4 c5:4 | b4:4 d5:4 e5:4 g#5:4' },
        // код девяносто восьмого года просыпается и поёт на динамике системного блока
        { i: 'arp', g: 1.8, in: 'B', to: 'echo', m: 'a5:2 r:2 a5:2 c6:2 e6:4 d6:2 c6:2 | b5:2 r:2 b5:2 d6:2 g6:4 f6:2 d6:2 | c6:2 r:2 c6:2 e6:2 a6:4 g6:2 e6:2 | b5:2 d6:2 e6:2 g#6:2 e6:4 r:4 | a5:2 r:2 a5:2 c6:2 e6:4 d6:2 c6:2 | b5:2 r:2 b5:2 d6:2 g6:4 f6:2 d6:2 | f6:2 r:2 d6:2 f6:2 bb6:4 a6:2 f6:2 | g#6:2 e6:2 b5:2 e6:2 g#5:4 r:4' },
        { i: 'arp', g: 0.66, in: 'BC', a: '0 1 2 3 1 2 3 4 2 3 4 5 3 4 5 6', n: 0, to: 'L' }, { i: 'choir', g: 0.43, in: 'AC', c: 'X...............', d: 15.5, to: 'echo' },
        { i: 'reese', g: 0.66, in: 'AC', b: '0 . 0 . . 0 . 0 . . 0 . 1 . 0 .', d: 1.8, to: 'pump', melt: [0.12, 0.7] }, { i: 'bass', g: 0.68, in: 'B', b: '0 . 0 . 12 . 0 . 0 . 0 . 12 . 7 .', d: 1.5, to: 'pump' }, { i: 'acid', g: 0.41, in: 'C', b: '0 0 12 0 . 13 0 12 . 0 0 12 1 . 0 3', n: 12, to: 'pump' },
        { i: 'hard', g: 0.86, in: 'AC', p: 'X.........X..x..' }, { i: 'kick', g: 0.82, in: 'B', p: 'X...X...X...X...' }, { i: 'snap', g: 0.82, p: '....X..o.o..X.oo' }, { i: 'hat', g: 0.53, p: 'xoxoxoxoxoxoxoxo', to: 'R' }, { i: 'ohat', g: 0.76, p: '..x...x...x...x.', to: 'R', d: 1.5 },
        { i: 'metal', g: 0.64, in: 'AC', p: 'x.............x.', to: 'L' }, { i: 'relay', g: 0.67, p: 'xx.x.xx.x.xx.x.x', to: 'L' }, { i: 'boom', g: 0.71, bar: 'first', p: 'X...............' }, { i: 'tom', g: 0.76, bar: 'last', p: '....x.x.xx.xxxxx' },
      ],
    },
  ],
};

/**
 * «Лес галлюцинаций»: семь восьмых, лидийский лад и плывущие ноты. Драка — псай-транс с ситаром,
 * Шестипалый марширует на шесть четвертей: по доле на палец.
 */
export const slop: Score = {
  echo: 0.402,
  moods: [
    {
      bpm: 112, gain: 0.191, bar: 14, form: 'ABAC', low: 57,
      chords: { A: 'D D E D D D E D', B: 'Bm Bm E E D D E D', C: 'D E D E D E D D' },
      layers: [
        { i: 'ocarina', g: 0.61, in: 'AC', to: 'echo', melt: [0.12, 0.86], m: 'a5:4 g#5:2 f#5:4 e5:4 | f#5:6 r:2 d5:6 | e5:4 g#5:2 b5:4 a5:4 | g#5:8 r:6 | a5:4 b5:2 c#6:4 a5:4 | f#5:6 e5:2 d5:6 | b4:2 e5:2 g#5:2 b5:4 g#5:4 | a5:8 r:6' },
        { i: 'sitar', g: 1.34, in: 'B', to: 'echo', melt: [0.2, 1.12], m: 'b4:4 d5:4 f#5:6 | f#5:2 e5:2 d5:4 b4:6 | e5:4 g#5:4 b5:6 | b5:2 a5:2 g#5:4 e5:6 | f#5:4 a5:4 d6:6 | c#6:2 b5:2 a5:4 f#5:6 | g#5:4 b5:4 e6:6 | d6:4 a5:4 r:6' },
        { i: 'marimba', g: 0.66, a: '0 . 2 . 3 . 1 . 2 . 4 . 3 .', to: 'L', melt: [0.08, 0.8] }, { i: 'glock', g: 0.46, odds: 0.6, a: '. . . . 5 . . . . . . 3 . .', n: 12, to: 'echo', melt: [0.35, 0.72] },
        { i: 'revbell', g: 1.13, p: '......x.......', n: 2, to: 'R', odds: 0.7 }, { i: 'didge', g: 0.51, p: 'X.............', n: 5 }, { i: 'strings', g: 0.5, in: 'BC', c: 'X.............', d: 13 },
        { i: 'tabla', g: 0.74, p: 'X..ox..ox.x.xo', to: 'R' }, { i: 'bayan', g: 0.82, p: 'X.....x...x...', to: 'L' }, { i: 'shaker', g: 1.05, p: 'x.o.x.o.x.o.o.', to: 'R' }, { i: 'upright', g: 0.8, b: '0 . . . . . 7 . . . 12 . 7 .', d: 4 },
      ],
    },
    {
      bpm: 142, gain: 0.173, form: 'ABCB', low: 57,
      chords: { A: 'D D Eb D D D Eb D', B: 'D D Gm Gm Eb Eb D D', C: 'D Eb D Eb D Eb F Eb' },
      layers: [
        { i: 'sitar', g: 1.24, in: 'A', to: 'echo', melt: [0.1, 1.1], m: 'd5:2 eb5:1 d5:1 f#5:4 g5:2 f#5:2 eb5:2 d5:2 | a4:2 d5:2 f#5:2 a5:2 g5:4 f#5:4 | g5:2 f#5:2 eb5:4 bb5:2 a5:2 g5:4 | f#5:2 eb5:2 d5:8 r:4 | a5:2 bb5:1 a5:1 f#5:4 d6:4 c6:4 | bb5:2 a5:2 g5:2 f#5:2 a5:8 | g5:1 a5:1 bb5:2 a5:2 g5:2 f#5:2 eb5:2 d5:2 eb5:2 | d5:12 r:4' },
        { i: 'ocarina', g: 0.78, in: 'B', to: 'echo', melt: [0.2, 0.8], m: 'r:8 a5:4 d6:4 | c6:4 a5:4 f#5:8 | r:8 bb5:4 d6:4 | g6:4 f6:4 d6:8 | r:8 bb5:4 eb6:4 | d6:4 bb5:4 g5:8 | r:8 a5:4 d6:4 | f#6:8 r:8' },
        { i: 'sitar', g: 0.67, in: 'B', a: '0 . 1 0 . 2 . 1 3 . 2 1 . 0 . 1', to: 'L', melt: [0.08, 1.12] },
        { i: 'acid', g: 0.55, in: 'BC', b: '0 . 12 0 . 13 0 . 12 . 0 6 . 0 7 .', n: 12, to: 'pump', melt: [0.1, 1.25] },
        { i: 'bass', g: 0.68, b: '. 0 0 0 . 0 0 0 . 0 0 0 . 0 0 0', d: 0.9, to: 'pump' }, { i: 'didge', g: 0.46, p: 'X...............', n: 5, to: 'pump' }, { i: 'pad', g: 0.82, in: 'C', c: 'X...............', d: 15, to: 'pump', melt: [0.5, 0.94] },
        { i: 'marimba', g: 0.82, in: 'AC', a: '0 3 2 . 4 3 . 2 0 . 3 2 . 4 3 .', to: 'L', n: 12 },
        { i: 'kick', g: 0.91, p: 'X...X...X...X...' }, { i: 'ohat', g: 0.83, p: '..x...x...x...x.', to: 'R', d: 1.4 }, { i: 'tabla', g: 0.63, p: 'x.oxx.x.o.xx.xoo', to: 'R' }, { i: 'bayan', g: 0.94, p: '......x.......x.', to: 'L' }, { i: 'clap', g: 0.86, p: '....x.......x...' },
        { i: 'revbell', g: 0.55, bar: 'last', p: '........X.......', to: 'echo' }, { i: 'tom', g: 0.89, bar: 'last', p: 'x..x..x..x..x.xx' },
      ],
    },
    {
      bpm: 150, gain: 0.179, bar: 24, bars: 4, form: 'ABAC', low: 55,
      chords: { A: 'Dm Dm Bb A', B: 'Dm Gm Bb A', C: 'Dm Eb Dm A' },
      layers: [
        // шесть нот — шесть пальцев
        { i: 'brass', g: 0.82, in: 'A', m: 'd4:4 f4:4 a4:4 d5:4 c5:4 a4:4 | d4:4 f4:4 a4:4 d5:4 e5:4 f5:4 | bb3:4 d4:4 f4:4 bb4:4 a4:4 f4:4 | a3:4 c#4:4 e4:4 a4:4 g4:4 e4:4' }, { i: 'piano', g: 0.5, in: 'A', m: 'd4:4 f4:4 a4:4 d5:4 c5:4 a4:4 | d4:4 f4:4 a4:4 d5:4 e5:4 f5:4 | bb3:4 d4:4 f4:4 bb4:4 a4:4 f4:4 | a3:4 c#4:4 e4:4 a4:4 g4:4 e4:4', n: -12 },
        { i: 'brass', g: 0.39, in: 'C', a: '0 . . . 1 . . . 2 . . . 3 . . . 4 . . . 3 . . .', d: 3.6, n: -12 }, { i: 'piano', g: 0.44, in: 'BC', a: '0 . . . 1 . . . 2 . . . 3 . . . 4 . . . 3 . . .', d: 3.8, n: -12 },
        { i: 'ocarina', g: 0.78, in: 'B', to: 'echo', melt: [0.15, 0.84], m: 'a5:12 g5:4 f5:8 | g5:8 a5:4 bb5:12 | bb5:12 a5:4 g5:8 | a5:8 g5:4 e5:4 c#5:8' }, { i: 'sitar', g: 0.8, in: 'A', to: 'echo', melt: [0.15, 1.15], m: 'r:12 d5:2 f5:2 a5:4 g#5:4 | r:12 a5:2 g#5:2 f5:4 d5:4 | r:12 f5:2 bb5:2 d6:4 c6:4 | r:12 c#6:2 bb5:2 a5:4 e5:4' },
        { i: 'choir', g: 0.43, in: 'BC', c: 'X.......................', d: 23, to: 'echo' }, { i: 'didge', g: 0.54, p: 'X.......................', n: 5 },
        { i: 'reese', g: 0.59, b: '0 . . . 0 . . . 0 . . . 0 . . 0 . . 0 . < . . .', d: 2.6, to: 'pump', melt: [0.1, 0.75] },
        { i: 'hard', g: 1.01, p: 'X...x...x...X...x...x...' }, { i: 'clap', g: 0.79, p: '....x.......x.......x...' }, { i: 'snap', g: 0.71, p: '............X...........' }, { i: 'boom', g: 0.63, p: 'X.......................' },
        { i: 'tabla', g: 0.58, p: 'x.xox.oxx.x.o.xxx.oxx.xx', to: 'R' }, { i: 'bayan', g: 0.86, p: '..x...x...x...x...x...x.', to: 'L' }, { i: 'hat', g: 0.48, p: 'x.x.x.x.x.x.', to: 'R' }, { i: 'tom', g: 0.83, bar: 'last', p: '....X...X...X...X...X...' }, { i: 'revbell', g: 0.9, in: 'BC', p: '............x...........', n: 2, to: 'L' },
      ],
    },
  ],
};

/**
 * «Релиз-трейн»: вестерн на синтезаторах — щётки стучат колёсами, свист, вибрирующая гитара.
 * У Дедлайна поверх тикают часы, и темп с каждой частью растёт: времени всё меньше.
 */
export const train: Score = {
  echo: 0.375,
  moods: [
    {
      bpm: 120, gain: 0.215, form: 'AABA', low: 55,
      chords: { A: 'Em Em C D G D Am B7', B: 'C C G G Am Am B7 B7' },
      layers: [
        { i: 'whistle', g: 0.59, in: 'A', to: 'echo', m: 'b4:4 e5:6 f#5:2 g5:4 | f#5:6 d5:2 b4:8 | c5:4 e5:6 f#5:2 g5:4 | a5:10 r:2 g5:2 f#5:2 | b5:6 a5:2 g5:4 d5:4 | f#5:6 e5:2 d5:8 | c5:4 e5:4 a5:4 g5:4 | f#5:6 d#5:2 b4:8', n: 12 },
        { i: 'twang', g: 1.04, in: 'B', to: 'echo', m: 'e4:4 g4:4 c5:6 b4:2 | g4:4 e4:4 c4:8 | d4:4 g4:4 b4:6 a4:2 | g4:4 d4:4 b3:8 | c4:4 e4:4 a4:6 g4:2 | e4:4 c4:4 a3:8 | b3:4 d#4:4 f#4:6 a4:2 | b4:12 r:4' },
        { i: 'twang', g: 0.54, in: 'A', a: '0 . . 1 . . 2 . . . 1 . 2 . . .', to: 'L', d: 4, n: -12 }, { i: 'strings', g: 0.7, c: 'X...............', d: 15.5, to: 'R' },
        { i: 'upright', g: 0.71, b: '0 . . . 7 . . . 0 . . . 7 . < .', d: 3 }, { i: 'snare', g: 0.4, p: 'o.xoo.xoo.xoo.xx' }, { i: 'brush', g: 0.53, p: 'x.xxx.xxx.xxx.xx', to: 'R' }, { i: 'softKick', g: 0.78, p: 'X...x...X...x...' },
        { i: 'block', g: 0.93, p: '....x.......x...', to: 'L', odds: 0.6 }, { i: 'relay', g: 0.72, p: 'x.x.......x.x...', to: 'L' },
      ],
    },
    {
      bpm: 152, gain: 0.167, form: 'ABAC', low: 55,
      chords: { A: 'Em C G D Em C Am B7', B: 'Em Em F F Em Em Am B7', C: 'Am Em C G Am Em F#dim B7' },
      layers: [
        { i: 'lead', g: 0.83, in: 'A', to: 'echo', m: 'e5:2 g5:2 b5:6 a5:2 g5:4 | e5:6 g5:2 c6:6 b5:2 | b5:6 a5:2 g5:4 d5:4 | f#5:4 a5:4 d6:8 | e6:6 d6:2 b5:8 | c6:4 b5:4 g5:4 e5:4 | a5:4 c6:4 e6:4 c6:4 | d#6:8 b5:4 f#5:4' }, { i: 'brass', g: 0.63, in: 'A', m: 'e5:2 g5:2 b5:6 a5:2 g5:4 | e5:6 g5:2 c6:6 b5:2 | b5:6 a5:2 g5:4 d5:4 | f#5:4 a5:4 d6:8 | e6:6 d6:2 b5:8 | c6:4 b5:4 g5:4 e5:4 | a5:4 c6:4 e6:4 c6:4 | d#6:8 b5:4 f#5:4', n: -12, to: 'R' },
        { i: 'twang', g: 1.12, in: 'B', to: 'echo', m: 'e4:2 e4:2 g4:2 b4:4 a4:2 g4:4 | e4:2 e4:2 g4:2 b4:2 e5:8 | f4:2 f4:2 a4:2 c5:4 b4:2 a4:4 | f4:2 f4:2 a4:2 c5:2 f5:8 | e4:2 e4:2 g4:2 b4:4 a4:2 g4:4 | e4:2 g4:2 b4:2 e5:2 g5:8 | a4:4 c5:4 e5:4 a5:4 | b4:4 d#5:4 f#5:4 b5:4' }, { i: 'whistle', g: 0.85, in: 'C', to: 'echo', m: 'c6:6 b5:2 a5:8 | b5:6 a5:2 g5:8 | g5:6 a5:2 c6:8 | b5:6 a5:2 d6:8 | c6:6 d6:2 e6:8 | d6:4 b5:4 g5:8 | a5:4 c6:4 f#6:8 | d#6:12 r:4' },
        { i: 'twang', g: 0.51, a: '0 . 0 0 1 . 1 1 2 . 2 2 1 . 1 1', to: 'L', d: 0.9, n: -12 }, { i: 'strings', g: 0.5, in: 'BC', c: 'X...............', d: 15, to: 'pump' }, { i: 'stab', g: 0.65, in: 'AC', c: '..x...x...x...x.', d: 1.2, to: 'pump' },
        { i: 'bass', g: 0.64, b: '0 . 0 0 0 . 0 0 0 . 0 0 0 . 0 <', d: 1, to: 'pump' }, { i: 'kick', g: 0.89, p: 'X...X...X...X...' }, { i: 'snap', g: 0.81, p: '....X.......X..o' }, { i: 'snare', g: 0.28, p: 'x.xxx.xxx.xxx.xx' }, { i: 'hat', g: 0.89, p: '..x...x...x...x.', to: 'R' },
        { i: 'metal', g: 0.75, p: 'x.......x.......', to: 'L' }, { i: 'tom', g: 0.63, bar: 'last', p: 'x.x.x.xxx.xxxxxx' },
      ],
    },
    {
      bpm: 156, gain: 0.185, rush: [3, 180], form: 'ABAC', low: 55,
      chords: { A: 'Em Em F F Em Em Am B7', B: 'Em F Em F G F# F B7', C: 'Am Am Em Em F F B7 B7' },
      layers: [
        { i: 'brass', g: 0.77, in: 'A', m: 'e5:6 f#5:2 g5:6 b4:2 | e5:4 g5:4 b5:8 | c6:6 a5:2 f5:8 | a5:4 c6:4 f6:8 | e6:6 b5:2 g5:8 | b5:4 g5:4 e5:8 | a5:4 c6:4 e6:4 a5:4 | b5:4 d#6:4 f#6:8', n: -12, to: 'echo' }, { i: 'lead', g: 0.48, in: 'A', m: 'e5:6 f#5:2 g5:6 b4:2 | e5:4 g5:4 b5:8 | c6:6 a5:2 f5:8 | a5:4 c6:4 f6:8 | e6:6 b5:2 g5:8 | b5:4 g5:4 e5:8 | a5:4 c6:4 e6:4 a5:4 | b5:4 d#6:4 f#6:8' },
        // гудок локомотива: аккорд на полтона, от которого хочется отойти с рельсов
        { i: 'brass', g: 0.27, in: 'B', c: 'X...........x.x.', d: 10, n: 0, to: 'echo' }, { i: 'choir', g: 0.42, in: 'C', c: 'X...............', d: 15.5, to: 'echo' }, { i: 'whistle', g: 0.91, in: 'C', to: 'echo', m: 'c6:12 b5:4 | a5:16 | b5:12 a5:4 | g5:16 | a5:12 c6:4 | f6:16 | d#6:8 f#6:8 | b5:12 r:4' },
        // тик-так, тик-так, где пул-реквест
        { i: 'block', g: 1.37, p: 'X.......X.......', n: 4, to: 'L' }, { i: 'block', g: 1.2, p: '....X.......X...', n: -3, to: 'R' }, { i: 'typing', g: 0.86, in: 'BC', p: 'xxxxxxoxxxxxxxox', to: 'R' },
        { i: 'spicc', g: 0.71, a: '0 0 2 0 1 0 2 0 0 0 2 0 1 0 3 0', d: 0.9, to: 'L', n: 12 }, { i: 'twang', g: 0.4, in: 'AC', a: '0 . 0 0 0 . 0 0 0 . 0 0 0 . 0 0', d: 0.9, n: -12 },
        { i: 'bass', g: 0.64, b: '0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 <', d: 0.8, to: 'pump' }, { i: 'hard', g: 0.85, p: 'X...X...X...X...' }, { i: 'snap', g: 0.78, p: '....X.......X.oo' }, { i: 'snare', g: 0.28, p: 'x.xxx.xxx.xxx.xx' }, { i: 'ohat', g: 0.79, p: '..x...x...x...x.', to: 'R', d: 1.2 },
        { i: 'timp', g: 0.64, bar: 'first', b: '0 . . . . . . . 0 . . . 0 . 0 .', d: 6 }, { i: 'tom', g: 0.58, bar: 'last', p: 'x.xxx.xxxxxxxxxx' },
      ],
    },
  ],
};
