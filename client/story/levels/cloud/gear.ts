/** Свои механизмы облака: платный доступ, пролом в туче, занавес из молний, засовы подписок, облака-батуты, падающие острова, гарпуны. */
import * as THREE from 'three';
import type { LevelClient } from '../../contracts';
import { Spring, canvasTexture, clamp01, damp } from '../../../gfx/kit';
import { piece } from '../../../world/props/factoryKit';
import * as F from '../../../world/props/forms';
import { block, icon, text } from '../../../world/props/paint';
import { SLAB, isleOf } from '../../../../shared/story/levels/cloud/isles';
import { LOCKS } from '../../../../shared/story/levels/cloud/spots';
import { AIR, NOISE, flash } from './air';
import { cloudIcon, paving, tag } from './art';
import { collar, isleMesh } from './isles';
import { jetpack } from './props/front';
import { C, Z90, X90, ball, bar, cone, fluff, gloss, halo, hoop, metal, raw, rod } from './props/kit';
import { puffCloud } from './puffs';

type Make = NonNullable<LevelClient['machines']>[string];
const none: Make = () => ({ root: new THREE.Group() });
const wants = (k: number) => k > 0.02 && k < 0.999;
export const film = (o: THREE.ShaderMaterialParameters) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, ...o });
export const FLAT = 'varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';

/** Стена «Платный доступ»: издали еле мерцает, вблизи — соты с ценником. */
const paywall: Make = () => {
  const root = new THREE.Group(), on = { value: 1 }, map = canvasTexture(1024, 512, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#ffd27a'; g.lineWidth = 6; g.strokeRect(20, 20, w - 40, h - 40); block(g, ['ПЛАТНЫЙ ДОСТУП'], 60, 40, w - 120, 190, { color: '#fff3dc' }); text(g, 'небо · 2 990 ₽ в месяц · первый вдох бесплатно', w / 2, 300, { size: 46, color: '#ffd27a', max: w - 120 }); text(g, 'или найдите крестик', w / 2, 400, { size: 40, color: '#ff9a8a', max: w - 120 }); });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const m = film({ uniforms: { ...AIR, uOn: on, uMap: { value: map } }, vertexShader: FLAT, fragmentShader: /* glsl */`uniform float uT, uOn; uniform sampler2D uMap; varying vec2 vU; varying vec3 vW; ${NOISE}
    float hex(vec2 p){ p *= vec2(1.1547, 1.); p.x += mod(floor(p.y), 2.) * .5; p = abs(fract(p) - .5); return abs(max(p.x * 1.5 + p.y, p.y * 2.) - 1.); }
    void main(){ float d = distance(vW, cameraPosition), near = smoothstep(24., 5., d), far = smoothstep(80., 20., d) * .10; float e = smoothstep(.06, .0, hex(vW.xy * .8)); float wave = .5 + .5 * sin(vW.y * .7 - uT * 2. + sin(vW.x * .3));
      vec4 t = texture2D(uMap, vec2(vW.x / 14., (vW.y - 10.) / 7.)); float gone = smoothstep(uOn - .12, uOn + .02, fbm(vW.xy * .25) * .9 + .05); if (uOn < .999 && gone > .98) discard;
      vec3 c = mix(vec3(1., .42, .30), vec3(1., .78, .36), wave); float a = (far + near * .34) * (.35 + e * 1.1 + wave * .25); c = mix(c, t.rgb, t.a * near); a = max(a, t.a * near * .85); a *= 1. - gone * .9; c += gone * step(uOn, .999) * vec3(1.4, .9, .3);
      gl_FragColor = vec4(c, clamp(a, 0., 1.) * smoothstep(.0, .02, uOn));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(116, 62), m); o.position.y = 30 + 14; o.renderOrder = 9; root.add(o);
  return { root, update(dt, _t, k) { on.value = damp(on.value, 1 - k, 1.6, dt); if (k > 0.5 && on.value < 0.03) on.value = 0; o.visible = on.value > 0.001; } };
};

/** Воронка в стене тучи: закрыта клубящейся тьмой; маяки прожигают её от середины. */
const front: Make = () => {
  const root = new THREE.Group(), open = { value: 0 };
  const m = film({ uniforms: { ...AIR, uOpen: open }, vertexShader: FLAT, fragmentShader: /* glsl */`uniform float uT, uOpen, uFlash; varying vec2 vU; ${NOISE}
    void main(){ vec2 p = (vU - .5) * 2.; float r = length(p), a = atan(p.y, p.x); float sw = a * 1.4 + r * 3.4 - uT * .5; float n = fbm(vec2(cos(sw), sin(sw)) * (1.4 + r * 2.) + vec2(uT * .06, r * 3.)), b = fbm(p * 5. + vec2(-uT * .1, uT * .07));
      float edge = r + (n - .5) * .5, hole = smoothstep(uOpen * 1.15 - .22, uOpen * 1.15 + .06, edge); if (hole * smoothstep(1.02, .9, r) < .01) discard;
      vec3 c = mix(vec3(.018, .016, .06), vec3(.13, .10, .27), n * .8 + b * .4); float vein = smoothstep(.035, .0, abs(n - .5)) * step(.62, vn(vec2(uT * 2.3, 1.))); c += vec3(.35, .42, 1.2) * vein + uFlash * vec3(.3, .35, .7) * b;
      c += vec3(1.6, .85, .32) * smoothstep(.22, .0, abs(edge - uOpen * 1.15)) * step(.02, uOpen) * step(uOpen, .97);
      gl_FragColor = vec4(c, hole * smoothstep(1.02, .82, r + (b - .5) * .2) * mix(1., .5, step(.98, uOpen)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  for (const [z, s] of [[0.4, 36], [-1.6, 34]] as const) { const o = new THREE.Mesh(new THREE.PlaneGeometry(s, s), m); o.position.set(0, 48.5, z); o.renderOrder = 6; root.add(o); }
  return { root, update(dt, _t, k) { open.value = damp(open.value, k * 0.985, 0.9, dt); } };
};

/** Рваные вертикальные разряды: общий шейдер занавеса и столбов. n — сколько жил. */
export const BOLTS = (n: number) => /* glsl */`
float jag(float y, float s, float t){ float k = floor(t * 14.); return (vn(vec2(y * 1.3 + s * 17., k + s)) - .5) * .9 + (vn(vec2(y * 4.1 + s * 5., k * 1.7)) - .5) * .42 + (vn(vec2(y * 11. + s, k * 2.3)) - .5) * .14; }
float strands(vec2 p, float w, float t){ float s = 0.; for (int i = 0; i < ${n}; i++) { float f = float(i); float x = ${n > 1 ? `(f + .5) / ${n}. * w - w * .5` : '0.'} + jag(p.y, f + 1., t) * ${n > 1 ? '1.1' : 'w'}; float d = abs(p.x - x), on = .55 + .45 * step(.3, vn(vec2(floor(t * 11.) + f * 3., f))); s += (smoothstep(.09, .0, d) * 2.4 + .055 / (d + .05)) * on; } return s; }`;
const arc: Make = ({ scene, id }) => {
  const root = new THREE.Group(), on = { value: 1 }, W = 13.4, H = 7.2;
  const m = film({ blending: THREE.AdditiveBlending, uniforms: { ...AIR, uOn: on }, vertexShader: FLAT, fragmentShader: `uniform float uT, uOn; varying vec2 vU; ${NOISE} ${BOLTS(7)} void main(){ vec2 p = vec2((vU.x - .5) * ${W}, vU.y * ${H}); float s = strands(p, ${W}, uT); float e = smoothstep(0., .06, vU.y) * smoothstep(1., .8, vU.y); vec3 c = vec3(.32, .42, 1.25) * s + vec3(.8, .85, 1.) * max(0., s - 1.4) * .7 + vec3(.10, .12, .4) * (.6 + .4 * sin(p.y * 3. - uT * 9.)); gl_FragColor = vec4(c * uOn * e * .62, 1.); }` });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(W, H), m); o.position.y = H / 2; o.renderOrder = 9; root.add(o);
  for (const s of [-1, 1]) { const p = piece(root, 'cloudCoil', 6, (b) => { b.cyl(0.42, 0.55, 0.6, C.slateD, 0, 0.3, 0, { seg: 14, c: 0.05 }); for (let i = 0; i < 9; i++) b.add(hoop(0.3 - i * 0.012, 0.055, 20), i % 2 ? '#d98a5c' : C.gold, 0, 0.75 + i * 0.3, 0, metal); rod(b, 0.16, 0.2, 3, C.slate, 0, 2, 0, { seg: 10 }); b.add(ball(0.5, 18), C.gold, 0, 3.8, 0, metal); b.lamp(hoop(0.52, 0.03, 26), C.volt, 4, 0, 3.8, 0); }, 0.7); p.position.x = s * 6.5; p.scale.setScalar(1.05); }
  return { root, update(dt, t, k) { on.value = damp(on.value, k > 0.5 ? 0.05 : 1, 9, dt); m.uniforms.uOn = on; if (on.value > 0.5 && Math.random() < dt * 1.2) flash(0.25); if (on.value > 0.5) scene.audio.loop('machine', `arc:${id}`, { at: [root.position.x, root.position.y + 2, root.position.z], vol: 0.4, pitch: 1.8 + Math.sin(t * 7) * 0.1 }); } };
};

const LOCK_ART = [['#4fc3ff', 'БАЗОВЫЙ', '990 ₽ · дышать через раз'], ['#ffb13a', 'ПРЕМИУМ', '4 990 ₽ · дышать с рекламой'], ['#ff5f7a', 'УЛЬТРА', 'всё, что есть · дышать за двоих']] as const;
/** Засов подписки: лазерная решётка с ценником; отменили — решётка гаснет, ценник рвётся пополам. */
const lock: Make = ({ id }) => {
  const n = LOCKS.findIndex((l) => l.id === id), [c, name, price] = LOCK_ART[n], root = new THREE.Group(), on = { value: 1 }, col = new THREE.Color(c), W = 3.6, H = 3.3;
  const m = film({ blending: THREE.AdditiveBlending, uniforms: { ...AIR, uOn: on, uC: { value: col } }, vertexShader: FLAT, fragmentShader: `uniform float uT, uOn; uniform vec3 uC; varying vec2 vU; void main(){ float y = vU.y * ${H.toFixed(1)}, l = abs(fract(y * 2.6 + .25) - .5) / 2.6; float s = smoothstep(.035, .0, l) * 2.6 + .012 / (l + .012); s *= .8 + .2 * sin(uT * 30. + floor(y * 2.6) * 2.); gl_FragColor = vec4(uC * s * uOn * step(abs(vU.y - .5), .5 * uOn + .001) * .8, 1.); }` });
  const bars = new THREE.Mesh(new THREE.PlaneGeometry(W, H), m); bars.position.y = H / 2; bars.renderOrder = 8; root.add(bars);
  const map = canvasTexture(512, 300, (g, w, h) => { g.fillStyle = '#fff6ea'; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 26); g.fill(); g.strokeStyle = c; g.lineWidth = 14; g.stroke(); icon(g, 74, 80, 46, cloudIcon(c)); text(g, name, 300, 82, { size: 78, color: '#2a2350', max: 340 }); text(g, price, w / 2, 168, { size: 34, color: '#8a5520', max: w - 60 }); g.fillStyle = '#d0453a'; g.fillRect(60, 204, w - 120, 62); text(g, 'ПРОДЛЕНО АВТОМАТИЧЕСКИ', w / 2, 236, { size: 32, max: w - 150 }); });
  const halves = [-1, 1].map((s) => { const g = new THREE.PlaneGeometry(0.85, 1), uv = g.getAttribute('uv'); for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) + (s > 0 ? 1 : 0)) / 2); const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, transparent: true })); o.position.set(s * 0.425, 2.05 - n * 0.62, 0.05); root.add(o); return o; });
  let gone = 0;
  return { root, update(dt, t, k) {
    on.value = damp(on.value, 1 - k, 5, dt); bars.visible = on.value > 0.01; gone = k > 0.5 ? gone + dt : 0;
    halves.forEach((o, i) => { const s = i ? 1 : -1, q = gone; o.position.set(s * (0.425 + q * 1.2), 2.05 - n * 0.62 + (q ? q * 1.4 - 5 * q * q : Math.sin(t * 1.6 + n) * 0.02), 0.05 + q); o.rotation.set(q * 3, q * 2 * s, s * q * 2.4); o.visible = q < 1.4; });
  } };
};

const DOT = new THREE.MeshBasicMaterial({ color: '#ffe9cf' });
/** Облако-батут: пухлая подушка с рожицей; над ним цепочка облачков показывает, куда бросит. */
const puff: Make = ({ scene, id }) => {
  const root = new THREE.Group(), pad = scene.world.pads.find((p) => p.def.id === id)!, { def, v, t: fly } = pad, yaw = Math.atan2(-(def.to[0] - def.x), -(def.to[2] - def.z));
  const body = piece(root, 'cloudPad', 1, (b) => {
    fluff(b, 1.35, 0, -0.18, 0, 0, C.cloud, 0, 0.34); fluff(b, 0.62, 0.9, -0.12, 0.42, 1, C.blush, 1, 0.5); fluff(b, 0.6, -0.95, -0.12, 0.2, 0, C.blush, 2, 0.5); fluff(b, 0.55, 0.1, -0.12, 0.9, 1, C.cloud, 3, 0.5);
    b.add(hoop(0.98, 0.07, 36), C.gold, 0, 0.07, 0, metal); for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; b.lamp(F.box(0.09, 0.03, 0.09, 0.01), i % 2 ? C.aqua : C.sun, 2.6, Math.cos(a) * 0.98, 0.14, Math.sin(a) * 0.98); }
    b.puff(1.62, 0.24, 1.62, '#ffe6da', 0, 0.02, 0, { p: 2.6, seg: 5, f: 'soft' }); for (const s of [-1, 1]) for (const z of [0, 0.36]) b.box(0.52, 0.03, 0.13, C.coral, s * 0.17, 0.15, -0.12 + z, { c: 0.01, r: [0, -s * 0.7, 0] });
  }, 0.75);
  body.rotation.y = yaw;
  const dots = new THREE.InstancedMesh(F.puff(0.22, 0.17, 0.22, 2.2, 3), DOT, 11), sp = new Spring(1, 160, 7), at = new THREE.Matrix4(); dots.frustumCulled = false; root.add(dots);
  let last = 1;
  return { root, update(dt, t, k) {
    if (k > 0.5 && last <= 0.5) sp.kick(8); last = k;
    const y = sp.update(0.35 + 0.65 * k + Math.sin(t * 2.4) * 0.03 * k, dt); body.scale.set(1 + (1 - y) * 0.14, Math.max(0.2, y), 1 + (1 - y) * 0.14);
    dots.visible = k > 0.5; for (let i = 0; i < dots.count; i++) { const s = ((i + (t * 0.9) % 1) / dots.count) * fly, q = 0.5 + 0.9 * Math.sin(Math.PI * clamp01(s / fly)); dots.setMatrixAt(i, at.makeScale(q, q, q).setPosition(v[0] * s, 0.2 + v[1] * s - 8.5 * s * s, v[2] * s)); } dots.instanceMatrix.needsUpdate = true;
  } };
};

/** Остров, который кит снесёт: рывок, крен и кувырком под облака. */
const isle: Make = ({ id, scene }) => {
  const root = new THREE.Group(), body = new THREE.Group(), i = isleOf(id.slice(5)), g = isleMesh(i), m = paving(), local = { ...i, x: 0, y: 0, z: 0 };
  for (const [geo, mat] of [[g.top, m.top], [g.side, m.side]] as const) { const o = new THREE.Mesh(geo, mat); o.receiveShadow = true; body.add(o); }
  body.add(puffCloud(collar(local, 40 + i.x), [])); for (const p of body.children) p.matrixAutoUpdate = true;
  const deco = piece(body, 'cloudDoomed', 3, (b) => { b.cyl(0.05, 0.06, 2.6, C.gold, 0, 1.3, 0, { seg: 8, ...metal }); b.box(1.5, 0.8, 0.08, C.navy, 0, 2.2, 0, { c: 0.04 }); b.box(1.56, 0.08, 0.12, C.gold, 0, 2.62, 0, { c: 0.01, ...metal }); for (const s of [-1, 1]) tag(b, 'sticker0', 1.1, 0, 2.2, s * 0.05, [0, s > 0 ? 0 : Math.PI, 0]); fluff(b, 0.4, 0, 0, 0, 0); }, 0.7); deco.position.set(0, 0, 2.6);
  body.position.y = SLAB; root.add(body);
  let gone = 0, was = -1;
  return { root, update(dt, t, k) {
    if (was < 0 && k > 0.99) gone = 99; was = k; if (k < 0.02) { gone = 0; body.visible = true; body.position.set(0, SLAB + Math.sin(t * 0.8 + i.x) * 0.0, 0); body.rotation.set(0, 0, 0); return; }
    if (!gone) scene.shake([i.x, i.y, i.z], 1); gone += dt; const f = Math.max(0, gone - 0.12), s = Math.sign(i.x);
    body.position.set(s * f * 3, SLAB - 1.6 * Math.min(1, gone * 6) - 7.5 * f * f, f * 1.2); body.rotation.set(f * 0.5, f * 0.2, -s * (0.16 * Math.min(1, gone * 6) + f * 0.75)); body.visible = gone < 3.4;
  } };
};

/** Молния по расписанию: сперва кольцо наливается и трещит, потом удар от тучи до камня. */
const strikeOf = (sky: number): Make => ({ id, scene }) => {
  const h = scene.world.hazards.find((q) => q.def.id === id)!.def, half = h.box[3], root = new THREE.Group(), k = { value: 0 }, hit = { value: 0 }, W = 5, tall = sky, down = sky > 20 ? 10 : 0;
  const m = film({ blending: THREE.AdditiveBlending, uniforms: { ...AIR, uK: k, uHit: hit }, vertexShader: FLAT, fragmentShader: `uniform float uT, uK, uHit; varying vec2 vU; ${NOISE} ${BOLTS(1)} void main(){ vec2 p = vec2((vU.x - .5) * ${W}.0, vU.y * ${tall.toFixed(1)}); float s = strands(p, .9, uT), e = smoothstep(1., .7, vU.y) * smoothstep(0., .02, vU.y); float pre = uK * step(.55, vn(vec2(uT * 9., 2.))) * .35; vec3 c = vec3(.35, .45, 1.3) * s * (pre + uHit * 1.6) + vec3(1., 1., 1.1) * max(0., s - 1.2) * uHit * 1.8; gl_FragColor = vec4(c * e, 1.); }` });
  const bolts = [0, Math.PI / 2].map((a) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(W, tall), m); o.position.y = tall / 2 - down; o.rotation.y = a; o.renderOrder = 10; root.add(o); return o; });
  const ring = film({ blending: THREE.AdditiveBlending, uniforms: { ...AIR, uK: k, uHit: hit }, vertexShader: FLAT, fragmentShader: `uniform float uT, uK, uHit; varying vec2 vU; ${NOISE} void main(){ vec2 p = (vU - .5) * 2.; float r = length(p), a = atan(p.y, p.x); if (r > 1.) discard; float edge = smoothstep(.10, .0, abs(r - .93)), fill = smoothstep(uK, uK - .08, r) * .3, z = vn(vec2(a * 3. + floor(uT * 12.), r * 6.)), sp = smoothstep(.75, .9, z) * uK; vec3 c = mix(vec3(.4, .5, 1.3), vec3(1.3, .5, .4), uK) * (edge * (.25 + uK) + fill * uK + sp) + vec3(1.4, 1.5, 2.) * uHit * (1. - r); gl_FragColor = vec4(c, 1.); }` });
  if (sky < 20) { const o = new THREE.Mesh(new THREE.PlaneGeometry(half * 2.1, half * 2.1).rotateX(-Math.PI / 2), ring); o.position.y = 0.03; o.renderOrder = 5; root.add(o); }
  const at = new THREE.Vector3(); let was = 0;
  return { root, update(dt, _t, q) {
    // Снаружи тучи этих молний не видно: не рисуем.
    root.visible = AIR.uStorm.value > 0.6 || scene.world.switched.get('front') === true; k.value = q > 0.9 ? 1 : q * 2; hit.value = q > 0.9 ? 1 : Math.max(0, hit.value - dt * 5); for (const o of bolts) o.visible = q > 0.02 || hit.value > 0.01;
    if (q > 0.9 && was <= 0.9) { root.getWorldPosition(at); const far = AIR.uStorm.value > 0.3 ? 1 : 0.3; flash(far * 0.8); scene.audio.play('shock', { at: [at.x, at.y + 1, at.z], vol: 0.9, pitch: 0.8 + Math.random() * 0.3 }); if (sky < 20) scene.fx.explosion('bolt', [at.x, at.y + 0.1, at.z], [0, 1, 0]); }
    was = q;
  } };
};

/** Воздух, который кит втягивает: белые штрихи к пасти. */
/** Ветер: редкие длинные нити вдоль потока. Сквозь них видно, куда летишь, а гуще они у самого глаза не становятся. */
const breeze: Make = ({ id, scene }) => {
  const f = scene.world.flows.find((q) => q.id === id)!, S = new THREE.Vector3(f.max[0] - f.min[0], f.max[1] - f.min[1], f.max[2] - f.min[2]), dir = new THREE.Vector3(...f.v).normalize(), long = Math.abs(dir.x) * S.x + Math.abs(dir.y) * S.y + Math.abs(dir.z) * S.z, n = Math.min(170, Math.round(S.x * S.y * S.z / 45)), root = new THREE.Group(), on = { value: 0 };
  const m = film({ blending: THREE.AdditiveBlending, uniforms: { ...AIR, uOn: on, uD: { value: dir }, uS: { value: S } }, vertexShader: `uniform float uT; uniform vec3 uD, uS; varying float vA; varying float vE; void main(){ float i = float(gl_InstanceID), a = fract(sin(i * 12.99) * 4375.8), b = fract(sin(i * 78.2) * 1433.7), c = fract(sin(i * 37.7) * 9431.1); float k = fract(c + uT * (.62 + a * .4) * ${(15 / long).toFixed(3)}); vec3 p = (vec3(a, b, fract(a * 7.3 + b * 3.1)) - .5) * uS; p += uD * ((k - .5) * ${long.toFixed(1)} - dot(p, uD)); p.y += sin(k * 5. + i) * .35 + uS.y * .5; vec4 q = modelMatrix * vec4(p, 1.); vec3 t = cameraPosition - q.xyz; float near = length(t); vec3 s = normalize(cross(uD, t)); q.xyz += s * position.x + uD * position.z; vE = position.z / 2.; vA = smoothstep(0., .15, k) * smoothstep(1., .85, k) * smoothstep(1.5, 5., near); gl_Position = projectionMatrix * viewMatrix * q; }`, fragmentShader: 'uniform float uOn; varying float vA; varying float vE; void main(){ gl_FragColor = vec4(vec3(.72, .84, 1.) * vA * uOn * .55 * (1. - vE * vE), 1.); }' });
  const o = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.05, 4).rotateX(-Math.PI / 2), m, n); o.frustumCulled = false; o.renderOrder = 9; root.add(o);
  return { root, update(dt, _t, k) { on.value = damp(on.value, k, 5, dt); o.visible = on.value > 0.02; } };
};
const gulp: Make = ({ id, scene }) => {
  const f = scene.world.flows.find((q) => q.id === id)!, w = f.max[0] - f.min[0], h = f.max[1] - f.min[1], d = f.max[2] - f.min[2], n = 150, root = new THREE.Group(), on = { value: 0 }, g = new THREE.PlaneGeometry(0.07, 3.2).rotateX(-Math.PI / 2);
  const m = film({ blending: THREE.AdditiveBlending, uniforms: { ...AIR, uOn: on }, vertexShader: `uniform float uT; varying float vA; void main(){ float i = float(gl_InstanceID), a = fract(sin(i * 12.99) * 4375.8), b = fract(sin(i * 78.2) * 1433.7), c = fract(sin(i * 37.7) * 9431.1); float k = fract(c - uT * (.55 + a * .5)); float z = (k - .5) * ${d.toFixed(1)}, pull = smoothstep(.75, 0., k); vec3 p = vec3(mix((a - .5) * ${w.toFixed(1)}, 0., pull * .85), mix(b * ${h.toFixed(1)}, 8., pull * .7), z); vA = smoothstep(1., .85, k) * smoothstep(0., .12, k); vec4 q = modelMatrix * vec4(p, 1.); vec3 t = cameraPosition - q.xyz; vec3 s = normalize(cross(vec3(0., 0., 1.), t)); q.xyz += s * position.x * (1. + pull) + vec3(0., 0., position.z); gl_Position = projectionMatrix * viewMatrix * q; }`, fragmentShader: 'uniform float uOn; varying float vA; void main(){ gl_FragColor = vec4(vec3(1., .86, .74) * vA * uOn * .8, 1.); }' });
  const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; o.renderOrder = 9; root.add(o);
  return { root, update(dt, _t, k) { on.value = damp(on.value, k, 4, dt); o.visible = on.value > 0.02; } };
};

/** Стойка с ранцем: наденьте — и она опустеет. */
const pack: Make = () => {
  const root = new THREE.Group(); piece(root, 'cloudPackStand', 1.2, (b) => { b.cyl(0.5, 0.6, 0.2, C.shade, 0, 0.1, 0, { seg: 24, c: 0.04 }); b.cyl(0.36, 0.42, 0.7, C.marble, 0, 0.55, 0, { seg: 20 }); b.add(hoop(0.4, 0.035, 24), C.gold, 0, 0.84, 0, metal); b.cyl(0.46, 0.4, 0.1, C.navy, 0, 0.92, 0, { seg: 24, c: 0.03 }); b.lamp(hoop(0.34, 0.025, 24), C.aqua, 3, 0, 0.98, 0); });
  const jet = piece(root, 'cloudPackShow', 1, (b) => jetpack(b, 0, 0, 0), 1), ring = piece(root, 'cloudPackRing', 1, (b) => { b.lamp(hoop(0.62, 0.02, 32), C.sun, 3, 0, 0, 0); }, 1);
  return { root, update(_dt, t, k) { jet.position.y = 1.5 + Math.sin(t * 2) * 0.06; jet.rotation.y = t * 0.9; jet.scale.setScalar(1.25); jet.visible = k < 0.999; ring.visible = wants(k); ring.position.y = 1.2 + 0.5 * (0.5 + 0.5 * Math.sin(t * 2.6)); } };
};

/** Курсор-исполин: пока держат E, он ползёт к крестику на рекламе и наконец в него попадает. */
const cross: Make = ({ scene }) => {
  const root = new THREE.Group(); piece(root, 'cloudMouse', 1, (b) => { b.puff(0.72, 0.34, 1.05, C.marble, 0, 0.18, 0, { p: 2.8, seg: 5, f: 'gloss' }); raw(b, 0.02, 0.14, 0.5, C.ink, 0, 0.3, -0.24); b.cyl(0.07, 0.07, 0.08, C.coral, 0, 0.36, -0.22, { r: Z90, seg: 14 }); b.box(1.5, 0.06, 1.5, C.navy, 0, 0.03, 0, { c: 0.02 }); b.lamp(hoop(0.66, 0.02, 30), C.aqua, 2.4, 0, 0.07, 0); b.tube([[0, 0.2, -0.5], [0.1, 0.1, -0.8], [0.5, 0.05, -0.9], [0.7, 0.05, -1]], 0.03, C.ink, { seg: 12, rad: 5 }); });
  const cur = piece(root, 'cloudCursor', 1, (b) => { b.add(F.form('clCursor', () => { const s = new THREE.Shape(([[0, 0], [0, -1.0], [0.24, -0.78], [0.4, -1.14], [0.56, -1.07], [0.4, -0.72], [0.72, -0.7]] as const).map(([x, y]) => new THREE.Vector2(x, y))); return new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }); }), '#ffffff', 0, 0, 0, gloss); b.add(F.form('clCursorB', () => { const s = new THREE.Shape(([[-0.05, 0.1], [-0.05, -1.13], [0.21, -0.9], [0.36, -1.26], [0.68, -1.12], [0.52, -0.78], [0.86, -0.75]] as const).map(([x, y]) => new THREE.Vector2(x, y))); return new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false }); }), C.ink, 0, 0, -0.02); }, 1);
  let q = 0, ok = 0;
  return { root, update(dt, t, k) {
    const h = k > 0.999 ? 1 : clamp01((k - 0.1) / 0.9); q = damp(q, h, 5, dt); if (h === 1 && ok < 1) { ok = 1; scene.audio.play('useTick', { vol: 0.8, pitch: 1.6 }); } if (h < 0.5) ok = 0;
    // Рука дрожит: крестик всего один пиксель.
    const j = q * (1 - q) * 0.5; cur.position.set(0.5 + 1.82 * q + Math.sin(t * 7) * j, 1.7 + 2.42 * q + Math.sin(t * 9.3) * j, 0.1 - 0.72 * q); cur.scale.setScalar(0.8 + 0.12 * Math.sin(t * 4) * (wants(k) ? 1 : 0)); cur.visible = k > 0.02 && !(k > 0.999 && (t * 3) % 2 > 1);
  } };
};

/** Линза маяка: её же несут в руках. */
const lens: Make = () => { const root = new THREE.Group(); const o = piece(root, 'cloudLens', 1, (b) => { b.add(halo(0.36, 0.05, 30), C.gold, 0, 0.44, 0, metal); b.cyl(0.33, 0.33, 0.1, C.sky, 0, 0.44, 0, { r: X90, seg: 28, f: 'gloss' }); for (const r of [0.26, 0.18, 0.1]) b.lamp(halo(r, 0.014, 26), '#fff2c8', 2.2, 0, 0.44, 0.055); b.lamp(ball(0.06, 10), C.sun, 3.5, 0, 0.44, 0.04); b.box(0.5, 0.08, 0.2, C.gold, 0, 0.04, 0, { c: 0.02, ...metal }); for (const s of [-1, 1]) b.tube([[s * 0.22, 0.06, 0], [s * 0.4, 0.2, 0], [s * 0.42, 0.44, 0]], 0.03, C.gold, { seg: 8, rad: 6, ...metal }); }, 1); return { root, update(_dt, t) { o.rotation.y = Math.sin(t * 1.4) * 0.3; } }; };
const lensBase: Make = () => { const root = new THREE.Group(); piece(root, 'cloudLensBase', 1, (b) => { b.cyl(0.55, 0.66, 0.24, C.shade, 0, 0.12, 0, { seg: 24, c: 0.04 }); b.cyl(0.28, 0.4, 0.62, C.marble, 0, 0.52, 0, { seg: 18 }); b.add(hoop(0.34, 0.035, 22), C.gold, 0, 0.8, 0, metal); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; b.tube([[Math.cos(a) * 0.2, 0.8, Math.sin(a) * 0.2], [Math.cos(a) * 0.5, 0.96, Math.sin(a) * 0.5], [Math.cos(a) * 0.46, 1.24, Math.sin(a) * 0.46]], 0.04, C.gold, { seg: 8, rad: 6, ...metal }); } bar(b, 0.3, 0.05, 0.02, C.aqua, 3, 0, 0.52, 0.34); });
  const put = lens({ id: 'lensBase', kind: 'use', scene: null as never }).root, call = piece(root, 'cloudLensCall', 1, (b) => { b.lamp(halo(0.36, 0.02, 28), C.sun, 3, 0, 0, 0); }, 1); put.position.y = 0.84; put.scale.setScalar(1.15); root.add(put);
  return { root, update(_dt, t, k) { put.visible = k > 0.999; put.rotation.y = t * 1.5; call.visible = wants(k); call.position.y = 1.35 + Math.sin(t * 2.4) * 0.05; call.rotation.y = t; } }; };

/** Гарпун на вертлюге: маховик крутится, пока наводят; выстрелил — копья нет, трос натянут. */
const harpoon: Make = ({ scene, id }) => {
  const root = new THREE.Group(); piece(root, 'cloudHarpoonBase', 1.4, (b) => { b.cyl(1.0, 1.12, 0.22, C.shade, 0, 0.11, 0, { seg: 28, c: 0.04 }); b.add(hoop(1.02, 0.04, 32), C.gold, 0, 0.22, 0, metal); b.cyl(0.42, 0.62, 0.7, C.navy, 0, 0.56, 0, { seg: 18, c: 0.05 }); b.add(hoop(0.5, 0.05, 22), C.gold, 0, 0.88, 0, metal); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; b.puff(0.14, 0.1, 0.14, C.gold, Math.cos(a) * 0.86, 0.24, Math.sin(a) * 0.86, { p: 2, seg: 2, f: 'metal' }); } });
  const gun = piece(root, 'cloudHarpoonGun', 1.4, (b) => { for (const s of [-1, 1]) { b.box(0.12, 0.62, 0.5, C.gold, s * 0.36, 0.1, 0, { c: 0.04, ...metal }); b.cyl(0.13, 0.13, 0.16, C.coral, s * 0.42, 0.28, 0, { r: Z90, seg: 14 }); } b.box(0.5, 0.36, 1.7, C.red, 0, 0.3, -0.1, { c: 0.08, ...gloss }); b.box(0.54, 0.08, 1.74, C.gold, 0, 0.48, -0.1, { c: 0.02, ...metal }); b.cyl(0.16, 0.2, 1.2, C.steel, 0, 0.3, -1.3, { r: X90, seg: 16, ...metal }); b.add(halo(0.2, 0.045, 18), C.gold, 0, 0.3, -1.88, metal); tag(b, 'winch', 1.1, -0.256, 0.3, -0.1, [0, -Math.PI / 2, 0]); tag(b, 'winch', 1.1, 0.256, 0.3, -0.1, [0, Math.PI / 2, 0]); b.box(0.08, 0.3, 0.5, C.navy, 0, 0.62, 0.62, { c: 0.02 }); b.lamp(halo(0.12, 0.02, 18), C.red, 3, 0, 0.86, 0.6); b.cyl(0.3, 0.3, 0.34, C.wood, 0, 0.02, 0.5, { r: Z90, seg: 18 }); for (let i = 0; i < 5; i++) b.add(halo(0.32, 0.025, 20), '#e8d8b8', -0.13 + i * 0.065, 0.02, 0.5, { r: [0, Math.PI / 2, 0] }); });
  const spear = piece(gun as THREE.Group, 'cloudSpear', 1.4, (b) => { b.cyl(0.055, 0.055, 1.8, C.woodD, 0, 0.3, -1.6, { r: X90, seg: 10 }); b.add(cone(0.16, 0.5, 4), C.steel, 0, 0.3, -2.7, { r: [-Math.PI / 2, 0, 0], ...metal }); for (const s of [-1, 1]) b.add(cone(0.08, 0.34, 4), C.steel, s * 0.14, 0.3, -2.4, { r: [Math.PI / 2 - 0.5 * 0, 0, s * 0.6], ...metal }); b.lamp(F.puff(0.1, 0.1, 0.1, 2, 2), C.red, 3, 0, 0.42, -2.3); }, 1);
  const wheel = piece(gun as THREE.Group, 'cloudHelm', 1.4, (b) => { b.add(halo(0.3, 0.035, 24), C.gold, 0, 0, 0, { ...metal, r: [0, Math.PI / 2, 0] }); for (let i = 0; i < 4; i++) rod(b, 0.022, 0.022, 0.76, C.wood, 0, 0, 0, { r: [i * Math.PI / 4, 0, 0], seg: 6 }); }, 1); wheel.position.set(0.52, 0.3, 0.4);
  const call = piece(root, 'cloudHarpoonCall', 1, (b) => { b.lamp(hoop(1.2, 0.03, 40), C.sun, 3, 0, 0.05, 0); }, 1), kick = new Spring(0, 90, 9); let turn = 0, was = 0;
  gun.position.y = 0.86;
  return { root, update(dt, t, k) {
    const hold = wants(k) ? (k - 0.1) / 0.9 : 0; turn += dt * (hold > 0.01 ? 5 : 0); wheel.rotation.x = turn; if (k > 0.999 && was <= 0.999 && was > 0) { kick.kick(9); scene.audio.play('launch', { at: [root.position.x, root.position.y + 1, root.position.z], vol: 1, pitch: 0.8 }); scene.shake([root.position.x, root.position.y, root.position.z], 0.4); } was = k;
    const x = kick.update(0, dt); gun.rotation.set(0.12 + 0.05 * Math.sin(t * 0.8) + hold * 0.06, (id === 'harpoonL' ? -0.38 : 0.38) + Math.sin(t * 0.5) * 0.08 * (1 - hold), 0, 'YXZ'); gun.position.z = x * 0.35; spear.visible = k < 0.999; call.visible = wants(k); call.scale.setScalar(1 + 0.05 * Math.sin(t * 5));
  } };
};

/** Клапан бака и паровая щель есть только у причаленного кита: нет кита — нет и их. */
const gasValve: Make = () => {
  const root = new THREE.Group(); piece(root, 'cloudValve', 3, (b) => { b.cyl(0.36, 0.44, 0.24, C.gold, 0, 0.12, 0, { seg: 18, ...metal }); b.cyl(0.2, 0.24, 0.9, C.red, 0, 0.6, 0, { seg: 16, f: 'gloss' }); b.add(hoop(0.24, 0.05, 20), C.gold, 0, 1.0, 0, metal); b.tube([[0, 1.0, -0.1], [0, 1.7, -0.3], [0.2, 3.4, -0.3], [0.1, 5.5, 0]], 0.17, C.gold, { seg: 16, rad: 10, ...metal }); b.cyl(0.17, 0.17, 0.05, '#fff6e2', 0.3, 1.24, 0.05, { r: X90, seg: 16 }); b.add(halo(0.18, 0.025, 18), C.gold, 0.3, 1.24, 0.08, metal); raw(b, 0.02, 0.13, 0.01, C.red, 0.32, 1.27, 0.085, { r: [0, 0, -0.6] }); });
  const wheel = piece(root, 'cloudValveWheel', 1, (b) => { b.add(halo(0.34, 0.045, 24), C.coral, 0, 0, 0, gloss); for (let i = 0; i < 3; i++) raw(b, 0.64, 0.05, 0.05, C.coral, 0, 0, 0, { r: [0, 0, i * Math.PI / 3] }); b.puff(0.14, 0.14, 0.1, C.gold, 0, 0, 0.03, { p: 2, seg: 3, f: 'metal' }); }, 1), call = piece(root, 'cloudValveCall', 1, (b) => { b.lamp(hoop(0.72, 0.03, 32), C.sun, 3, 0, 0.05, 0); }, 1); wheel.position.set(0, 0.95, 0.3); let turn = 0;
  return { root, update(dt, t, k) { root.visible = k > 0.02; const hold = wants(k) ? (k - 0.1) / 0.9 : 0; turn += dt * (hold > 0.01 ? 6 : 0); wheel.rotation.z = -turn; call.visible = wants(k); call.scale.setScalar(1 + 0.06 * Math.sin(t * 5)); } };
};
const vent: Make = ({ id, scene }) => {
  const h = scene.world.hazards.find((q) => q.def.id === id)!, deep = h.def.box[5] - h.def.box[2], root = new THREE.Group(), k1 = { value: 0 }, k2 = { value: 0 }; piece(root, 'cloudVent', 1, (b) => { b.box(0.9, 0.05, deep, C.ink, 0, 0.02, 0, { c: 0.02 }); for (let i = 0; i < 12; i++) raw(b, 0.8, 0.05, 0.07, C.steel, 0, 0.05, -deep / 2 + (i + 0.5) * deep / 12, metal); for (const s of [-1, 1]) b.box(0.08, 0.09, deep, C.gold, s * 0.48, 0.03, 0, { c: 0.02, ...metal }); });
  const m = film({ uniforms: { ...AIR, uK: k1, uHit: k2 }, vertexShader: FLAT, fragmentShader: `uniform float uT, uK, uHit; varying vec2 vU; ${NOISE} void main(){ float n = fbm(vec2(vU.x * 7., vU.y * 2.6 - uT * 4.)), top = mix(.12 * uK, 1., uHit); float a = smoothstep(top, top * .4, vU.y + (n - .5) * .3) * (.25 * uK + .85 * uHit) * smoothstep(0., .08, vU.x) * smoothstep(1., .92, vU.x); vec3 c = mix(vec3(.75, .55, .60), vec3(1.05, .95, .90), n) + vec3(.8, .25, .1) * uK * (1. - uHit) * .5; gl_FragColor = vec4(c, a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  for (const x of [-0.3, 0, 0.3]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(deep, 2.6).translate(0, 1.3, 0).rotateY(Math.PI / 2), m); o.position.x = x; o.renderOrder = 8; root.add(o); }
  let was = 0; return { root, update(dt, _t, k) { root.visible = scene.world.works(h.def); k1.value = k > 0.9 ? 1 : k * 2; k2.value = damp(k2.value, k > 0.9 ? 1 : 0, k > 0.9 ? 16 : 5, dt); if (k > 0.9 && was <= 0.9) scene.audio.play('sparks', { at: [h.def.at[0], h.def.at[1] + 1, h.def.at[2]], vol: 0.8, pitch: 0.5 }); was = k; } };
};

export const GEAR: NonNullable<LevelClient['machines']> = { none, paywall, front, arc, lock, puff, isle, bolt: strikeOf(15), pillar: strikeOf(34), breeze, gulp, pack, cross, lens, lensBase, harpoon, gasValve, vent };
