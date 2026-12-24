/** Стража ядра вживую: курсор-пикировщик, окно ошибки на ножках и откатчик со стрелкой-нимбом. */
import * as THREE from 'three';
import { ACT } from '../../../../../shared/story/common';
import type { V3 } from '../../../../../shared/protocol';
import type { BuildMob, LevelScene, MobFrame } from '../../../contracts';
import { TechMob } from '../../../mobs/tech/base';
import { GLOW, METAL, blob } from '../../../mobs/tech/forge';
import { rigGeo, type RigForge } from '../../../mobs/tech/rig';
import { Spring, canvasTexture, clamp01, damp, ease } from '../../../../gfx/kit';
import { MONO, badge, block, button, text, windowArt } from '../pal';

const RED = '#ff2138', INK = '#15161e';
const extrude = (pts: readonly (readonly [number, number])[], depth: number, bevel = 0.02) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 8 }); g.translate(0, 0, -depth / 2); return g; };

// ───────────────────────── Курсор ─────────────────────────
type CurBones = 'all' | 'arrow' | 'eye' | 'lid' | 'glass' | 'sand' | 'ringA' | 'ringB';
/** Стрелка лежит плашмя, остриём вперёд: контур в осях (вбок, назад от острия). */
const ARROW: readonly (readonly [number, number])[] = [[0, 0], [0.5, 1.02], [0.17, 0.92], [0.36, 1.42], [0.14, 1.5], [-0.05, 1.0], [-0.3, 1.24]];
const lay = (depth: number, k: number, z = 0) => { const cx = 0.06, cz = 0.72, g = extrude(ARROW.map(([x, d]) => [(x - cx) * k + cx, -((d - cz) * k + cz)] as const), depth, 0.03); g.rotateX(-Math.PI / 2); g.translate(-0.06, 0, -0.74 + z); return g; };
function curBuild(r: RigForge): void {
  r.bone('all', null, 0, 0, 0);
  const a = r.bone('arrow', 'all', 0, 0.55, 0);
  a.add(lay(0.18, 1), '#f3f5fa', 0, 0.02, 0, { rough: 0.2 }); a.add(lay(0.12, 1.17), INK, 0, 0, 0, { rough: 0.35 }); a.add(lay(0.05, 1.27), '#ffffff', 0, -0.02, 0, { glow: GLOW.accent + 1.1 }); a.ball(0.075, '#ffffff', -0.06, 0.02, -0.8, { glow: GLOW.accent + 2.4 }, 9);
  // Швы и подпись, чтобы плоскость не была пустой.
  for (const [x, z, w, d] of [[0.02, 0.2, 0.3, 0.02], [0.05, 0.36, 0.42, 0.02]] as const) a.box(w, 0.02, d, 0, '#aeb4c4', x, 0.125, z);
  const e = r.bone('eye', 'arrow', 0.04, 0.12, 0.02); e.add(blob(0.36, 0.16, 0.34, 0.9, 14), '#ffffff', 0, 0.02, 0, { rough: 0.12 }); e.drum(0.09, 0.03, '#ffffff', 0, 0.095, -0.05, { rx: Math.PI / 2, glow: GLOW.accent + 1.2 }, 16); e.drum(0.042, 0.035, '#07080c', 0, 0.105, -0.05, { rx: Math.PI / 2 }, 12); e.ball(0.018, '#ffffff', 0.03, 0.125, -0.07, { glow: 2 }, 6);
  r.bone('lid', 'eye', 0, 0.06, 0.16).add(new THREE.SphereGeometry(0.2, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), INK, 0, -0.04, -0.12, { sy: 0.7, rough: 0.4 });
  // Песочные часы: появляются, когда завис.
  const h = r.bone('glass', 'arrow', 0, 0.62, 0.1); for (const y of [-0.26, 0.26]) h.drum(0.17, 0.05, INK, 0, y, 0, { rx: Math.PI / 2, rough: 0.4 }, 14); for (const s of [-1, 1]) { h.add(new THREE.ConeGeometry(0.13, 0.24, 14, 1, true), '#dfe8ff', 0, s * 0.12, 0, { rx: s > 0 ? Math.PI : 0, rough: 0.1 }); h.drum(0.014, 0.5, '#aeb4c4', s * 0.14, 0, 0, { rx: Math.PI / 2, ...METAL }, 6); }
  r.bone('sand', 'glass', 0, -0.2, 0).add(new THREE.ConeGeometry(0.1, 0.12, 12), RED, 0, 0.05, 0, { rough: 0.6 });
  // Кольца клика.
  for (const [n, q] of [['ringA', 0.4], ['ringB', 0.62]] as const) r.bone(n, 'arrow', -0.06, 0, -0.86).add(new THREE.TorusGeometry(q, 0.025, 5, 26), '#ffffff', 0, 0, 0, { rx: Math.PI / 2, glow: GLOW.accent + 2.2 });
}
class CursorMob extends TechMob<CurBones> {
  private readonly bank = new Spring(0, 80, 10); private readonly nose = new Spring(0, 90, 11); private click = 9; private away = 0; private vy0 = 2;
  constructor(s: LevelScene) { super(s, rigGeo('core-cursor', 1.1, curBuild), { reach: 2.6, block: 16, accent: RED, light: 0.8 }); }
  protected pose(dt: number, t: number, f: MobFrame): void {
    const { b, act, at, stun: st } = this, wind = act === ACT.WINDUP ? clamp01(at / 0.78) : 0, dive = act === ACT.ATTACK ? 1 : 0; this.click += dt;
    b.all.scale.setScalar(Math.max(0.001, this.rise * (1 + this.rage * 0.1))); const nose = this.nose.update(f.pitch * (dive || wind ? 1.05 : 0.8) - this.vz * 0.03, dt), bank = this.bank.update(-this.vx * 0.09, dt);
    b.arrow.position.y += Math.sin(t * 2.4 + this.seed) * 0.05 - st * 0.2; b.arrow.position.z += wind * 0.34 - dive * 0.2; b.arrow.position.x += Math.sin(t * 55) * 0.012 * wind;
    b.arrow.rotation.set(nose + this.tiltX.x * 0.6, Math.sin(t * 1.1 + this.seed) * 0.08 * (1 - wind) + st * Math.sin(t * 2.4) * 0.8, bank + this.tiltZ.x * 0.6 + st * Math.sin(t * 5) * 0.3 + dive * at * 9 * 0 + this.laugh * Math.sin(t * 18) * 0.2, 'YXZ');
    b.arrow.scale.set(1 - dive * 0.14, 1, 1 + dive * 0.24 + wind * -0.08);
    const l = this.look(f, 0.6, 0.6); b.eye.rotation.set(-l.pitch * 0.5 * (1 - st), l.yaw * 0.6 * (1 - st), 0); b.lid.rotation.x = (Math.sin(t * 0.9 + this.seed) > 0.98 ? 1.3 : 0) + wind * 0.5 + st * 1.1 - 0.7; b.lid.scale.setScalar(0.92);
    const g = b.glass, show = st > 0.05 ? ease.back(clamp01(st)) : 0.0001; g.scale.setScalar(Math.max(0.0001, show)); g.rotation.z = Math.floor(t / 1.2) * Math.PI + ease.inOut(clamp01((t % 1.2) / 0.4)) * Math.PI;
    for (const [n, d] of [['ringA', 0], ['ringB', 0.09]] as const) { const k = clamp01((this.click - d) / 0.4), aim = wind * (0.5 + 0.5 * Math.sin(t * 26)); b[n].scale.setScalar(this.click < 0.5 + d ? 0.3 + k * 1.5 : Math.max(0.0001, aim * (1.5 - wind) * (n === 'ringA' ? 1 : 0.8))); if (this.click < 0.5 && k >= 1) b[n].scale.setScalar(0.0001); }
    if (dive) this.scene.fx.trail('bolt', this.where(b.arrow, 0, 0, 0.7), dt); if (st > 0.4) this.fizz(b.arrow, 0.4, 9, dt);
  }
  protected emote(what: string, p?: V3): void { if (what === 'click' && p) { this.click = 0; this.scene.fx.burst('land', P0.set(p[0], p[1], p[2]), RED); this.scene.audio.play('uiClick', { at: p, vol: 1, pitch: 0.7 }); } if (what === 'dive') this.scene.audio.play('swing', { at: this.at3(), vol: 0.7, pitch: 1.4 }); if (what === 'aim') this.scene.audio.play('uiHover', { at: this.at3(), vol: 0.9, pitch: 0.8 }); }
  private at3(): V3 { const p = this.where(this.b.arrow); return [p.x, p.y, p.z]; }
  protected drop(ix: number, iy: number, iz: number): number { this.away = Math.atan2(ix, iz); this.vy0 = 2.4 + Math.max(0, iy) * 0.2; return 1.5; }
  protected fall(dt: number, t: number, k: number): void { const { b } = this, T = this.dead, land = -this.ground() - 0.4; this.rig.reset(); const y = Math.max(land, this.vy0 * T - 8 * T * T); b.arrow.position.y += y; b.arrow.position.x += Math.sin(this.away) * T * 1.6; b.arrow.position.z += Math.cos(this.away) * T * 1.6; b.arrow.rotation.set(T * 7, T * 5, T * 4); if (y <= land + 0.01) b.arrow.rotation.set(0.1, this.away, 0.06); for (const n of ['glass', 'ringA', 'ringB'] as const) b[n].scale.setScalar(0.0001); b.lid.rotation.x = 0.6; void dt; void t; void k; }
}
const P0 = new THREE.Vector3();

// ───────────────────────── Окно ошибки ─────────────────────────
type WinBones = 'all' | 'body' | 'close' | 'armL' | 'armR' | 'ok' | 'legL' | 'legR' | 'shoeL' | 'shoeR' | 'browL' | 'browR';
const FACES = [['Ошибка', ['Сотрудник', 'не найден'], 'x'], ['Внимание!', ['Это вы.', 'Удалить?'], '!'], ['Сбой', ['Отпуск', 'отклонён'], 'x'], ['Вопрос', ['Зачем вы', 'пришли?'], '?']] as const;
let faces: THREE.MeshBasicMaterial[] | null = null;
const facesOf = () => (faces ??= FACES.map(([title, body, mark], n) => new THREE.MeshBasicMaterial({ map: canvasTexture(512, 400, (g, w, h) => { const q = windowArt(g, w, h, title, { bar: n % 2 ? '#15161e' : '#a50f24' }); badge(g, q.x + 66, q.y + 86, 50, mark); block(g, [...body], q.x + 134, q.y + 26, q.w - 150, 120, { color: '#15161e', align: 'left' }); text(g, 'код: 0xВЫ_УВОЛЕНЫ', q.x + 16, q.y + 178, { size: 26, color: '#6d7284', font: MONO, weight: 700, align: 'left', max: q.w - 30 }); button(g, w / 2 - 86, h - 94, 172, 66, 'ОК', true); }) })));
function winBuild(r: RigForge): void {
  r.bone('all', null, 0, 0, 0); const h = r.bone('body', 'all', 0, 1.14, 0);
  h.box(1.62, 1.28, 0.16, 0.04, INK, 0, 0, 0.02, { rough: 0.35 }); for (let i = 1; i < 4; i++) h.box(1.56, 1.22, 0.05, 0.02, i % 2 ? '#a4a9b8' : '#4a4f62', i * 0.05, i * 0.045, 0.06 + i * 0.075, { rough: 0.5 }); h.box(1.66, 0.05, 0.2, 0.01, '#ffffff', 0, 0.63, 0.0, { glow: GLOW.accent + 1 }); h.box(1.66, 0.05, 0.2, 0.01, '#ffffff', 0, -0.63, 0.0, { glow: GLOW.accent + 1 });
  // Спинка: вентиль, ценник, провод.
  h.box(0.7, 0.5, 0.14, 0.03, '#2b2e3b', 0, -0.05, 0.36); for (let i = 0; i < 4; i++) h.box(0.5, 0.03, 0.02, 0, '#07080c', 0, -0.2 + i * 0.1, 0.44); h.tube([[0.2, -0.3, 0.36], [0.4, -0.6, 0.5], [0.2, -0.9, 0.45], [0.35, -1.05, 0.6]], 0.03, RED, { rough: 0.5 }, 10, 6);
  const c = r.bone('close', 'body', -0.62, 0.48, -0.1); c.box(0.32, 0.26, 0.1, 0.03, RED, 0, 0, 0, { glow: GLOW.accent + 0.7, rough: 0.3 }); for (const s of [-1, 1]) c.box(0.2, 0.045, 0.03, 0.008, '#ffffff', 0, 0, -0.055, { rz: s * 0.785, glow: 1 });
  for (const s of [-1, 1]) { const b = r.bone(s < 0 ? 'browL' : 'browR', 'body', s * 0.34, 0.72, -0.08); b.box(0.52, 0.11, 0.12, 0.03, INK, 0, 0, 0, { rough: 0.4 }); }
  for (const s of [-1, 1]) { const a = r.bone(s < 0 ? 'armL' : 'armR', 'body', s * 0.8, -0.05, 0); a.tube([[0, 0, 0], [s * 0.2, -0.2, -0.04], [s * 0.16, -0.46, -0.16]], 0.05, INK, { rough: 0.5 }, 8, 7); a.ball(0.13, '#ffffff', s * 0.15, -0.52, -0.2, { sy: 0.9, rough: 0.3 }, 10); for (let i = 0; i < 3; i++) a.ball(0.045, '#ffffff', s * (0.09 + i * 0.06), -0.6, -0.27, { sz: 1.5 }, 6); }
  // Кнопка «ОК» — кувалда в правой руке.
  const k = r.bone('ok', 'armR', 0.15, -0.54, -0.24); k.drum(0.032, 0.9, '#aeb4c4', 0, 0.26, -0.1, { rx: Math.PI / 2, ...METAL }, 8); k.box(0.7, 0.34, 0.34, 0.06, RED, 0, 0.78, -0.1, { rough: 0.25 }); k.box(0.74, 0.08, 0.38, 0.02, '#ffffff', 0, 0.96, -0.1, { glow: 0.3 });
  for (const s of [-1, 1]) { r.bone(s < 0 ? 'legL' : 'legR', 'all', s * 0.24, 0.56, 0.02).tube([[0, 0, 0], [0, -0.2, -0.02], [0, -0.42, 0.01]], 0.05, INK, { rough: 0.5 }, 6, 7); r.bone(s < 0 ? 'shoeL' : 'shoeR', s < 0 ? 'legL' : 'legR', 0, -0.46, 0).add(blob(0.24, 0.17, 0.42, 0.6, 12), '#07080c', 0, 0, -0.08, { rough: 0.08 }).box(0.2, 0.03, 0.36, 0.01, RED, 0, -0.075, -0.08); }
}
class WindowMob extends TechMob<WinBones> {
  private readonly sheet: THREE.Mesh; private readonly okPic: THREE.Mesh; private readonly lean = new Spring(0, 130, 12); private cast = 9; private hit = 9;
  constructor(s: LevelScene) {
    super(s, rigGeo('core-window', 1.8, winBuild), { reach: 2.8, block: 11, accent: RED, light: 0.8 });
    this.sheet = new THREE.Mesh(SHEET, facesOf()[this.seed % FACES.length]); this.sheet.position.set(0, 0, -0.066); this.b.body.add(this.sheet);
    this.okPic = new THREE.Mesh(OK, okMat()); this.okPic.position.set(0, 0.78, -0.275); this.b.ok.add(this.okPic);
  }
  protected pose(dt: number, t: number, f: MobFrame): void {
    const { b, act, at, stun: st } = this, w = this.way * 3.4, wind = act === ACT.WINDUP ? clamp01(at / 0.6) : 0, slam = act === ACT.ATTACK ? clamp01(at / 0.12) : act === ACT.RECOVER ? clamp01(1 - at / 0.4) : 0, cast = act === ACT.SPECIAL ? clamp01(at / 0.6) : 0; this.cast += dt; this.hit += dt;
    b.all.scale.setScalar(Math.max(0.001, this.rise)); const step = Math.sin(w) * this.go, bob = Math.abs(Math.cos(w)) * 0.06 * this.go;
    b.legL.rotation.x = step * 0.7; b.legR.rotation.x = -step * 0.7; b.shoeL.rotation.x = -step * 0.4 + Math.max(0, Math.cos(w)) * 0.3 * this.go; b.shoeR.rotation.x = step * 0.4 + Math.max(0, -Math.cos(w)) * 0.3 * this.go;
    const lean = this.lean.update(-0.16 * this.go - 0.0 + wind * 0.34 - slam * 0.62 - cast * 0.12, dt); b.body.position.y += bob + Math.sin(t * 2 + this.seed) * 0.015 - st * 0.12 - slam * 0.1; b.body.rotation.set(lean + this.tiltX.x * 0.5, Math.sin(w * 0.5) * 0.06 * this.go, step * 0.08 + this.tiltZ.x * 0.5 + st * Math.sin(t * 3) * 0.16 + this.laugh * Math.sin(t * 20) * 0.08);
    // Кувалда: замах за спину и удар перед собой.
    b.armR.rotation.set(-0.5 + step * 0.3 + wind * 3.0 - slam * 3.5 + slam * 0.6, 0, -0.1); b.ok.rotation.x = 0.3 - wind * 0.5 - slam * 0.7; b.armL.rotation.set(-step * 0.5 + cast * 2.3, 0, 0.1 + wind * 0.4);
    const mad = 0.32 + this.rage * 0.2 + wind * 0.2; b.browL.rotation.z = -mad * (1 - st * 1.6); b.browR.rotation.z = mad * (1 - st * 1.6); b.browL.position.y -= wind * 0.07; b.browR.position.y -= wind * 0.07; b.close.scale.setScalar(1 + 0.1 * Math.sin(t * 6 + this.seed) + (this.hurtAgo < 0.15 ? 0.3 : 0));
    this.sheet.position.x = st > 0.3 && Math.sin(t * 31) > 0.6 ? 0.08 : 0; void f; if (st > 0.4) this.fizz(b.body, 0.6, 8, dt);
  }
  protected emote(what: string): void { const p = this.where(this.b.ok, 0, 0.9, 0), at: V3 = [p.x, p.y, p.z]; if (what === 'slam') { const q = this.where(this.root, 0, 0.05, -1.4); this.scene.fx.explosion('mug', [q.x, q.y, q.z], [0, 1, 0]); this.scene.audio.play('hitKeyboard', { at: [q.x, q.y, q.z], vol: 0.9, pitch: 0.7 }); } if (what === 'cast') this.scene.audio.play('uiBack', { at, vol: 0.9, pitch: 0.7 }); if (what === 'windup') this.scene.audio.play('swingHeavy', { at, vol: 0.4, pitch: 0.8 }); }
  protected drop(): number { this.scene.audio.play('uiBack', { at: this.pos3(), vol: 1, pitch: 0.5 }); return 1.7; }
  private pos3(): V3 { const p = this.where(this.root, 0, 1, 0); return [p.x, p.y, p.z]; }
  /** Закрывается, как окно: сжимается в крестик, ботинки остаются стоять. */
  protected fall(_dt: number, t: number, k: number): void { const { b } = this, T = this.dead; this.rig.reset(); const q = ease.in(clamp01(T / 0.45)); b.body.scale.set(1 - q * 0.96, 1 - q * 0.97, 1 - q * 0.6); b.body.position.set(-0.5 * q, 1.14 + 0.4 * q + Math.sin(t * 40) * 0.02, 0); b.legL.scale.set(1, 1 - q * 0.9, 1); b.legR.scale.set(1, 1 - q * 0.9, 1); b.legL.position.y = b.legR.position.y = 0.56 - q * 0.42; b.shoeL.scale.set(1, 1 / Math.max(0.1, 1 - q * 0.9), 1); b.shoeR.scale.copy(b.shoeL.scale); this.sheet.visible = this.okPic.visible = q < 0.9; void k; }
}
const SHEET = new THREE.PlaneGeometry(1.52, 1.18).rotateY(Math.PI), OK = new THREE.PlaneGeometry(0.6, 0.27).rotateY(Math.PI);
let okm: THREE.MeshBasicMaterial | null = null;
const okMat = () => (okm ??= new THREE.MeshBasicMaterial({ map: canvasTexture(256, 116, (g, w, h) => { g.fillStyle = '#ff2138'; g.fillRect(0, 0, w, h); text(g, 'ОК', w / 2, h * 0.54, { size: 88, color: '#fff' }); }) }));

// ───────────────────────── Откатчик ─────────────────────────
type UndoBones = 'all' | 'robe' | 'head' | 'halo' | 'armL' | 'armR' | 'watch' | 'handS' | 'handL' | 'hem0' | 'hem1' | 'hem2' | 'hem3';
/** Круглая стрелка «назад»: кольцо с наконечником. */
const backArrow = (r: number, w: number) => { const g = new THREE.TorusGeometry(r, w, 7, 36, Math.PI * 1.55); g.rotateZ(Math.PI * 0.62); return g; };
function undoBuild(r: RigForge): void {
  r.bone('all', null, 0, 0, 0); const b = r.bone('robe', 'all', 0, 0.95, 0);
  b.add(new THREE.LatheGeometry([[0.001, -0.62], [0.44, -0.6], [0.4, -0.2], [0.27, 0.32], [0.3, 0.5], [0.16, 0.66], [0.001, 0.68]].map(([x, y]) => new THREE.Vector2(x, y)), 20), INK, 0, 0, 0, { rough: 0.6 }); b.add(new THREE.LatheGeometry([[0.45, -0.62], [0.465, -0.52], [0.445, -0.42]].map(([x, y]) => new THREE.Vector2(x, y)), 20), '#ffffff', 0, 0, 0, { glow: GLOW.accent + 1.1 });
  for (let i = 0; i < 4; i++) b.box(0.16 - i * 0.02, 0.05, 0.03, 0.01, i % 2 ? '#ffffff' : RED, 0, 0.3 - i * 0.16, -0.32 - i * 0.032, { rx: -0.16, glow: 0.25 }); b.add(new THREE.TorusGeometry(0.31, 0.05, 6, 22), '#aeb4c4', 0, 0.44, 0, { rx: Math.PI / 2, ...METAL });
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.785; r.bone(`hem${i}` as 'hem0', 'robe', Math.sin(a) * 0.34, -0.58, Math.cos(a) * 0.34).add(new THREE.ConeGeometry(0.17, 0.42, 5), i % 2 ? '#2b2e3b' : INK, 0, -0.16, 0, { rx: Math.PI, rough: 0.6 }); }
  const h = r.bone('head', 'robe', 0, 0.86, -0.02); h.add(blob(0.62, 0.62, 0.56, 0.85, 16), INK, 0, 0.02, 0.04, { rough: 0.5 }); h.add(blob(0.44, 0.42, 0.2, 0.8, 14), '#07080c', 0, -0.01, -0.2, { rough: 0.15 }); for (const s of [-1, 1]) { h.box(0.13, 0.05, 0.03, 0.012, '#ffffff', s * 0.1, 0.03, -0.31, { rz: s * 0.24, glow: GLOW.accent + 2 }); h.box(0.025, 0.18, 0.02, 0, '#ffffff', s * 0.1, -0.08, -0.305, { glow: GLOW.accent + 0.7 }); }
  const a = r.bone('halo', 'head', 0, 0.12, 0.34); a.add(backArrow(0.56, 0.06), '#ffffff', 0, 0, 0, { glow: GLOW.accent + 1.8 }); a.add(backArrow(0.56, 0.085), INK, 0, 0, 0.05, { rough: 0.4 }); { const q = Math.PI * 0.62; a.add(new THREE.ConeGeometry(0.19, 0.34, 4), '#ffffff', Math.cos(q) * 0.56 + 0.13, Math.sin(q) * 0.56 + 0.05, 0, { rz: q - Math.PI - 0.3, glow: GLOW.accent + 1.8 }); }
  for (const s of [-1, 1]) { const m = r.bone(s < 0 ? 'armL' : 'armR', 'robe', s * 0.3, 0.38, 0); m.add(new THREE.ConeGeometry(0.17, 0.56, 9), INK, s * 0.1, -0.24, -0.05, { rz: s * 0.24, rough: 0.6 }); m.ball(0.09, '#f3f5fa', s * 0.16, -0.54, -0.08, { rough: 0.3 }, 9); for (let i = 0; i < 3; i++) m.tube([[s * (0.11 + i * 0.05), -0.58, -0.1], [s * (0.1 + i * 0.06), -0.68, -0.13], [s * (0.11 + i * 0.05), -0.74, -0.18]], 0.018, '#f3f5fa', {}, 5, 5); }
  // В левой — карманные часы, которые идут назад.
  const w = r.bone('watch', 'armL', -0.18, -0.86, -0.18); w.drum(0.22, 0.08, '#f2b84b', 0, 0, 0, { ...METAL }, 22); w.drum(0.185, 0.085, '#ffffff', 0, 0, -0.004, { glow: 0.35 }, 22); for (let i = 0; i < 12; i++) w.box(0.014, 0.035, 0.01, 0, INK, Math.sin(i * 0.5236) * 0.155, Math.cos(i * 0.5236) * 0.155, -0.05, { rz: -i * 0.5236 }); w.tube([[0, 0.22, 0], [0.05, 0.3, 0.04], [0, 0.38, 0.08]], 0.012, '#f2b84b', METAL, 6, 5); r.bone('handS', 'watch', 0, 0, -0.056).box(0.024, 0.1, 0.01, 0, INK, 0, 0.045, 0); r.bone('handL', 'watch', 0, 0, -0.062).box(0.016, 0.15, 0.01, 0, RED, 0, 0.07, 0, { glow: 0.6 });
}
class UndoMob extends TechMob<UndoBones> {
  private spin = 0; private readonly sway = new Spring(0, 60, 7); private work = 0; private mark: V3 | null = null; private side = 1;
  constructor(s: LevelScene) { super(s, rigGeo('core-undo', 2.2, undoBuild), { reach: 3.2, block: 13, accent: RED, light: 0.6 }); }
  protected pose(dt: number, t: number, f: MobFrame): void {
    const { b, act, stun: st } = this, cast = act === ACT.SPECIAL ? 1 : 0, shot = act === ACT.WINDUP ? clamp01(this.at / 0.6) : 0; this.work = damp(this.work, cast, 6, dt); this.spin += dt * (0.8 + this.work * 9) * (1 - st * 0.9); const hover = 0.1 + Math.sin(t * 1.7 + this.seed) * 0.05 + this.work * 0.22;
    b.all.scale.setScalar(Math.max(0.001, this.rise)); b.robe.position.y += hover - st * 0.12; b.robe.rotation.set(-this.vz * 0.07 + this.tiltX.x * 0.4 - shot * 0.1, 0, this.sway.update(-this.vx * 0.08, dt) + this.tiltZ.x * 0.4 + st * Math.sin(t * 3) * 0.18);
    for (let i = 0; i < 4; i++) { const h = b[`hem${i}` as 'hem0']; h.rotation.set(Math.sin(t * 3 + i * 1.6) * 0.2 + this.vz * 0.12, 0, Math.cos(t * 2.6 + i) * 0.2 + this.vx * 0.12); h.scale.y = 1 + Math.sin(t * 4 + i * 2) * 0.12; }
    const l = this.look(f, 1.8, 0.7); b.head.rotation.set(l.pitch * 0.7 * (1 - st) + st * 0.3, l.yaw * 0.7 * (1 - st), Math.sin(t * 1.2) * 0.05 + this.laugh * Math.sin(t * 16) * 0.12);
    // Нимб крутится назад: чем ближе отмена, тем быстрее.
    b.halo.rotation.z = this.spin; b.halo.scale.setScalar(1 + this.work * 0.24 + 0.03 * Math.sin(t * 5)); b.handL.rotation.z = this.spin * 1.7; b.handS.rotation.z = this.spin * 0.3;
    b.armL.rotation.set(0.5 + this.work * 1.6 + Math.sin(t * 1.4) * 0.06, 0, -0.12 - this.work * 0.3); b.armR.rotation.set(0.25 + shot * 2 + this.work * 1.9 + Math.sin(t * 1.6 + 1) * 0.06, 0, 0.14 + this.work * 0.4); b.watch.rotation.z = Math.sin(t * 2.1) * 0.2 * (1 - this.work);
    if (cast && this.mark && Math.random() < dt * 26) { const a = Math.random() * 6.28, q = this.mark; this.scene.fx.trail('bolt', P0.set(q[0] + Math.sin(a) * 0.9, q[1] + Math.random() * 2, q[2] + Math.cos(a) * 0.9), 0.1); } if (st > 0.4) this.fizz(b.robe, 0.5, 9, dt);
  }
  protected emote(what: string, p?: V3): void { const at: V3 = p ?? [this.root.position.x, this.root.position.y + 1.4, this.root.position.z]; if (what === 'mark') { this.mark = p ?? null; this.scene.audio.play('charge', { at, vol: 0.7, pitch: 1.6 }); } if (what === 'undone' && p) { this.scene.fx.burst('spawn', P0.set(p[0], p[1] + 1, p[2]), RED); this.scene.audio.play('revive', { at, vol: 0.9, pitch: 0.6 }); this.mark = null; } if (what === 'flinch') this.mark = null; if (what === 'cast') this.scene.audio.play('charge', { at, vol: 0.4, pitch: 1.9 }); }
  protected drop(ix: number): number { this.side = ix < 0 ? -1 : 1; this.junk('paper', this.b.robe, 6, 4); return 2.1; }
  /** Его самого отматывает: закручивается в свою же стрелку. */
  protected fall(_dt: number, t: number, k: number): void { const { b } = this, T = this.dead; this.rig.reset(); b.halo.rotation.z = this.spin + T * T * 22; b.halo.scale.setScalar(1 + k * 0.8); b.robe.rotation.set(Math.sin(t * 20) * 0.1, T * T * 9 * this.side, 0.3 * k); b.robe.position.y += Math.sin(Math.min(1, k * 1.3) * Math.PI) * 0.9; const s = 1 - 0.75 * ease.in(clamp01((k - 0.3) / 0.7)); b.robe.scale.set(s, 1 + k * 0.3, s); b.armL.rotation.x = b.armR.rotation.x = 2.6; b.handL.rotation.z = T * 40; }
}
export const CORE_VIEWS: Record<string, BuildMob> = { 'core:cursor': (s) => new CursorMob(s), 'core:window': (s) => new WindowMob(s), 'core:undo': (s) => new UndoMob(s) };
