/** Портреты тех, кто разговаривает в прохождении. Головы отдельно от плеч: боссы ещё и позируют на открытках уровней. */
import { SPEAKERS, type SpeakerKey } from '../../shared/story/speakers';
import { PALETTE as P } from '../gfx/kit';
import { markup } from './dom';
import { around, INK, tube } from './draw';

interface Face { bg: string; /** Что позади головы. */ back?: string; head: string; /** Плечи: в открытках у босса своё тело. */ bust?: string }
const SKIN = '#ffb27d', GOLD = '#ffc21f', PLASTIC = '#d9cda0';
const FINGERS = 'M12.500 37 9 19M22 33 20 9M31.500 32V4.500M41 33l2-24M50 38l5-17M51 50c5 0 9-3 10.500-8';
const PALM = 'M9 36c9-6 35-6 45 0 2 11 0 22-8 28H19C9 58 7 46 9 36z';

/** Поле 64×64, обводка — как у героев (класс dz-face). */
const FACES: Record<SpeakerKey, Face> = {
  // Скрепка с тетрадного листа: глаза больше совести, брови помнят 2007-й.
  clip: {
    bg: '#fdf8ea',
    back: '<path fill="none" stroke="#a9ccff" stroke-width="1.300" d="M0 9h64M0 19h64M0 29h64M0 39h64M0 49h64M0 59h64"/><path stroke="#ff8fa0" stroke-width="1.300" d="M8 0v64"/>',
    head: `${tube('M27.500 47V24.500a6.500 6.500 0 0 1 13 0V48a11.500 11.500 0 0 1-23 0V18.500a15.500 15.500 0 0 1 31 0V45', '#c3d2ea', 4.600)}
      <path fill="none" stroke="#fff" stroke-width="1.500" d="M16.800 46V18.500A15.500 15.500 0 0 1 24 5.500"/>
      <circle fill="#fff" cx="22.500" cy="25" r="9"/><circle fill="#fff" cx="43.500" cy="25" r="9"/><circle class="k" cx="25" cy="26.500" r="4"/><circle class="k" cx="41" cy="26.500" r="4"/><circle fill="#fff" stroke="none" cx="26.300" cy="25" r="1.400"/><circle fill="#fff" stroke="none" cx="42.300" cy="25" r="1.400"/>
      <path fill="none" stroke-width="3.800" d="M12 13.500c3-4 9-5 13-2.500M54 10c-4-3.500-9-3-12.500 0"/><path fill="#7a1f3d" d="M24.500 39c5 2 13 2 18-.5 0 10-17 11-18 .5z"/>`,
  },
  // Окно, которое нельзя закрыть: крестик есть, толку нет.
  director: {
    bg: '#cfd5e6',
    bust: '<path fill="#2b2a3b" d="M4 65c1-10 9-13 18-14l10 7 10-7c9 1 17 4 18 14z"/><path fill="#fff" d="m24 50 8 7 8-7v15H24z"/><path fill="#ff3b47" d="m32 56.500 3.500 3-1.500 6h-4l-1.500-6z"/>',
    head: `<path fill="#14131f" d="M13 13h38v31c0 5-4 8.500-9 8.500H22c-5 0-9-3.500-9-8.500z"/><path fill="${P.red}" d="M9.500 5h45c1.500 0 2.500 1 2.500 2.500V17H7V7.500C7 6 8 5 9.500 5z"/>
      <path fill="none" stroke="#fff" stroke-width="2.200" d="m47.500 8.500 5 5M52.500 8.500l-5 5M38 13.500h5"/><path fill="none" stroke="#fff" stroke-width="2.200" d="M12 11h13"/>
      <path fill="${P.red}" stroke="none" d="m17.500 24 13.500 5.500-1.500 6-10.500-3.500zM46.500 24 33 29.500l1.500 6L45 32z"/><path fill="#fff" stroke="none" d="m23.500 28.500 4 1.600-.6 3-3.400-1.200zM40.500 28.500l-4 1.600.6 3 3.400-1.200z"/>
      <path fill="none" stroke="#fff" stroke-width="3.400" stroke-dasharray="3.200 1.600" stroke-linecap="butt" d="M20.500 44h23"/><path fill="none" stroke="#45425f" stroke-width="2" d="M16.500 21v15"/>`,
  },
  // Генеральная Эйчарица: улей на голове, очки на цепочке, улыбка по регламенту.
  hr: {
    bg: '#a9f0da',
    bust: `<path fill="${P.violet}" d="M5 65c1-10 10-13 19-13l8 7 8-7c9 0 18 3 19 13z"/><path fill="none" stroke="#fff" stroke-width="4.200" stroke-dasharray=".1 4.800" d="M20 53c5 8 19 8 24 0"/>`,
    head: `<path fill="#ff7fc0" d="M12.500 45C1 26 11 2 32 2s30.500 24 19.500 43c-2 1.500-4 0-4-2h-31c0 2-2 3.500-4 2z"/><path fill="none" stroke="#d92f83" d="M17 12c8 5 22 5 30 0M11.500 22c4 3 8 4 12 4M52.500 22c-4 3-8 4-12 4"/>${tube('M42 9 59-1', P.yellow, 3)}
      <path fill="#ffe3d3" d="M16 28c6 1 12-1 16-6 4 5 10 7 16 6v12c0 11-8 18-16 18s-16-7-16-18z"/><path fill="none" stroke="${P.yellow}" stroke-width="2" stroke-dasharray="2 2.600" d="M11 31c-3 9-3 15 1 21M53 31c3 9 3 15-1 21"/>
      <path fill="${P.yellow}" d="m8.500 25 22 7c0 9-4 11.500-9 11.500-7 0-11-7-13-18.500zM55.500 25l-22 7c0 9 4 11.500 9 11.500 7 0 11-7 13-18.500z"/><path fill="#fff" stroke="none" d="m14.500 31.500 12.500 4c-1 7-10 6-12.500-4M49.500 31.500l-12.500 4c1 7 10 6 12.500-4"/><circle class="k" cx="22.500" cy="37" r="2.300"/><circle class="k" cx="41.500" cy="37" r="2.300"/>
      <path fill="#d9164f" d="M20.500 45.500c7 3 16 3 23 0-2 10-21 10-23 0z"/><path fill="#fff" stroke="none" d="M23.500 47.700c5 1.800 12 1.800 17 0-1 3.600-16 3.600-17 0z"/><path stroke-width="1" d="M28 48.500v2.200M32 48.800v2.400M36 48.500v2.200"/>`,
  },
  // Червь Легаси: пожелтевший пластик, пасть, внутри мигает курсор.
  legacy: {
    bg: '#35236b',
    head: `${tube('M12 16C6 12 6 4-2 4', P.pink, 4)}${tube('M52 14c6-4 4-10 14-12', P.cyan, 4)}${tube('M12 48c-6 2-6 10-14 10', P.lime, 4)}${tube('M52 50c6 0 6 8 14 8', P.orange, 4)}${tube('M31 8c-3-6 3-8 0-14', P.yellow, 4)}
      <circle fill="${PLASTIC}" cx="32" cy="33" r="26.500"/><circle fill="#a99b68" cx="32" cy="35" r="19.500"/><circle fill="#0d0b16" cx="32" cy="35.500" r="16.500"/>
      <g fill="#fffbe9" stroke-width="1.500">${around(12, (a) => `<path transform="rotate(${a} 32 35.500)" d="M27.800 19.500h8.400L32 28.500z"/>`)}</g>
      <path fill="none" stroke="#7cff5b" stroke-width="2.600" d="m27.500 32 4 3.500-4 3.500M34 39.500h4"/>
      <circle fill="#7cff5b" cx="16.500" cy="17" r="5.600"/><circle fill="#7cff5b" cx="47.500" cy="17" r="5.600"/><circle fill="#7cff5b" cx="32" cy="10.500" r="4.600"/><path stroke-width="2.600" d="m15.500 14.500 3 4.500M48.500 14.500l-3 4.500M32 8.500v4"/><path fill="none" stroke-width="3.400" d="m9.500 9.500 10 3M54.500 9.500l-10 3"/>`,
  },
  // Шестипалый: пальцы пересчитай сам, нейросеть уже пробовала.
  hand: {
    bg: '#2fd6a3',
    back: '<path fill="none" stroke="#7b3ff2" stroke-width="5" d="M-4 20c14-16 26 8 40-6S60-2 70 8M-4 50C8 38 14 60 30 50s20 8 40-6"/>',
    head: `<g fill="${INK}" stroke-width="13.500"><path fill="none" d="${FINGERS}"/><path stroke-width="4.800" d="${PALM}"/></g><path fill="none" stroke="${SKIN}" stroke-width="8.600" d="${FINGERS}"/><path fill="${SKIN}" stroke="none" d="${PALM}"/>
      <path fill="none" stroke="#e07b45" stroke-width="1.800" d="M9.500 27.500l4-.8M19.500 20h4.500M29.500 17h4M39.500 20h4.500M49.500 29l4 1"/><g fill="${P.pink}" stroke-width="1.600"><path d="m6.500 21-.6-3.600c1-2 4-2 5 0l.4 2.800zM17.600 11l-.3-4c1-2 4-2 5 0l.3 3.600zM29 7V3.500c1-2 4-2 5 0V7zM40.600 10.500l.4-3.600c1-2 4-2 5 0l-.4 4zM52 22.500l1-3.500c1.500-1.500 4-1 5 1l-1 3.500z"/></g>
      <circle fill="#fff" cx="23.500" cy="42" r="8"/><circle fill="#fff" cx="41.500" cy="41" r="6"/><circle class="k" cx="25.500" cy="43.500" r="3.200"/><circle class="k" cx="39.500" cy="40" r="2.300"/><path fill="none" stroke-width="3" d="m15 32 11 3M48 32.500l-9 1.500"/>
      <path fill="#7a1f3d" d="M19 53c8 3 18 3 26-1-2 11-23 13-26 1z"/><path fill="#fff" stroke="none" d="M21.500 54.500c7 2.200 14 2.200 21-.6-.7 3.200-19 4.600-21 .6z"/>`,
  },
  // Дедлайн: локомотив, у которого на лбу без минуты полночь.
  deadline: {
    bg: '#2c2f73',
    back: `<path fill="none" stroke="#8ab6ff" stroke-width="1.600" d="M2 8 12 30M14 0l6 12M62 6 52 30M50-2l-6 14"/>`,
    head: `<path fill="#3a3d4d" d="M25 0h14l-2.500 10h-9z"/><path fill="#8c1430" d="M6 20c0-7 5-10 11-10h30c6 0 11 3 11 10v28H6z"/><circle fill="${P.red}" cx="32" cy="31" r="22"/><circle fill="#fff7e0" cx="32" cy="31" r="14.500"/>
      <g stroke-width="2">${around(12, (a, i) => `<path transform="rotate(${a} 32 31)" d="M32 ${i % 3 ? 19.200 : 20.500}v-1"/>`)}</g><path fill="none" stroke-width="3.400" d="M32 31v-8.500"/><path fill="none" stroke="${P.red}" stroke-width="2.600" d="m32 31-4.500-11"/><circle class="k" cx="32" cy="31" r="2.600"/>
      <circle fill="${P.yellow}" cx="12.500" cy="20.500" r="7.500"/><circle fill="${P.yellow}" cx="51.500" cy="20.500" r="7.500"/><circle class="k" cx="14.500" cy="22" r="2.600"/><circle class="k" cx="49.500" cy="22" r="2.600"/><path fill="none" stroke-width="4.600" d="m4 11.500 15 5M60 11.500l-15 5"/>
      <path fill="#c9d2de" d="M10 48h44l7 17H3z"/><path fill="none" d="m18 48-5 16M26 48l-3 16M38 48l3 16M46 48l5 16M32 48v16"/>`,
  },
  // Бык-Пузырь: надут хайпом, сзади ниппель, в глазах валюта.
  bull: {
    bg: '#0f8f6c',
    back: '<path fill="none" stroke="#0a6b51" stroke-width="7" d="M-4 60 60-4M-4 28 28-4M28 68 68 28"/>',
    head: `<path fill="#fff3df" d="M15 23C4 22-1 13 2 3c4 6 10 8 18 9zM49 23c11-1 16-10 13-20-4 6-10 8-18 9z"/><path fill="${P.orange}" d="m28 8-3-6h14l-3 6z"/>
      <path fill="${GOLD}" d="M12 27c-5-1-8 1-9 5 4 3 8 3 11 1zM52 27c5-1 8 1 9 5-4 3-8 3-11 1z"/><path fill="${GOLD}" d="M32 7c14 0 23 8 23 20 0 8-4 12-6 19-2 8-9 13-17 13s-15-5-17-13c-2-7-6-11-6-19C9 15 18 7 32 7z"/>
      <path fill="none" stroke="#e59a00" d="M32 9v9"/><path fill="none" stroke="#fff6cf" stroke-width="4.500" d="M16 21c2-4 5-6 9-7"/>
      <circle fill="#fff" cx="22.500" cy="28.500" r="7.500"/><circle fill="#fff" cx="41.500" cy="28.500" r="7.500"/><g fill="none" stroke="#0f8f6c" stroke-width="2.200"><path d="M25 26.200c-1-1.600-5-1.500-5 .5s5 1.500 5 3.600-4 2.300-5.200.5M22.500 23.500v10M44 26.200c-1-1.600-5-1.500-5 .5s5 1.500 5 3.600-4 2.300-5.200.5M41.500 23.500v10"/></g>
      <path fill="none" stroke-width="3.600" d="m13.500 19.500 11 2.500M50.500 19.500l-11 2.500"/><path fill="#ffe79a" d="M17 47c0-9 30-9 30 0 0 10-7 14-15 14s-15-4-15-14z"/><ellipse class="k" cx="25.500" cy="47" rx="2.600" ry="3.200"/><ellipse class="k" cx="38.500" cy="47" rx="2.600" ry="3.200"/>${tube('M27.500 53.500a4.800 4.800 0 1 0 9 0', '#e8eef7', 2.200)}`,
  },
  // Счёт за облако: кит-дирижабль, вместо языка — чек.
  bill: {
    bg: '#ff8a4c',
    back: '<path fill="#ffc06b" stroke="none" d="M-4 52c4-8 12-8 15-3 4-6 14-5 15 2 5-4 12-2 12 4 5-5 14-4 15 2 6-3 11 0 13 6v6H-4z"/>',
    head: `<path fill="#8a63e8" d="M8 40c-8 0-11 6-11 13 7 1 13-2 16-8zM56 40c8 0 11 6 11 13-7 1-13-2-16-8z"/><path fill="#b79bff" d="M32 6c18 0 29 11 29 25 0 13-12 22-29 22S3 44 3 31C3 17 14 6 32 6z"/>
      <path fill="none" stroke="#8a63e8" d="M32 8v20M20 9c-6 6-8 12-8 20M44 9c6 6 8 12 8 20"/><path fill="#eefaff" d="M4 37c10 5 46 5 56 0-3 10-14 16-28 16S7 47 4 37z"/>
      <path fill="#fff" d="M22 40.500h20V63l-3.300-2.600L35.400 63 32 60.400 28.600 63l-3.300-2.600L22 63z"/><path fill="none" stroke-width="1.800" d="M26 46h12M26 50h7"/><path fill="none" stroke="${P.red}" stroke-width="2.600" d="M26 55h12"/><path fill="none" d="M4 37c10 5 46 5 56 0"/>
      <circle fill="#fff" cx="17.500" cy="29" r="6"/><circle fill="#fff" cx="46.500" cy="29" r="6"/><circle class="k" cx="19" cy="30.500" r="2.600"/><circle class="k" cx="45" cy="30.500" r="2.600"/><path fill="#b79bff" d="M10.500 28c1-7 13-7 14 0zM39.500 28c1-7 13-7 14 0z"/><circle fill="none" stroke="${P.yellow}" cx="46.500" cy="29" r="8"/><path fill="none" stroke="${P.yellow}" stroke-width="1.800" d="M54 32c4 4 3 9 1 13"/>
      <path fill="${INK}" d="M20 9c1-8 23-8 24 0-7 2.500-17 2.500-24 0z"/><path fill="none" stroke="${P.yellow}" d="M22 7.500c6 1.600 14 1.600 20 0"/>`,
  },
};

export const speakerHead = (key: SpeakerKey): string => FACES[key].head;
export function speakerFace(key: SpeakerKey, cls = ''): HTMLElement {
  if (!Object.hasOwn(FACES, key)) throw new Error(`UI_SPEAKER_UNKNOWN: нет портрета для «${key}», есть: ${Object.keys(SPEAKERS).join(', ')}`);
  const f = FACES[key];
  const e = markup(`<svg class="dz-face ${cls}" viewBox="0 0 64 64" aria-hidden="true">${f.back ?? ''}${f.bust ?? ''}<g class="hd">${f.head}</g></svg>`);
  e.style.backgroundColor = f.bg;
  return e;
}
