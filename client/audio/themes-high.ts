/** Темы последних трёх уровней: казино, облака, ядро директора. Как читать запись — в score.ts. */
import type { Score } from './score';

const RIFF_VC = 'a4:2 c5:2 e5:2 a5:3 g#5:1 a5:6 | e5:2 g5:2 a5:2 c6:3 a5:1 e5:6 | f5:2 a5:2 d6:2 c6:3 a5:1 f5:6 | e5:2 g#5:2 b5:2 d6:3 b5:1 g#5:6 | c6:4 a5:4 e5:4 a5:4 | eb6:4 c6:4 a5:4 f5:4 | d6:2 c6:2 b5:2 a5:2 g#5:4 b5:4 | a5:6 r:10';
/**
 * «Раунд инвестиций»: джаз-бар у рулетки (шаг здесь — свингующая восьмая), в драке — электросвинг,
 * с Быком-Пузырём — пасодобль: кастаньеты, фригийский лад и трубы над ареной.
 */
export const vc: Score = {
  echo: 0.35,
  moods: [
    {
      bpm: 64, swing: 0.32, gain: 0.250, form: 'AABA', span: 8, low: 55,
      chords: { A: 'Am6 Am6 Dm7 E7 Am6 F7 Bm7b5 E7', B: 'Dm7 G7 Cmaj7 Fmaj7 Bm7b5 E7 Am6 E7' },
      layers: [
        { i: 'trumpet', g: 0.53, in: 'A', to: 'echo', m: 'r:2 e5:1 a5:3 g#5:1 a5:1 c6:3 a5:1 e5:4 | d5:1 f5:1 a5:3 f5:1 d5:2 e5:3 g#5:1 b5:4 | r:2 c6:1 b5:1 c6:3 a5:1 eb5:3 f5:1 a5:4 | b5:2 a5:1 f5:3 d5:2 e5:3 d5:1 g#4:4 | r:2 e5:1 a5:3 g#5:1 a5:1 c6:3 e6:1 a5:4 | d6:1 c6:1 a5:3 f5:1 d5:2 e5:3 g#5:1 d6:4 | c6:2 b5:1 a5:3 e5:2 eb5:3 c5:1 a4:4 | b4:2 d5:1 f5:3 e5:2 g#4:6 r:2' },
        { i: 'vibes', g: 1.23, in: 'B', to: 'echo', m: 'a5:1 c6:1 f6:3 d6:1 a5:2 b5:3 g5:1 f5:4 | g5:1 b5:1 e6:3 c6:1 g5:2 a5:3 e6:1 c6:4 | b5:1 d6:1 f6:3 d6:1 a5:2 g#5:3 b5:1 d6:4 | c6:2 b5:1 a5:3 e5:2 g#5:4 b5:4 | a5:1 c6:1 f6:3 d6:1 a5:2 b5:3 g5:1 f5:4 | g5:1 b5:1 e6:3 c6:1 g5:2 a5:3 e6:1 c6:4 | b5:1 d6:1 f6:3 d6:1 a5:2 g#5:3 b5:1 d6:4 | c6:4 a5:4 r:8' },
        { i: 'upright', g: 0.8, b: '0 . 3 . 7 . < .', d: 1.9 }, { i: 'ep', g: 0.44, c: '...x..x.....x..o', d: 1.4, to: 'L', strum: 0.012 }, { i: 'piano', g: 0.43, in: 'B', c: '..x..x....x.x...', d: 1, to: 'R' },
        { i: 'ride', g: 1, p: 'x.xox.xox.xox.xo', to: 'R' }, { i: 'hat', g: 0.71, p: '..x...x...x...x.', to: 'L' }, { i: 'brush', g: 0.95, p: '..x...x.', to: 'L' }, { i: 'softKick', g: 1.01, p: 'x...x...' },
        // автомат в углу изредка выигрывает
        { i: 'glock', g: 0.85, odds: 0.45, bar: 'last', m: 'a6:1 e6:1 c7:1 a6:1 e7:1 c7:1 a7:2 r:8', to: 'R' }, { i: 'rim', g: 0.65, p: '......x.......x.', to: 'R' },
      ],
    },
    {
      bpm: 126, swing: 0.26, gain: 0.163, form: 'ABAC', low: 55,
      chords: { A: 'Am Am Dm E7 Am F7 E7 Am', B: 'Dm Dm Am Am F7 F7 E7 E7', C: 'Am G F E7 Am G F E7' },
      layers: [
        { i: 'trumpet', g: 0.64, in: 'A', to: 'echo', m: RIFF_VC }, { i: 'brass', g: 0.61, in: 'A', m: RIFF_VC, n: -12, to: 'L' },
        { i: 'accordion', g: 0.96, in: 'B', to: 'echo', m: 'd5:3 f5:3 a5:2 d6:4 c6:4 | a5:3 f5:3 d5:2 f5:8 | c5:3 e5:3 a5:2 c6:4 b5:4 | a5:3 e5:3 c5:2 e5:8 | f5:3 a5:3 c6:2 eb6:4 c6:4 | a5:3 c6:3 a5:2 f5:8 | e5:3 g#5:3 b5:2 d6:4 b5:4 | g#5:4 e5:4 b4:4 e5:4' },
        { i: 'brass', g: 0.62, in: 'BC', c: 'X..x..x...x.x...', d: 1.3, to: 'R' }, { i: 'piano', g: 0.46, c: '..x...x...x...x.', d: 1.2, to: 'L' }, { i: 'vibes', g: 0.58, in: 'C', a: '0 . 1 2 . 3 . 4 . 3 2 . 1 . 2 .', n: 12, to: 'echo' },
        { i: 'upright', g: 0.66, b: '0 . . . 7 . . . 0 . 3 . 7 . < .', d: 2.6 }, { i: 'bass', g: 0.91, b: '0 . . 0 . . 0 . 0 . . 0 . . < .', d: 1.6, to: 'pump' },
        { i: 'kick', g: 0.96, p: 'X...X...X...X...' }, { i: 'clap', g: 0.62, p: '....X.......X...' }, { i: 'ohat', g: 0.85, p: '..x...x...x...x.', to: 'R', d: 1.6 }, { i: 'hat', g: 0.8, p: 'o.oxo.oxo.oxo.ox', to: 'R' }, { i: 'snare', g: 0.68, p: '.......o..o....x' },
        { i: 'bell', g: 0.91, bar: 'last', p: '........x.x.X...', to: 'R' }, { i: 'tom', g: 0.83, bar: 'last', p: '......x.x.x.xxxx' },
      ],
    },
    {
      bpm: 124, gain: 0.183, form: 'ABAC', low: 56,
      chords: { A: 'E E F E Am G F E', B: 'Am Am G G F F E E', C: 'E F E F G F E E' },
      layers: [
        { i: 'trumpet', g: 0.7, in: 'A', to: 'echo', m: 'e5:6 f5:1 e5:1 d5:2 e5:6 | g#5:4 b5:4 a5:2 g#5:2 f5:4 | a5:4 c6:4 b5:2 a5:2 g5:4 | g#5:12 r:4 | c6:6 b5:2 a5:4 e5:4 | b5:6 a5:2 g5:4 d5:4 | a5:6 g5:2 f5:4 c5:4 | e5:4 f5:2 g#5:2 b5:8' }, { i: 'brass', g: 0.62, in: 'A', m: 'e5:6 f5:1 e5:1 d5:2 e5:6 | g#5:4 b5:4 a5:2 g#5:2 f5:4 | a5:4 c6:4 b5:2 a5:2 g5:4 | g#5:12 r:4 | c6:6 b5:2 a5:4 e5:4 | b5:6 a5:2 g5:4 d5:4 | a5:6 g5:2 f5:4 c5:4 | e5:4 f5:2 g#5:2 b5:8', n: -12, to: 'L' },
        { i: 'brass', g: 0.84, in: 'B', m: 'a4:4 r:4 c5:2 b4:2 a4:4 | e5:8 c5:4 a4:4 | g4:4 r:4 b4:2 a4:2 g4:4 | d5:8 b4:4 g4:4 | f4:4 r:4 a4:2 g4:2 f4:4 | c5:8 a4:4 f4:4 | e4:4 g#4:4 b4:4 d5:4 | e5:12 r:4', to: 'echo' }, { i: 'choir', g: 0.44, in: 'BC', c: 'X...............', d: 15, to: 'echo' },
        { i: 'twang', g: 1.44, in: 'C', to: 'echo', m: 'e4:2 f4:2 g#4:2 a4:2 b4:4 g#4:4 | a4:2 g4:2 f4:2 e4:2 f4:8 | e4:2 f4:2 g#4:2 b4:2 e5:8 | f5:4 e5:4 c5:4 a4:4 | b4:4 d5:4 g5:4 f5:4 | e5:4 c5:4 a4:4 f4:4 | g#4:4 b4:4 e5:4 g#5:4 | b5:12 r:4' },
        { i: 'twang', g: 0.43, c: 'x..xx.x.x..xx.x.', d: 1.2, strum: 0.014, to: 'R', n: -12 }, { i: 'castanet', g: 0.91, p: 'x.xxx.x.x.xxxxx.', to: 'R' }, { i: 'clap', g: 1.15, p: '....x..x....x..x', to: 'L' },
        { i: 'bass', g: 0.91, b: '0 . . 0 . . 0 . 7 . . 7 . . < .', d: 1.8, to: 'pump' }, { i: 'tuba', g: 0.52, b: '0 . . . . . . . 7 . . . . . . .', n: 12, d: 4 }, { i: 'timp', g: 0.68, b: '0 . . . . . . . . . . . 7 . 0 .', d: 6 },
        { i: 'kick', g: 0.96, p: 'X...X...X...X...' }, { i: 'snap', g: 0.79, p: '............X...' }, { i: 'snare', g: 0.36, p: 'x..xx.x.x.xxx.x.' }, { i: 'hat', g: 0.91, p: '..x...x...x...x.', to: 'R' }, { i: 'tom', g: 0.71, bar: 'last', p: 'X.......X.x.xxxx' }, { i: 'bell', g: 0.7, bar: 'first', p: 'X...X...........', to: 'R' },
      ],
    },
  ],
};

const SHANTY = 'd5:4 a5:2 a5:4 g5:2 | f5:4 g5:2 a5:4 f5:2 | g5:4 e5:2 c5:4 e5:2 | g5:4 a5:2 g5:4 e5:2 | d5:4 a5:2 d6:4 c6:2 | a5:4 c6:2 a5:4 f5:2 | g5:4 f5:2 e5:4 c5:2 | d5:6 r:6';
/**
 * «Счёт за облако»: шесть восьмых, арфа и окарина на закате; драка — светлый транс с той же восходящей фразой.
 * Киту-дирижаблю полагается матросская песня: гармошка, хор и весь экипаж топает в палубу.
 */
export const cloud: Score = {
  echo: 0.4,
  moods: [
    {
      bpm: 80, gain: 0.241, bar: 12, form: 'AABA', low: 57,
      chords: { A: 'Dadd9 Bm7 Gmaj7 A Dadd9 F#m7 Gmaj7 A', B: 'Gmaj7 A F#m7 Bm7 Em7 A Dadd9 A' },
      layers: [
        { i: 'ocarina', g: 0.62, in: 'A', to: 'echo', m: 'a5:6 f#5:2 e5:2 f#5:2 | d5:8 r:4 | b5:6 a5:2 g5:2 a5:2 | e5:10 r:2 | a5:6 b5:2 a5:2 f#5:2 | c#6:8 a5:4 | b5:4 a5:4 g5:4 | a5:10 r:2' }, { i: 'strings', g: 1.33, in: 'B', to: 'echo', m: 'b5:8 d6:4 | c#6:12 | a5:8 c#6:4 | b5:12 | g5:8 b5:4 | a5:12 | f#5:12 | e5:12' },
        { i: 'harp', g: 0.67, a: '0 . 1 . 2 . 3 . 5 . 4 .', to: 'L' }, { i: 'harp', g: 1.03, in: 'B', a: '. . . 6 . . . . 7 . . .', to: 'R' }, { i: 'pad', g: 0.7, c: 'X...........', d: 11.5 }, { i: 'glock', g: 0.51, odds: 0.7, a: '. . . . . . 5 . . . . 4', n: 12, to: 'echo' },
        { i: 'sub', g: 0.48, b: '0 . . . . . . . . . . .', d: 10 }, { i: 'softKick', g: 1.2, p: 'x.......o...' }, { i: 'shaker', g: 1.19, p: 'x.o.o.x.o.o.', to: 'R' }, { i: 'whale', g: 0.47, odds: 0.6, bar: 'first', p: 'X...........', n: 5, to: 'echo' },
      ],
    },
    {
      bpm: 134, gain: 0.167, form: 'ABAC', low: 57,
      chords: { A: 'Bm G D A Bm G Em F#', B: 'G A Bm Bm G A D F#', C: 'Em G D A Em G F# F#' },
      layers: [
        { i: 'lead', g: 0.82, in: 'A', to: 'echo', m: 'f#5:3 b5:3 d6:6 c#6:2 b5:2 | d6:6 b5:2 g5:4 b5:4 | a5:3 d6:3 f#6:6 e6:2 d6:2 | c#6:6 e6:2 a5:8 | b5:3 d6:3 f#6:6 e6:2 d6:2 | d6:4 b5:4 g5:4 d5:4 | e5:4 g5:4 b5:4 e6:4 | c#6:8 a#5:4 f#5:4' }, { i: 'ocarina', g: 0.72, in: 'C', to: 'echo', m: 'g5:4 b5:4 e6:8 | d6:4 b5:4 g5:8 | f#5:4 a5:4 d6:8 | c#6:4 a5:4 e5:8 | g5:4 b5:4 e6:8 | d6:4 g6:4 b5:8 | a#5:4 c#6:4 f#6:8 | f#6:12 r:4' },
        { i: 'stab', g: 0.66, in: 'AB', c: 'x..x..x...x..x..', d: 1.8, to: 'pump' }, { i: 'pad', g: 0.81, c: 'X...............', d: 15, to: 'pump' }, { i: 'strings', g: 0.46, in: 'BC', c: 'X...............', d: 15, to: 'pump', n: 12 },
        { i: 'pluck', g: 0.44, a: '0 2 1 3 2 4 3 5 4 3 2 4 1 3 2 1', n: 12, to: 'sweep' }, { i: 'harp', g: 0.54, in: 'C', a: '0 1 2 3 4 5 6 7 6 5 4 3 2 1 0 1', to: 'L' },
        { i: 'bass', g: 1.15, b: '. . 0 . . . 0 . . . 0 . . . 0 .', d: 1.6, to: 'pump' }, { i: 'sub', g: 0.44, b: '0 . . . . . . . 0 . . . . . . .', d: 7, to: 'pump' },
        { i: 'kick', g: 0.97, p: 'X...X...X...X...' }, { i: 'clap', g: 0.61, p: '....X.......X...' }, { i: 'ohat', g: 0.86, p: '..x...x...x...x.', to: 'R', d: 1.6 }, { i: 'shaker', g: 0.65, p: 'xoxoxoxoxoxoxoxo', to: 'L' }, { i: 'glock', g: 0.51, in: 'BC', a: '. . . 5 . . . . . . 4 . . . . .', n: 12, to: 'echo' },
        { i: 'snare', g: 0.27, bar: 'last', p: 'o.o.x.x.xxxxXXXX' },
      ],
    },
    {
      bpm: 156, gain: 0.189, bar: 12, form: 'AABACB', low: 57,
      chords: { A: 'Dm Dm C C Dm F C Dm', B: 'Dm C Bb A Dm C A Dm', C: 'Gm Dm Gm A Bb F A7 A7' },
      layers: [
        { i: 'accordion', g: 0.95, in: 'A', to: 'echo', m: SHANTY }, { i: 'brass', g: 0.62, in: 'A', odds: 0.6, m: SHANTY, n: -12, to: 'R' },
        { i: 'choir', g: 1.04, in: 'B', to: 'echo', m: 'd6:6 c6:4 a5:2 | c6:6 g5:6 | bb5:4 a5:2 g5:4 f5:2 | a5:6 e5:6 | d6:4 e6:2 f6:4 d6:2 | e6:6 c6:6 | c#6:4 b5:2 a5:4 g5:2 | d5:6 r:6', n: -12 }, { i: 'brass', g: 0.43, in: 'B', m: 'd6:6 c6:4 a5:2 | c6:6 g5:6 | bb5:4 a5:2 g5:4 f5:2 | a5:6 e5:6 | d6:4 e6:2 f6:4 d6:2 | e6:6 c6:6 | c#6:4 b5:2 a5:4 g5:2 | d5:6 r:6', n: -12 },
        { i: 'whale', g: 0.49, in: 'C', p: 'X.......................', n: 5, to: 'echo' }, { i: 'strings', g: 0.5, in: 'BC', c: 'X...........', d: 11.5 }, { i: 'accordion', g: 0.67, in: 'BC', c: 'x...x.x...x.', d: 1.6, to: 'L' }, { i: 'whistle', g: 0.89, in: 'C', to: 'echo', m: 'bb5:6 a5:4 g5:2 | f5:6 d5:6 | bb5:6 d6:4 bb5:2 | a5:6 c#6:6 | d6:6 c6:4 bb5:2 | a5:6 f5:6 | e5:4 g5:2 bb5:4 c#6:2 | e6:6 r:6' },
        { i: 'bass', g: 0.85, b: '0 . . . 0 . 7 . . . < .', d: 2.6, to: 'pump' }, { i: 'tuba', g: 0.58, b: '0 . . . . . 7 . . . . .', n: 12, d: 3 }, { i: 'timp', g: 0.76, b: '0 . . . . . . . . . 0 .', d: 5 },
        { i: 'kick', g: 1.11, p: 'X.....x.....' }, { i: 'clap', g: 0.9, p: '......X.....', to: 'L' }, { i: 'tom', g: 0.93, p: 'x...o.x...x.', n: -5 }, { i: 'snare', g: 0.42, p: 'o.o.x.o.o.xx' }, { i: 'shaker', g: 0.8, p: 'x.o.x.x.o.x.', to: 'R' }, { i: 'boom', g: 0.67, bar: 'first', p: 'X...........' }, { i: 'snap', g: 0.56, bar: 'last', p: '......X.X.X.' },
      ],
    },
  ],
};

const TOCCATA = 'c6:1 b5:1 c6:6 g5:2 ab5:2 g5:4 | f5:2 eb5:2 d5:2 c5:2 b4:4 g4:4 | c5:2 d5:2 eb5:2 f5:2 g5:2 ab5:2 b5:2 c6:2 | ab5:4 c6:4 f6:4 eb6:4 | db6:4 ab5:4 f5:4 ab5:4 | b5:4 g5:4 f5:4 d5:4 | c6:4 eb6:4 ab6:4 g6:4 | g6:2 f6:2 eb6:2 d6:2 c6:2 b5:2 ab5:2 g5:2';
/**
 * «Ctrl+Z»: каждый чётный такт главной темы — нечётный, сыгранный задом наперёд: отмена. Спокойно — рояль и пульс,
 * в драке — цех с прессами, у ДИРЕКТОРА — орган, хор и печатная машинка.
 */
export const core: Score = {
  echo: 0.46,
  moods: [
    {
      bpm: 84, gain: 0.264, form: 'AABA', low: 55,
      chords: { A: 'Cm Cm Abmaj7 G Cm Cm Db G', B: 'Fm Fm Cm Cm Db Db G G' },
      layers: [
        { i: 'piano', g: 1.37, in: 'A', to: 'echo', d: 1.6, m: 'c5:4 eb5:4 g5:8 | g5:4 eb5:4 c5:8 | ab4:4 c5:4 eb5:8 | d5:4 b4:4 g4:8 | c5:4 g5:4 ab5:8 | ab5:4 g5:4 c5:8 | f5:4 ab5:4 db6:8 | b5:4 g5:4 d5:8' }, { i: 'choir', g: 0.8, in: 'B', to: 'echo', m: 'ab4:16 | c5:16 | g4:16 | eb4:16 | f4:16 | ab4:16 | b4:16 | d5:16' },
        { i: 'pad', g: 0.76, c: 'X...............', d: 15.5 }, { i: 'piano', g: 0.66, in: 'B', a: '0 . . . 2 . . . 1 . . . 2 . . .', n: 12, to: 'echo', d: 5 }, { i: 'sub', g: 0.48, b: '0 . . . . . . . . . . . . . . .', d: 13 },
        // пульс и телетайп в темноте
        { i: 'softKick', g: 0.82, p: 'X..x............' }, { i: 'block', g: 0.74, p: '....x.......x...', n: -7, to: 'echo' }, { i: 'typing', g: 1.8, p: '..o.x.....xo.x..', to: 'L', odds: 0.7 }, { i: 'relay', g: 0.83, p: 'x......x..x.....', to: 'R' }, { i: 'revbell', g: 0.59, bar: 'last', p: '......X.........', to: 'echo' }, { i: 'metal', g: 0.31, bar: 'first', p: '........X.......', n: -12, to: 'echo' },
      ],
    },
    {
      bpm: 136, gain: 0.169, form: 'ABAC', low: 55,
      chords: { A: 'Cm Cm Db G Cm G7 Ab G', B: 'Cm Cm Cm Cm Db Db G G', C: 'Fm Cm Db Ab Fm Cm G G' },
      layers: [
        { i: 'lead', g: 0.87, in: 'A', to: 'echo', m: 'c5:2 r:2 c5:2 eb5:2 d5:4 c5:4 | c5:4 d5:4 eb5:2 c5:2 r:2 c5:2 | f5:2 r:2 f5:2 ab5:2 gb5:4 f5:4 | g5:4 f5:4 d5:2 b4:2 r:2 g4:2 | g5:2 r:2 g5:2 c6:2 b5:4 g5:4 | g5:4 b5:4 d6:2 g5:2 r:2 g5:2 | ab5:4 c6:4 eb6:4 c6:4 | b5:4 d6:4 g5:8' }, { i: 'organ', g: 0.61, in: 'A', m: 'c5:2 r:2 c5:2 eb5:2 d5:4 c5:4 | c5:4 d5:4 eb5:2 c5:2 r:2 c5:2 | f5:2 r:2 f5:2 ab5:2 gb5:4 f5:4 | g5:4 f5:4 d5:2 b4:2 r:2 g4:2 | g5:2 r:2 g5:2 c6:2 b5:4 g5:4 | g5:4 b5:4 d6:2 g5:2 r:2 g5:2 | ab5:4 c6:4 eb6:4 c6:4 | b5:4 d6:4 g5:8', n: -12, to: 'R' },
        { i: 'stab', g: 0.54, in: 'BC', c: 'X..x..x.....x.x.', d: 1.2, to: 'pump' }, { i: 'strings', g: 0.51, in: 'C', c: 'X...............', d: 15, to: 'pump' }, { i: 'arp', g: 0.49, in: 'BC', a: '0 2 1 2 0 2 1 2 3 2 1 2 3 2 1 0', n: 12, to: 'sweep' },
        { i: 'acid', g: 0.51, b: '0 . 0 12 . 0 1 . 0 . 0 12 . 3 0 .', n: 12, to: 'pump' }, { i: 'bass', g: 1.05, b: '. . 0 . . . 0 . . . 0 . . . 0 0', d: 1.4, to: 'pump' },
        { i: 'hard', g: 0.9, p: 'X...X...X...X...' }, { i: 'metal', g: 0.83, p: '....x.......x..o', to: 'L' }, { i: 'snap', g: 0.73, p: '....X.......X...' }, { i: 'hat', g: 0.52, p: 'xoxxxoxxxoxxxoxx', to: 'R' }, { i: 'typing', g: 1.37, p: 'x.xxxx.xx.xxxx.x', to: 'L' }, { i: 'block', g: 0.81, bar: 'last', p: 'x...x...x...x...', to: 'R' }, { i: 'tom', g: 0.74, bar: 'last', p: '........xxx.xxxx' },
      ],
    },
    {
      bpm: 150, gain: 0.171, form: 'ABACB', low: 55,
      chords: { A: 'Cm G7 Cm Fm Db G7 Ab G', B: 'Cm Cm Ab Ab Db Db G G', C: 'Fm Fm Cm Cm Ab Db G7 G7' },
      layers: [
        { i: 'organ', g: 0.65, in: 'A', to: 'echo', m: TOCCATA }, { i: 'brass', g: 0.59, in: 'A', m: TOCCATA, n: -12, to: 'R' }, { i: 'organ', g: 0.54, in: 'BC', a: '0 1 2 3 2 1 2 3 4 3 2 3 2 1 2 1', n: 12, to: 'L', d: 0.9 },
        { i: 'choir', g: 0.93, in: 'B', to: 'echo', m: 'c5:12 d5:4 | eb5:16 | c5:12 bb4:4 | ab4:16 | f5:12 eb5:4 | db5:16 | d5:8 f5:8 | b4:12 r:4' }, { i: 'choir', g: 0.42, in: 'AC', c: 'X...............', d: 15.5, to: 'echo' }, { i: 'brass', g: 0.82, in: 'C', to: 'echo', m: 'c5:8 ab4:4 f4:4 | f5:8 eb5:4 c5:4 | eb5:8 c5:4 g4:4 | g5:8 f5:4 eb5:4 | ab5:8 eb5:4 c5:4 | ab5:8 f5:4 db5:4 | g5:8 f5:4 d5:4 | b4:4 d5:4 g5:8' },
        { i: 'strings', g: 0.44, c: 'X...............', d: 15.5, to: 'pump', n: 12 }, { i: 'reese', g: 0.65, b: '0 . 0 0 . 0 0 . 0 . 0 0 . 0 < .', d: 1.2, to: 'pump' }, { i: 'tuba', g: 0.52, b: '0 . . . . . . . 0 . . . . . . .', n: 12, d: 5 },
        { i: 'hard', g: 0.81, p: 'X...X...X...X.x.' }, { i: 'snap', g: 0.82, p: '....X..o....X.oo' }, { i: 'metal', g: 0.74, p: 'x.....x...x.....', to: 'R' }, { i: 'typing', g: 1.18, p: 'xxxxxx.xxxxxx.xx', to: 'L' }, { i: 'hat', g: 0.49, p: 'x.x.x.x.x.x.x.x.', to: 'R' },
        { i: 'timp', g: 0.62, b: '0 . . . . . . . . . 0 . 0 . 0 .', d: 6 }, { i: 'boom', g: 0.63, bar: 'first', p: 'X...............' }, { i: 'tom', g: 0.52, bar: 'last', p: 'X.x.X.xxX.xxXXXX' }, { i: 'bell', g: 0.5, bar: 'last', p: 'X...............', n: -12, to: 'echo' },
      ],
    },
  ],
};
