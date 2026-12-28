/**
 * Цвета самого предмета: ими красятся его крошка, пыль и свежий скол. Без них фиолетовый валун сыпал бы песком,
 * а белый унитаз — рыжими черепками. Считается под экраном загрузки: чтение картинки с холста ждёт видеокарту.
 */
import * as THREE from 'three';
import { sampler } from './carve';
import { boxOfPart } from './details';
import type { Model } from './props/build';

/** Цвет, которого в предмете меньше этой доли от главного, крошку не красит; сколько цветов берём. */
const SHARE = 0.3, MOST = 3;
/** Сторона квадратика, до которого ужимаем картинку, чтобы узнать её средний цвет. */
const TINY = 8;
const c = new THREE.Color(), hsl = { h: 0, s: 0, l: 0 };
let tiny: CanvasRenderingContext2D | null = null;

/** Средний цвет куска картинки, накрытого развёрткой. */
function average(t: THREE.Texture, u0: number, v0: number, u1: number, v1: number): THREE.Color {
  if (!tiny) { const k = document.createElement('canvas'); k.width = k.height = TINY; tiny = k.getContext('2d', { willReadFrequently: true }); }
  if (!tiny) throw new Error('CANVAS_2D_UNAVAILABLE: браузер не дал прочитать цвет предмета');
  const img = t.image as HTMLCanvasElement, wide = u1 - u0 > 1 || v1 - v0 > 1, x = wide ? 0 : u0 - Math.floor(u0), y = wide ? 0 : 1 - (v1 - Math.floor(v0)), w = wide ? 1 : u1 - u0, h = wide ? 1 : v1 - v0;
  tiny.clearRect(0, 0, TINY, TINY); tiny.drawImage(img, Math.max(0, x) * img.width, Math.max(0, y) * img.height, Math.max(1, w * img.width), Math.max(1, h * img.height), 0, 0, TINY, TINY);
  const d = tiny.getImageData(0, 0, TINY, TINY).data, out = new THREE.Color(0, 0, 0); let n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { c.setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, THREE.SRGBColorSpace); out.add(c); n++; }
  return n ? out.multiplyScalar(1 / n) : out.setRGB(1, 1, 1);
}

/** Главные цвета модели, от самого заметного. glossy — брать только глянцевое и расписное: у раковины фаянс — чаша, а не тумба под ней. */
export function tonesOf(m: Model, glossy: boolean): string[] {
  const all = new Map<string, number>(), shiny = new Map<string, number>();
  for (const [i, p] of m.parts.entries()) {
    const { geometry, material } = m.baked[p.mesh], s = material as THREE.MeshStandardMaterial;
    if (s.transparent || !s.isMeshStandardMaterial || (s.emissiveIntensity > 0 && s.emissive.getHex() !== 0) || s.metalness > 0.4) continue;
    const pick = s.map ? sampler(s.map) : null, U = geometry.getAttribute('uv'), tone = new THREE.Color();
    if (s.map && !pick) {
      const lo = [Infinity, Infinity], hi = [-Infinity, -Infinity];
      for (let v = p.v0; v < p.v0 + p.verts; v++) for (const q of [0, 1]) { const x = q ? U.getY(v) : U.getX(v); lo[q] = Math.min(lo[q], x); hi[q] = Math.max(hi[q], x); }
      tone.copy(average(s.map, lo[0], lo[1], hi[0], hi[1])).multiply(s.color);
    } else if (pick) {
      // Палитра затеняет низ предмета: берём самое светлое место детали.
      let best = -1;
      for (let k = 0; k < 8; k++) { const v = p.v0 + Math.floor(((p.verts - 1) * k) / 7); pick(U.getX(v), U.getY(v), c); const l = c.r + c.g + c.b; if (l > best) { best = l; tone.copy(c); } }
    } else tone.copy(s.color);
    const b = boxOfPart(m, i), vol = Math.max(0.01, b[3] - b[0]) * Math.max(0.01, b[4] - b[1]) * Math.max(0.01, b[5] - b[2]), key = `#${tone.getHexString()}`;
    all.set(key, (all.get(key) ?? 0) + vol);
    if (s.roughness < 0.35 || (s.map && !pick)) shiny.set(key, (shiny.get(key) ?? 0) + vol);
  }
  const from = glossy && shiny.size ? shiny : all, list = [...from].sort((a, b) => b[1] - a[1]);
  return list.filter(([, n], i) => i < MOST && n >= list[0][1] * SHARE).map(([k]) => k);
}

/** Крошка одного цвета смотрится пластилином: к каждому добавляем оттенок темнее и светлее. */
export function speckle(tones: readonly string[]): string[] {
  return tones.flatMap((t) => { c.set(t).getHSL(hsl); const at = (k: number) => `#${new THREE.Color().setHSL(hsl.h, hsl.s, Math.min(0.97, hsl.l * k)).getHexString()}`; return [t, at(0.78), at(1.12)]; });
}
