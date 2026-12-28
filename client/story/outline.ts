/**
 * Контуры прохождения: враг обведён красным, свой — зелёным, а сквозь стену от своего видна только пунктирная линия по фигуре.
 * Контур — вторая копия той же модели на тех же косточках, раздутая на пару точек экрана. Нутро фигуры вырезает трафарет
 * (стенсил): тело метит в нём свои точки, копия рисуется только мимо них, поэтому линия идёт строго по краю, без складок и рук внутри.
 * Всё лежит в обычной сцене мира: и прямой вывод, и цепочка «высокого» качества рисуют контур одинаково.
 */
import * as THREE from 'three';
import type { World } from '../../shared/sim/world';
import type { Avatar } from '../game/players';
import { EXPOSURE, type Renderer } from '../game/render';
import { damp } from '../gfx/kit';

/** Трафарет: младшие шесть бит — номер моба, чтобы в толпе каждый был обведён отдельно; два старших — по одному на напарника. */
const MOBS = 0x3f, PALS = [0x40, 0x80] as const;
/** Толщина линий в точках макета (как --u в интерфейсе). */
const FOE = 1.65, RAGE = 2.9, PAL = 1.65, GHOST = 2.15;
/** Насколько край линии притянут к глазу, м: иначе её съедал бы пол под ногами. Больше нельзя: линия вылезла бы на того, кто стоит вплотную. Штрихи начинаются глубже, чтобы пол не считался стеной. */
const NEAR = 0.05, NEAR_DASH = 0.22;
/** Длина штриха с просветом: обычная и наименьшая — в точках макета, наибольшая — в метрах тела, чтобы и вдали фигура читалась; и доля самого штриха. */
const DASH = 9.5, SHORT = 5, LONG = 0.24, DUTY = 0.62;
const HULL = 6, MASK = 5, GHOSTS = 990;

/** Одно на все контуры: размер точки макета в координатах экрана и в точках видеокарты, середина экрана; uBend и uSlim — поправки на прозрачность и толщину для «высокого», см. undevelop. */
const view = { uPx: { value: new THREE.Vector2() }, uUnit: { value: 1 }, uHalf: { value: new THREE.Vector2() }, uBend: { value: 1 }, uSlim: { value: 1 } };
/** Точек макета на единицу тангенса: сколько места на экране занимает метр на расстоянии метра. */
let focal = 600;
/** Раз в кадр, до контуров. */
export function lookThrough({ gl, camera: cam, chained }: Renderer): void {
  const { x: w, y: h } = gl.getSize(view.uHalf.value), ratio = gl.getPixelRatio(), u = Math.min(2, Math.max(0.8, Math.min(w / 1280, h / 720)));
  view.uPx.value.set((2 * u) / w, (2 * u) / h); view.uUnit.value = u * ratio; view.uHalf.value.set((w * ratio) / 2, (h * ratio) / 2);
  focal = h / 2 / Math.tan((cam.fov * Math.PI) / 360) / u;
  INKS.forEach((k) => paint[k].copy((chained ? late : plain)[k])); view.uBend.value = chained ? 1.8 : 1; view.uSlim.value = chained ? 0.86 : 1;
}

/** Цвета точь-в-точь эти, без кинематографичной проявки кадра: из-за неё зелёный стал бы болотным. */
const INKS = ['red', 'green', 'yellow'] as const, HEX = { red: '#ff2a26', green: '#40f23a', yellow: '#ffd400' } as const;
const inks = (f: (c: THREE.Color) => THREE.Color) => ({ red: f(new THREE.Color(HEX.red)), green: f(new THREE.Color(HEX.green)), yellow: f(new THREE.Color(HEX.yellow)) });
const plain = inks((x) => x), late = inks(undevelop), paint = inks((x) => x);
/** На «высоком» проявка (ACES) идёт последним проходом по готовому кадру, мимо неё не проскочить: кладём цвет, который она превратит в нужный. Края линий и полупрозрачное там смешиваются до проявки и вышли бы ярче и толще: отсюда uBend и uSlim. */
function undevelop(x: THREE.Color): THREE.Color {
  const into = new THREE.Matrix3().set(0.59719, 0.35458, 0.04823, 0.076, 0.90834, 0.01566, 0.0284, 0.13383, 0.83777).invert(), out = new THREE.Matrix3().set(1.60475, -0.53108, -0.07367, -0.10208, 1.10813, -0.00605, -0.00327, -0.07276, 1.07602).invert();
  const v = new THREE.Vector3(x.r, x.g, x.b).applyMatrix3(out);
  // Обратная к дроби (v² + 0,0246v − 0,00009) / (0,984v² + 0,433v + 0,238).
  const back = (y: number) => { const k = Math.min(0.97, Math.max(0, y)), a = 1 - 0.983729 * k, b = 0.0245786 - 0.432951 * k, c = -0.000090537 - 0.238081 * k; return (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a); };
  v.set(back(v.x), back(v.y), back(v.z)).applyMatrix3(into).multiplyScalar(0.6 / EXPOSURE);
  return x.setRGB(v.x, v.y, v.z);
}

const VERT = /* glsl */`
#include <common>
#include <skinning_pars_vertex>
attribute vec3 aOut;
uniform vec2 uPx; uniform float uUnit, uWide, uNear, uSlim;
#ifdef DASHED
uniform mat3 uFace; varying vec3 vRay; varying vec2 vSide;
#endif
void main() {
  // Косточки уже дают место в мире: сама копия стоит в его начале. Большинство точек держит одна косточка, остальных трёх не читаем.
  mat4 bones = getBoneMatrix(skinIndex.x) * skinWeight.x;
  if (skinWeight.y > 0.) bones += getBoneMatrix(skinIndex.y) * skinWeight.y;
  if (skinWeight.z > 0.) bones += getBoneMatrix(skinIndex.z) * skinWeight.z;
  if (skinWeight.w > 0.) bones += getBoneMatrix(skinIndex.w) * skinWeight.w;
  vec3 place = (bones * vec4(position, 1.)).xyz, outside = mat3(bones) * aOut;
  vec3 at = (viewMatrix * vec4(place, 1.)).xyz, n = mat3(viewMatrix) * outside;
  float size = length(n); n /= max(size, 1e-5);
  gl_Position = projectionMatrix * vec4(at, 1.);
  // Куда на экране смотрит поверхность. Спрятанная деталь сжата в точку: раздуть её значило бы нарисовать кляксу.
  vec2 side = n.xy - at.xy * (n.z / min(at.z, -.01));
  if (uWide > 0. && size > .05) gl_Position.xy += side / max(length(side), .15) * uPx * max(uWide * uSlim, 1.25 / uUnit) * gl_Position.w;
  // К глазу притянут только край, а середина утоплена под само тело: иначе она вылезла бы красным пятном на соседа, который прижался вплотную, или сквозь решётчатое стекло. Метка (uWide = 0) притянута вся.
  float rim = 1. - smoothstep(.4, .8, abs(dot(n, normalize(at))));
  vec4 front = projectionMatrix * vec4(0., 0., min(at.z + (uWide > 0. ? mix(-.03, uNear, rim) : uNear), -.06), 1.);
  gl_Position.z = front.z / front.w * gl_Position.w;
  #ifdef DASHED
  vRay = uFace * (place - cameraPosition);
  vec3 out3 = uFace * (outside / max(size, 1e-5));
  vSide = out3.xy - vRay.xy * (out3.z / max(vRay.z, .05));
  #endif
}`;
const FRAG = /* glsl */`
uniform vec3 uColor;
#ifdef DASHED
uniform float uStep, uTick, uFade, uBend; uniform vec2 uHalf;
varying vec3 vRay; varying vec2 vSide;
#endif
void main() {
  gl_FragColor = vec4(uColor, 1.);
  #ifdef DASHED
  // Штрихи отложены вдоль линии и привязаны к самой фигуре, а не к экрану: при повороте головы они стоят на месте.
  float turn = floor(atan(vSide.y, vSide.x) / .7853982 + .5) * .7853982;
  float d = abs(fract(dot(vRay.xy / vRay.z, vec2(-sin(turn), cos(turn))) / uStep) - .5) * 2.;
  float aim = length(gl_FragCoord.xy - uHalf) / uHalf.y;
  gl_FragColor.a = (1. - smoothstep(${DUTY} - uTick, ${DUTY} + uTick, d)) * mix(.33, 1., smoothstep(.07, .28, aim)) * uFade;
  gl_FragColor.a = pow(gl_FragColor.a, uBend);
  #endif
  #include <colorspace_fragment>
}`;

interface Look { uWide: { value: number }; uNear: { value: number }; uColor: { value: THREE.Color }; uFace: { value: THREE.Matrix3 }; uStep: { value: number }; uTick: { value: number }; uFade: { value: number } }
interface Ink extends THREE.ShaderMaterial { look: Look }
type Kind = 'line' | 'mask' | 'dash';
/** Краски живут до конца страницы: вместе с последней three выбросил бы и собранный шейдер. */
const spare: Record<Kind, Ink[]> = { line: [], mask: [], dash: [] };
function takeInk(kind: Kind): Ink {
  const ready = spare[kind].pop();
  if (ready) return ready;
  const look: Look = { uWide: { value: 0 }, uNear: { value: 0 }, uColor: { value: new THREE.Color() }, uFace: { value: new THREE.Matrix3() }, uStep: { value: 1 }, uTick: { value: 0.1 }, uFade: { value: 1 } };
  const m = new THREE.ShaderMaterial({ uniforms: { ...view, ...look }, vertexShader: VERT, fragmentShader: FRAG, defines: kind === 'dash' ? { DASHED: 1 } : {}, stencilWrite: true, toneMapped: false, transparent: kind === 'dash' }) as Ink;
  m.look = look;
  if (kind === 'mask') { m.colorWrite = m.depthWrite = false; m.stencilZPass = THREE.ReplaceStencilOp; }
  else if (kind === 'line') { m.side = THREE.DoubleSide; m.stencilFunc = THREE.NotEqualStencilFunc; }
  // Точку занимает первый же слой линии, и просветы тоже: иначе следующий слой закрасил бы их своими штрихами.
  else { m.side = THREE.BackSide; m.depthWrite = false; m.depthFunc = THREE.GreaterDepth; m.stencilFunc = THREE.EqualStencilFunc; m.stencilRef = 0; m.stencilZPass = THREE.IncrementStencilOp; }
  return m;
}

// ───────────── форма ─────────────

const outs = new WeakMap<THREE.BufferAttribute | THREE.InterleavedBufferAttribute, THREE.BufferAttribute>();
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), face = new THREE.Vector3();
/** Куда раздувать: направления всех граней, сошедшихся в точке, сведены в одно. С обычными нормалями угловатые мобы порвались бы по рёбрам. */
function outward(g: THREE.BufferGeometry): THREE.BufferAttribute {
  const p = g.getAttribute('position'), ready = outs.get(p);
  if (ready) return ready;
  const n = g.getAttribute('normal'), ix = g.index, at = new Int32Array(p.count), welded = new Map<number, number>(), sum: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const q = (v: number) => Math.round(v * 5000) + 32768, key = q(p.getX(i)) + (q(p.getY(i)) + q(p.getZ(i)) * 65536) * 65536;
    let k = welded.get(key);
    if (k === undefined) { k = welded.size; welded.set(key, k); sum.push(0, 0, 0); }
    at[i] = k;
  }
  const count = ix ? ix.count : p.count, v = [a, b, c], id = [0, 0, 0];
  for (let i = 0; i < count; i += 3) {
    for (let j = 0; j < 3; j++) { id[j] = ix ? ix.getX(i + j) : i + j; v[j].fromBufferAttribute(p, id[j]); }
    face.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a));
    if (face.lengthSq() < 1e-16) continue;
    face.normalize();
    // Грань весит столько, каким углом она смотрит на точку: иначе разбивка ящика на треугольники перекосила бы угол.
    for (let j = 0; j < 3; j++) { const w = e1.subVectors(v[(j + 1) % 3], v[j]).angleTo(e2.subVectors(v[(j + 2) % 3], v[j])), k = at[id[j]] * 3; sum[k] += face.x * w; sum[k + 1] += face.y * w; sum[k + 2] += face.z * w; }
  }
  const out = new Float32Array(p.count * 3);
  // У листа с двумя сторонами направления гасят друг друга: там остаются свои.
  for (let i = 0; i < p.count; i++) { a.fromArray(sum, at[i] * 3); if (a.length() < 0.05) a.fromBufferAttribute(n, i); a.normalize().toArray(out, i * 3); }
  const made = new THREE.BufferAttribute(out, 3);
  outs.set(p, made);
  return made;
}
/** glass — в сетке есть решётчатое стекло: сквозь его дырки видно, что позади, и сама модель метку ставит не везде. */
interface Shape { g: THREE.BufferGeometry; glass: boolean }
const shapes = new WeakMap<THREE.BufferGeometry, Shape>();
/** Сетка контура: те же точки и косточки, что у модели, плюс направления. Точки в памяти видеокарты общие. */
function shapeOf(from: THREE.BufferGeometry): Shape {
  let s = shapes.get(from);
  if (!s) {
    const g = new THREE.BufferGeometry(), surf = from.getAttribute('surf') as THREE.BufferAttribute | undefined;
    for (const name of ['position', 'skinIndex', 'skinWeight']) g.setAttribute(name, from.getAttribute(name));
    g.setAttribute('aOut', outward(from)); g.setIndex(from.index);
    let glass = false;
    if (surf?.itemSize === 3) for (let i = 1; i < surf.array.length && !glass; i += 3) glass = surf.array[i] > 1.5;
    shapes.set(from, s = { g, glass });
  }
  return s;
}

/** Копия тела на его же косточках. Стоит в начале мира сама по себе: тело за стеной не рисуется, а контур — да. */
class Hull extends THREE.SkinnedMesh<THREE.BufferGeometry, Ink> {
  readonly look: Look;
  constructor(readonly body: THREE.SkinnedMesh, private readonly kind: Kind, order: number, shape: THREE.BufferGeometry) {
    super(shape, takeInk(kind));
    this.look = this.material.look; this.renderOrder = order; this.visible = false; this.name = `outline-${kind}`;
    this.bindMode = THREE.DetachedBindMode; this.bind(body.skeleton, new THREE.Matrix4());
    this.matrixAutoUpdate = false; this.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
  }
  /** Границы — как у тела в прошлом кадре, с запасом на его шаг. */
  follow(): void { if (!this.body.boundingSphere) return; this.boundingSphere!.copy(this.body.boundingSphere).applyMatrix4(this.body.matrixWorld).radius += 0.4; }
  free(): void { this.removeFromParent(); spare[this.kind].push(this.material); }
}

/** Любой моб — одно тело с косточками; остальное (рот, дымка, луч прицела) контуру не нужно. */
function bodyOf(root: THREE.Object3D): THREE.SkinnedMesh | null {
  const list = root.getObjectsByProperty('isSkinnedMesh', true) as THREE.SkinnedMesh[];
  return list[0] ?? null;
}

// ───────────── враг ─────────────

let turn = 0;
export class MobOutline {
  /** Кладутся в сцену рядом с моделью. */
  readonly parts: Hull[] = [];
  private readonly line: Hull;
  private readonly body: THREE.Material;
  /** Насколько линия выросла, 0..1, и какой толщины будет взрослой. */
  private k = 0; private wide = FOE;

  private constructor(mesh: THREE.SkinnedMesh) {
    const { g, glass } = shapeOf(mesh.geometry), ref = (turn = (turn % MOBS) + 1);
    this.line = new Hull(mesh, 'line', HULL, g); this.parts.push(this.line);
    this.body = mesh.material as THREE.Material;
    this.line.look.uNear.value = NEAR;
    const ink = this.line.material; ink.stencilRef = ref; ink.stencilFuncMask = ink.stencilWriteMask = MOBS; ink.stencilZPass = THREE.ReplaceStencilOp;
    // Метку ставит само тело, это бесплатно. Дырявому стеклу нужен отдельный проход.
    let mark = this.body;
    if (glass) {
      const mask = new Hull(mesh, 'mask', MASK, g); this.parts.push(mask);
      mark = mask.material; mask.material.depthFunc = THREE.LessEqualDepth; mask.look.uWide.value = 0; mask.look.uNear.value = 0.01;
    } else { mark.stencilWrite = true; mark.stencilZPass = THREE.ReplaceStencilOp; }
    mark.stencilRef = ref; mark.stencilFuncMask = mark.stencilWriteMask = MOBS;
  }
  static of(root: THREE.Object3D): MobOutline | null {
    const mesh = bodyOf(root);
    return mesh && new MobOutline(mesh);
  }

  /** on — враг цел, вылез и на виду; линия вырастает и пропадает за десятую секунды. */
  update(dt: number, on: boolean, rage: boolean, ally: boolean): void {
    if (!on) { this.off(); return; }
    const { look } = this.line;
    this.k = Math.min(1, this.k + dt * 8); this.wide = damp(this.wide, rage && !ally ? RAGE : FOE, 10, dt);
    look.uWide.value = this.k * this.wide; look.uColor.value = ally ? paint.green : paint.red;
    for (const p of this.parts) { p.visible = true; p.follow(); }
  }
  /** Моб распадается на куски или прячется: обводить нечего. */
  off(): void { this.k = 0; for (const p of this.parts) p.visible = false; }
  dispose(): void {
    // Краска технического моба достанется следующему: метку с неё снимаем.
    this.body.stencilWrite = false;
    for (const p of this.parts) p.free();
    this.parts.length = 0;
  }
}

// ───────────── напарник ─────────────

/** Точки тела, по которым видно, что его загораживает стена: вбок от взгляда и ввысь; у лежащего — вдоль тела. */
const STAND = [[0, 0.2], [0, 0.95], [0, 1.65], [0.32, 1.25], [-0.32, 1.25], [0.25, 0.45], [-0.25, 0.45]] as const, LIE = [-0.8, 0, 0.8] as const;
const hips = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), ahead = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

class PalOutline {
  private readonly rig: Avatar['view']['rig'];
  private readonly parts: readonly [mask: Hull, line: Hull, dash: Hull];
  /** До какой секунды он просвечивает: только что возродился. */
  private ghost = 0;
  private peekAt = 0;
  private walledAt = -9;
  private k = 0; private grown = 0; private pace = NaN;

  constructor(readonly av: Avatar, scene: THREE.Scene, readonly bit: number, near: THREE.BufferGeometry) {
    this.rig = av.view.rig;
    const { body } = this.rig.shell, { g } = shapeOf(near), mask = new Hull(body, 'mask', MASK, g), line = new Hull(body, 'line', HULL, g), dash = new Hull(body, 'dash', GHOSTS, g);
    this.parts = [mask, line, dash];
    // Метим всю фигуру, и закрытую стеной тоже: внутри неё не будет ни линий, ни штрихов. Нарисованное тело метит себя само, отдельный проход нужен спрятанному и просвечивающему.
    const own = body.material as THREE.Material;
    for (const m of [own, mask.material]) m.stencilRef = m.stencilFuncMask = m.stencilWriteMask = bit;
    own.stencilWrite = true; own.stencilZPass = own.stencilZFail = THREE.ReplaceStencilOp;
    mask.material.depthFunc = THREE.AlwaysDepth; mask.look.uWide.value = 0;
    line.look.uNear.value = NEAR; dash.look.uNear.value = NEAR_DASH;
    line.material.stencilRef = line.material.stencilFuncMask = bit; line.material.stencilWriteMask = 0; line.material.stencilZPass = THREE.KeepStencilOp;
    dash.material.stencilFuncMask = 0xff;
    scene.add(...this.parts);
  }
  /** Герой сменился: тело уже другое. */
  get stale(): boolean { return this.av.view.rig !== this.rig; }

  update(dt: number, t: number, cam: THREE.PerspectiveCamera, world: World, on: boolean): void {
    const { av, parts: [mask, line, dash] } = this, { shell, joints } = this.rig, hidden = av.behind, down = av.p.downT > 0;
    if (!on || !av.p.alive || !av.ready) { this.k = this.grown = 0; for (const p of this.parts) p.visible = false; return; }
    if (t > this.peekAt) { this.peekAt = t + 0.1; if (hidden || this.walled(world, cam.position, down)) this.walledAt = t; }
    this.k = damp(this.k, t - this.walledAt < 0.3 ? 1 : 0, 14, dt); this.grown = Math.min(1, this.grown + dt * 6);
    // На виду сетка та же, какой сейчас нарисовано само тело; за стеной его не рисуют, и хватает дальней.
    const shape = shapeOf((hidden && shell.far()) || shell.body.geometry).g, breath = down ? 0.5 - 0.5 * Math.cos(t * Math.PI * 2 * 0.9) : 1;
    if (av.p.shieldT > 0) this.ghost = t + 0.5;
    mask.visible = hidden || t < this.ghost; line.visible = !hidden; dash.visible = this.k > 0.03;
    line.look.uWide.value = this.grown * (down ? PAL * (0.9 + 0.6 * breath) : PAL); dash.look.uWide.value = down ? GHOST * (0.8 + 0.6 * breath) : GHOST;
    dash.look.uFade.value = this.k * (down ? 0.75 + 0.25 * breath : 1);
    for (const p of this.parts) { p.geometry = shape; p.look.uColor.value = down ? paint.yellow : paint.green; p.follow(); }
    if (dash.visible) this.anchor(cam, joints.hips.getWorldPosition(hips), dash.look);
  }

  /** Система отсчёта штрихов: смотрим от глаза прямо на друга, куда бы ни была повёрнута голова. Шаг меряем метрами его тела и меняем только вдвое: иначе на ходу штрихи бы ползли. */
  private anchor(cam: THREE.PerspectiveCamera, at: THREE.Vector3, look: Look): void {
    const d = Math.max(0.3, ahead.subVectors(at, cam.position).length());
    ahead.divideScalar(d); right.crossVectors(ahead, UP);
    if (right.lengthSq() < 1e-4) right.set(1, 0, 0); else right.normalize();
    up.crossVectors(right, ahead);
    look.uFace.value.set(right.x, right.y, right.z, up.x, up.y, up.z, ahead.x, ahead.y, ahead.z);
    const point = d / focal, want = Math.log2(Math.max(SHORT * point, Math.min(DASH * point, LONG)));
    if (!(Math.abs(want - this.pace) < 0.65)) this.pace = Math.round(want);
    look.uStep.value = 2 ** this.pace / d; look.uTick.value = 1 / Math.max(2, look.uStep.value * focal * view.uUnit.value);
  }
  private walled(world: World, eye: THREE.Vector3, down: boolean): boolean {
    const f = this.av.frame, blind = (x: number, y: number, z: number) => !world.sees(eye.x, eye.y, eye.z, x, y, z);
    if (down) return LIE.some((k) => blind(f.x - Math.sin(f.yaw) * k, f.y + 0.3, f.z - Math.cos(f.yaw) * k));
    const dx = f.x - eye.x, dz = f.z - eye.z, d = Math.hypot(dx, dz) || 1, low = f.crouch ? 0.7 : 1;
    return STAND.some(([k, y]) => blind(f.x - (dz / d) * k, f.y + y * low, f.z + (dx / d) * k));
  }
  dispose(): void { (this.rig.shell.body.material as THREE.Material).stencilWrite = false; for (const p of this.parts) p.free(); }
}

/** Контуры напарников. */
export class Pals {
  private readonly list = new Map<string, PalOutline>();
  constructor(private readonly scene: THREE.Scene, private readonly world: World) {}

  /** Когда позы готовы. on — подсветка вообще нужна: в пролёте камеры её нет. */
  update(dt: number, t: number, cam: THREE.PerspectiveCamera, all: Iterable<Avatar>, self: string, on: boolean): void {
    let room = 1;
    for (const av of all) {
      if (av.p.id === self) continue;
      let o = this.list.get(av.p.id);
      if (o && (o.stale || o.av !== av)) { this.drop(av.p.id); o = undefined; }
      if (!o) {
        // Направления для сетки героя считаются один раз, но миллисекунд десять: за кадр — не больше одного.
        const near = room > 0 ? av.view.rig.shell.near() : null;
        if (!near) continue;
        room--;
        // Напарников двое. Третий бывает на миг, пока человек сменяет бота: общая метка лишь сольёт два силуэта в один.
        const busy = [...this.list.values()].map((x) => x.bit), bit = PALS.find((x) => !busy.includes(x)) ?? PALS[0];
        this.list.set(av.p.id, o = new PalOutline(av, this.scene, bit, near));
      }
      o.update(dt, t, cam, this.world, on);
    }
  }
  drop(id: string): void { this.list.get(id)?.dispose(); this.list.delete(id); }
  dispose(): void { for (const id of [...this.list.keys()]) this.drop(id); }
}

/** Чем обводят напарников, на теле любого моба: видеокарта соберёт эти шейдеры под экраном загрузки. Вернёт и то, как их убрать. */
export function outlineSamples(root: THREE.Object3D): { parts: THREE.Object3D[]; free(): void } {
  const mesh = bodyOf(root), parts = mesh ? (['mask', 'line', 'dash'] as const).map((kind) => new Hull(mesh, kind, HULL, shapeOf(mesh.geometry).g)) : [];
  return { parts, free: () => parts.forEach((p) => p.free()) };
}
