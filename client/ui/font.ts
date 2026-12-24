/** Сборка настоящего TrueType-файла из ходов резака прямо в браузере: без загрузок и одинаково на всех системах. */
import { CAP, GLYPHS, type Glyph } from './glyphs';

export const FONT_NAME = 'DZ Rezak';
const UPM = 1000, ASC = 900, DESC = -180;

class Bytes {
  private b: number[] = [];
  get length() { return this.b.length; }
  u8(v: number) { this.b.push(v & 255); return this; }
  u16(...vs: number[]) { for (const v of vs) this.b.push((v >> 8) & 255, v & 255); return this; }
  u32(...vs: number[]) { for (const v of vs) this.b.push((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255); return this; }
  ascii(s: string) { for (const c of s) this.b.push(c.charCodeAt(0)); return this; }
  put(o: Uint8Array) { for (const v of o) this.b.push(v); return this; }
  pad(n: number) { while (this.b.length % n) this.b.push(0); return this; }
  done() { return Uint8Array.from(this.b); }
}

interface Box { xMin: number; yMin: number; xMax: number; yMax: number }
function outline(g: Glyph): { data: Uint8Array; box: Box; points: number; contours: number } {
  const pts = g.contours.flatMap((c) => c.pts.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y), on: p.on })));
  if (!pts.length) return { data: new Uint8Array(), box: { xMin: 0, yMin: 0, xMax: 0, yMax: 0 }, points: 0, contours: 0 };
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  const box = { xMin: Math.min(...xs), yMin: Math.min(...ys), xMax: Math.max(...xs), yMax: Math.max(...ys) };
  const w = new Bytes().u16(g.contours.length, box.xMin, box.yMin, box.xMax, box.yMax);
  let end = -1;
  for (const c of g.contours) w.u16((end += c.pts.length));
  w.u16(0);
  // 0x40 — разрешение на перекрывающиеся контуры, нужно растеризатору macOS.
  pts.forEach((p, i) => w.u8((p.on ? 1 : 0) | (i === 0 ? 0x40 : 0)));
  let prev = 0;
  for (const p of pts) { w.u16(p.x - prev); prev = p.x; }
  prev = 0;
  for (const p of pts) { w.u16(p.y - prev); prev = p.y; }
  return { data: w.pad(4).done(), box, points: pts.length, contours: g.contours.length };
}

function checksum(d: Uint8Array): number {
  let s = 0;
  for (let i = 0; i < d.length; i += 4) s = (s + (((d[i] ?? 0) << 24) | ((d[i + 1] ?? 0) << 16) | ((d[i + 2] ?? 0) << 8) | (d[i + 3] ?? 0))) >>> 0;
  return s;
}

function buildFont(): Uint8Array<ArrayBuffer> {
  // Строчные получают те же рисунки, что и прописные.
  const chars = new Map<number, number>();
  const list: Glyph[] = [{ width: 500, contours: [] }];
  const seen = new Map<Glyph, number>();
  for (const [ch, g] of GLYPHS) {
    let id = seen.get(g);
    if (id === undefined) { id = list.push(g) - 1; seen.set(g, id); }
    chars.set(ch.codePointAt(0)!, id);
    const low = ch.toLowerCase();
    if (low !== ch) chars.set(low.codePointAt(0)!, id);
  }
  chars.set(0xa0, chars.get(0x20)!);
  chars.set(0x2212, chars.get(0x2d)!);

  const shapes = list.map(outline);
  const glyf = new Bytes(), loca = new Bytes(), hmtx = new Bytes();
  shapes.forEach((s, i) => { loca.u32(glyf.length); glyf.put(s.data); hmtx.u16(list[i].width, s.box.xMin); });
  loca.u32(glyf.length);
  const used = shapes.filter((s) => s.points);
  const all: Box = {
    xMin: Math.min(...used.map((s) => s.box.xMin)), yMin: Math.min(...used.map((s) => s.box.yMin)),
    xMax: Math.max(...used.map((s) => s.box.xMax)), yMax: Math.max(...used.map((s) => s.box.yMax)),
  };
  const maxW = Math.max(...list.map((g) => g.width));

  // cmap, формат 4: непрерывные отрезки кодов через таблицу номеров.
  const codes = [...chars.keys()].sort((a, b) => a - b);
  const segs: { from: number; to: number; ids: number[] }[] = [];
  for (const c of codes) {
    const last = segs.at(-1);
    if (last && c === last.to + 1) { last.to = c; last.ids.push(chars.get(c)!); } else segs.push({ from: c, to: c, ids: [chars.get(c)!] });
  }
  const n = segs.length + 1, pow = 2 ** Math.floor(Math.log2(n));
  const sub = new Bytes().u16(0, n * 2, pow * 2, Math.log2(pow), n * 2 - pow * 2);
  segs.forEach((s) => sub.u16(s.to)); sub.u16(0xffff, 0);
  segs.forEach((s) => sub.u16(s.from)); sub.u16(0xffff);
  segs.forEach(() => sub.u16(0)); sub.u16(1);
  let off = 0;
  segs.forEach((s, i) => { sub.u16((n - i) * 2 + off * 2); off += s.ids.length; }); sub.u16(0);
  segs.forEach((s) => sub.u16(...s.ids));
  const body = sub.done();
  const cmap = new Bytes().u16(0, 1, 3, 1).u32(12).u16(4, body.length + 4).put(body);

  const name = (() => {
    const recs = [[1, FONT_NAME], [2, 'Regular'], [3, 'DZRezak-1'], [4, FONT_NAME], [5, 'Version 1.0'], [6, 'DZRezak']] as const;
    const head = new Bytes().u16(0, recs.length, 6 + recs.length * 12), text = new Bytes();
    for (const [id, s] of recs) { head.u16(3, 1, 0x409, id, s.length * 2, text.length); for (const c of s) text.u16(c.charCodeAt(0)); }
    return head.put(text.done());
  })();

  const os2 = new Bytes().u16(4, 560, 900, 5, 0, 650, 600, 0, 75, 650, 600, 0, 350, 50, 300, 0);
  for (let i = 0; i < 10; i++) os2.u8(0);
  os2.u32(0x201, 0, 0, 0).ascii('DZ5x').u16(0x40, codes[0], codes.at(-1)!, ASC, DESC, 0, 950, 220).u32(5, 0).u16(CAP, CAP, 0, 32, 1);

  const tables: Record<string, Uint8Array> = {
    'OS/2': os2.done(),
    cmap: cmap.done(),
    glyf: glyf.done(),
    head: new Bytes().u32(0x10000, 0x10000, 0, 0x5f0f3cf5).u16(0x000b, UPM).u32(0, 0, 0, 0)
      .u16(all.xMin, all.yMin, all.xMax, all.yMax, 0, 8, 2, 1, 0).done(),
    hhea: new Bytes().u32(0x10000).u16(ASC, DESC, 0, maxW, all.xMin, 0, all.xMax, 1, 0, 0, 0, 0, 0, 0, 0, list.length).done(),
    hmtx: hmtx.done(),
    loca: loca.done(),
    maxp: new Bytes().u32(0x10000).u16(list.length, Math.max(...shapes.map((s) => s.points)), Math.max(...shapes.map((s) => s.contours)), 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0).done(),
    name: name.done(),
    post: new Bytes().u32(0x30000, 0).u16(-100, 50).u32(0, 0, 0, 0, 0).done(),
  };
  const tags = Object.keys(tables).sort();
  const p2 = 2 ** Math.floor(Math.log2(tags.length));
  const dir = new Bytes().u32(0x10000).u16(tags.length, p2 * 16, Math.log2(p2), tags.length * 16 - p2 * 16);
  const data = new Bytes();
  let headAt = 0;
  for (const t of tags) {
    const at = 12 + tags.length * 16 + data.length;
    if (t === 'head') headAt = at;
    dir.ascii(t).u32(checksum(tables[t]), at, tables[t].length);
    data.put(tables[t]).pad(4);
  }
  const file = dir.put(data.done()).done();
  const adj = (0xb1b0afba - checksum(file)) >>> 0;
  new DataView(file.buffer).setUint32(headAt + 8, adj);
  return file;
}

let started = false;
/** Подключает шрифт к странице один раз. Без него интерфейс остаётся рабочим, но на системном шрифте. */
export function installFont(): void {
  if (started) return;
  started = true;
  const face = new FontFace(FONT_NAME, buildFont(), { display: 'block' });
  document.fonts.add(face);
  face.load().catch((e: unknown) => console.error('UI_FONT_REJECTED: браузер не принял собранный шрифт, показываем системный', e));
}
