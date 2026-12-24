/** Русский текст → отрезки речи для говорилки: что звенит, где шумит, куда едут форманты. */

/** Звук: длина в мс, сила связок, форманты, шум [частота, сила]. closure — тишина смычки перед взрывом, мс. */
export interface Phone { ms: number; v: number; f?: readonly [number, number, number]; n?: readonly [number, number]; closure?: number; burst?: readonly [number, number]; vowel?: boolean; trill?: boolean }

const VOWEL: Record<string, readonly [number, number, number]> = { а: [710, 1220, 2550], о: [480, 860, 2450], у: [300, 640, 2350], э: [490, 1750, 2600], ы: [320, 1560, 2400], и: [270, 2200, 2950] };
/** Гласная после мягкой согласной звучит ближе к «и». */
const soft = (f: readonly [number, number, number]) => [f[0] * 0.92, f[1] + (2150 - f[1]) * 0.24, f[2] + 90] as const;

const HARD: Record<string, Phone> = {
  м: { ms: 66, v: 0.5, f: [250, 900, 2200] }, н: { ms: 62, v: 0.5, f: [255, 1500, 2550] }, л: { ms: 60, v: 0.62, f: [370, 960, 2500] }, р: { ms: 74, v: 0.7, f: [470, 1320, 2250], trill: true }, й: { ms: 56, v: 0.7, f: [275, 2220, 2980] },
  в: { ms: 58, v: 0.42, f: [290, 850, 2250], n: [1700, 0.05] }, з: { ms: 72, v: 0.34, f: [280, 1650, 2550], n: [5400, 0.24] }, ж: { ms: 76, v: 0.34, f: [300, 1500, 2350], n: [2500, 0.26] },
  с: { ms: 92, v: 0, f: [300, 1650, 2550], n: [6000, 0.42] }, ш: { ms: 94, v: 0, f: [320, 1500, 2350], n: [2450, 0.4] }, щ: { ms: 112, v: 0, f: [290, 2000, 2800], n: [3500, 0.38] }, ф: { ms: 78, v: 0, f: [320, 900, 2250], n: [2100, 0.12] }, х: { ms: 78, v: 0, f: [420, 1300, 2350], n: [1250, 0.3] },
  ц: { ms: 74, v: 0, f: [300, 1650, 2550], n: [5900, 0.4], closure: 38, burst: [4800, 0.5] }, ч: { ms: 74, v: 0, f: [290, 2050, 2850], n: [3300, 0.38], closure: 38, burst: [3200, 0.5] },
  п: { ms: 14, v: 0, f: [300, 760, 2150], closure: 58, burst: [900, 0.5] }, т: { ms: 18, v: 0, f: [300, 1680, 2600], closure: 54, burst: [4300, 0.55] }, к: { ms: 24, v: 0, f: [310, 1850, 2250], closure: 52, burst: [1900, 0.6] },
  б: { ms: 12, v: 0.4, f: [260, 760, 2150], closure: 52, burst: [800, 0.3] }, д: { ms: 14, v: 0.4, f: [260, 1680, 2600], closure: 48, burst: [3600, 0.32] }, г: { ms: 18, v: 0.4, f: [270, 1850, 2250], closure: 48, burst: [1700, 0.36] },
};
/** В смычке звонких гудят связки, у глухих — тишина. */
export const HUM = 0.16;

const PAIRS = 'бпвфгкдтжшзс', DEAF = 'пфктшсхцчщ', OBSTRUENT = 'бвгджзпфктшсхцчщ';
const deafen = (c: string) => { const i = PAIRS.indexOf(c); return i >= 0 && i % 2 === 0 ? PAIRS[i + 1] : c; };
const IOTATED: Record<string, string> = { е: 'э', ё: 'о', ю: 'у', я: 'а' };
const LATIN: Record<string, string> = { a: 'а', b: 'б', c: 'к', d: 'д', e: 'е', f: 'ф', g: 'г', h: 'х', i: 'и', j: 'дж', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', q: 'к', r: 'р', s: 'с', t: 'т', u: 'у', v: 'в', w: 'в', x: 'кс', y: 'и', z: 'з' };

const ONES = ['', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять', 'десять', 'одиннадцать', 'двенадцать', 'тринадцать', 'четырнадцать', 'пятнадцать', 'шестнадцать', 'семнадцать', 'восемнадцать', 'девятнадцать'];
const TENS = ['', '', 'двадцать', 'тридцать', 'сорок', 'пятьдесят', 'шестьдесят', 'семьдесят', 'восемьдесят', 'девяносто'], HUNDREDS = ['', 'сто', 'двести', 'триста', 'четыреста', 'пятьсот', 'шестьсот', 'семьсот', 'восемьсот', 'девятьсот'];
const below = (n: number) => [HUNDREDS[Math.floor(n / 100)], n % 100 < 20 ? ONES[n % 100] : `${TENS[Math.floor((n % 100) / 10)]} ${ONES[n % 10]}`].join(' ');
/** Число словами; длиннее шести цифр робот диктует по одной. */
function spell(d: string): string {
  if (d.length > 6 || (d.length > 1 && d[0] === '0')) return [...d].map((c) => (c === '0' ? 'ноль' : ONES[Number(c)])).join(' ');
  const n = Number(d), k = Math.floor(n / 1000), last = k % 100 > 10 && k % 100 < 20 ? 0 : k % 10;
  if (n === 0) return 'ноль';
  const thousands = k ? `${below(k).replace(/один$/, 'одна').replace(/два$/, 'две')} ${last === 1 ? 'тысяча' : last > 1 && last < 5 ? 'тысячи' : 'тысяч'} ` : '';
  return `${k === 1 ? 'тысяча ' : thousands}${below(n % 1000)}`;
}

type Pause = '.' | '!' | '?' | ',';
export interface Word { phones: Phone[]; /** Слогов в слове. */ syllables: number; pause?: Pause }

/** Как пишется, так почти и говорит: оглушение, «ово» вместо «ого», «што» вместо «что». */
export function toWords(text: string): Word[] {
  const s = text.toLowerCase().replace(/\d+/g, (d) => ` ${spell(d)} `).replace(/[a-z]/g, (c) => LATIN[c]).replace(/%/g, ' процентов ').replace(/([а-яё])-(?=[а-яё])/g, '$1');
  const out: Word[] = [];
  for (const m of s.matchAll(/([а-яё]+)|([.!?…:;,—–])/g)) {
    if (m[2]) { const last = out[out.length - 1]; if (last) last.pause = m[2] === '!' || m[2] === '?' ? m[2] : last.pause ?? (',—–:;'.includes(m[2]) ? ',' : '.'); continue; }
    const w = m[1].replace(/^что/, 'што').replace(/^конечно/, 'конешно').replace(/(т|ть)ся$/, 'ца').replace(/([ое])го$/, '$1во').replace(/сч|зч/g, 'щ').replace(/стн/g, 'сн').replace(/здн/g, 'зн').replace(/лнц/g, 'нц').replace(/вств/g, 'ств');
    const phones: Phone[] = [];
    let syllables = 0;
    for (let i = 0; i < w.length; i++) {
      let c = w[i];
      const prev = w[i - 1], next = w[i + 1];
      if (c === 'ь' || c === 'ъ') continue;
      const io = IOTATED[c], v = VOWEL[io ?? c];
      if (v) {
        const afterSoft = !!prev && !'аеёиоуыэюяьъ'.includes(prev);
        if (io && !afterSoft) phones.push(HARD.й);
        const palatal = afterSoft && (io !== undefined || c === 'и') && !'жшц'.includes(prev);
        // «жи-ши» пишется через «и», а слышится «ы»
        const f = c === 'и' && prev && 'жшц'.includes(prev) ? VOWEL.ы : palatal && io ? soft(v) : v;
        phones.push({ ms: 98, v: 1, f, vowel: true }); syllables++;
        continue;
      }
      // двойные согласные говорим одной, звонкие перед глухими и в конце слова глохнут
      if (c === next) continue;
      let j = i + 1; while (w[j] === 'ь' || w[j] === 'ъ') j++;
      if (OBSTRUENT.includes(c) && (j >= w.length || DEAF.includes(w[j]))) c = deafen(c);
      const p = HARD[c];
      if (!p) continue;
      phones.push(p.f && next && 'еёиюяь'.includes(next) && !'жшцй'.includes(c) ? { ...p, f: [p.f[0], p.f[1] + (2150 - p.f[1]) * 0.45, p.f[2] + 120] } : p);
    }
    if (phones.length) out.push({ phones, syllables });
  }
  return out;
}
