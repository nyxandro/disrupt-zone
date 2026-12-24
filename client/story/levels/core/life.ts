/** Живая бездна: кубы, пульс проводов, водопады кода, снег в воспоминании о поезде, экран повестки, директор над горизонтом и титры. */
import * as THREE from 'three';
import type { WorldView } from '../../../contracts';
import { CTRL, HOME, KEYS, MEET, RULES, WKEY, Y, ZKEY } from '../../../../shared/story/levels/core/layout';
import { HEAD } from '../../../../shared/story/levels/core/director';
import * as F from '../../../world/props/forms';
import type { LevelLife, LevelScene, MobFrame } from '../../contracts';
import { clamp01 } from '../../../gfx/kit';
import { Board, Credits } from './boards';
import { DirectorView } from './boss/view';
import { WIRES } from './decor';
import { HASH, P, TIME, seeded } from './pal';
import { CORE, resetCore } from './state';

const FOG = new THREE.FogExp2('#0a0a10', 0.0048);
const AMOUNT = { low: 90, medium: 190, high: 300 } as const, FLAKES = { low: 120, medium: 260, high: 420 } as const;
const V = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3();

/** Рой кубов медленно вращается вокруг дороги: движение целиком в шейдере. */
function swarm(n: number): THREE.InstancedMesh {
  const r = seeded(91), g = F.box(1, 1, 1, 0.06).clone(), a = new Float32Array(n * 4), m = new THREE.MeshStandardMaterial({ roughness: 0.4 }); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(a, 4));
  m.onBeforeCompile = (s) => { s.uniforms.uT = TIME; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; attribute vec4 aSeed;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float a = uT * aSeed.x * .5 + aSeed.w * 6.28, c = cos(a), s = sin(a); transformed.xz = mat2(c, s, -s, c) * transformed.xz; transformed.yz = mat2(c, -s, s, c) * transformed.yz; transformed.y += sin(uT * .4 * aSeed.y + aSeed.w * 40.) * aSeed.z; }').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n{ float a = uT * aSeed.x * .5 + aSeed.w * 6.28, c = cos(a), s = sin(a); objectNormal.xz = mat2(c, s, -s, c) * objectNormal.xz; objectNormal.yz = mat2(c, -s, s, c) * objectNormal.yz; }'); }; m.customProgramCacheKey = () => 'core-swarm';
  const o = new THREE.InstancedMesh(g, m, n), col = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const side = r() < 0.5 ? -1 : 1, z = 110 - r() * 240, x = side * (14 + r() * r() * 46) * (z > 34 || z < -72 ? 1 : 1.25), s = 0.3 + r() * r() * 2.6; let y = -13 + r() * 40; if (y > -4 && y < 15 && Math.abs(x) < 47) y = r() < 0.5 ? -5 - r() * 9 : 16 + r() * 12; // не там, где ходят
     o.setMatrixAt(i, M.compose(V.set(x, y, z), Q.set(r(), r(), r(), 1).normalize(), S.setScalar(s))); o.setColorAt(i, col.set([P.white, P.ash, P.coal, P.ink, P.pale, P.slate][Math.floor(r() * 6)])); if (r() > 0.95) o.setColorAt(i, col.set(P.red)); a.set([0.3 + r(), 0.5 + r(), 0.3 + r() * 0.9, r()], i * 4);
  }
  o.frustumCulled = false; o.name = 'core-swarm'; return o;
}
/** Красные жилы на проводах: импульсы бегут к директору. */
function pulses(): THREE.Mesh {
  const parts = WIRES.map((pts, i) => F.tube(pts.map(([x, y, z]) => [x, y + 0.8 - i * 0.12, z] as const), 0.11, 100, 4)), pos: number[] = [], uv: number[] = [], idx: number[] = []; parts.forEach((g, i) => { const from = pos.length / 3, p = g.getAttribute('position'), u = g.getAttribute('uv'); for (let k = 0; k < p.count; k++) { pos.push(p.getX(k), p.getY(k), p.getZ(k)); uv.push(u.getX(k), i); } for (let k = 0; k < g.index!.count; k++) idx.push(from + g.index!.getX(k)); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ fog: false, uniforms: { uT: TIME }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float uT; varying vec2 vU; void main(){ float q = fract(vU.x * 7. - uT * (.32 + vU.y * .07) + vU.y * .37), k = pow(q, 7.); gl_FragColor = vec4(vec3(.16, .004, .012) + vec3(2.2, .16, .26) * k, 1.); }' })); m.frustumCulled = false; m.name = 'core-pulse'; return m;
}
/** Водопады кода рядом с дорогой: плоскости, по которым льются символы. */
const FALLS: readonly (readonly [number, number, number, number, number, number])[] = [[-19, 4, 88, 9, 34, 1.1], [21, 2, 58, 11, 40, -1.0], [-24, 6, 30, 12, 44, 1.2], [45, 8, 22, 10, 46, -1.5], [2, 6, 12, 13, 46, 0.2], [-12, 6, -38, 7, 40, 1.4], [35, 4, -50, 12, 44, -1.4], [-38, 4, -72, 12, 46, 0.9], [38, 4, -92, 14, 50, -1.1]];
function falls(): THREE.Mesh {
  const pos: number[] = [], uv: number[] = [], idx: number[] = []; FALLS.forEach(([x, y, z, w, h, a], n) => { const from = pos.length / 3, c = Math.cos(a) * w / 2, s = Math.sin(a) * w / 2; for (const [i, k] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) { pos.push(x + c * i, y + (h / 2) * k, z - s * i); uv.push((i + 1) / 2 * w * 2.1 + n * 64, (k + 1) / 2); } idx.push(from, from + 1, from + 2, from, from + 2, from + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: TIME }, vertexShader: 'varying vec2 vU; varying float vD; void main(){ vU = uv; vec4 mv = modelViewMatrix * vec4(position, 1.); vD = -mv.z; gl_Position = projectionMatrix * mv; }', fragmentShader: `uniform float uT; varying vec2 vU; varying float vD; ${HASH} void main(){ vec2 r = rain(vec2(vU.x, -vU.y * 60.), uT * 1.3, 1.5); float e = smoothstep(0., .16, vU.y) * smoothstep(1., .72, vU.y); vec3 c = vec3(.46, .52, .66) * r.x + vec3(1.) * r.y; if (h11(floor(vU.x) + 9.) > .93) c = vec3(1., .10, .18) * (r.x + r.y); gl_FragColor = vec4(c * e * .62 * smoothstep(1., 9., vD) * smoothstep(150., 50., vD), 1.); }` })); m.frustumCulled = false; m.renderOrder = 4; m.name = 'core-falls'; return m;
}
/** Снежинки над крышей вагона: воспоминание всё ещё мчится. */
function blizzard(n: number): THREE.Points {
  const r = seeded(17), a = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) a[i] = r(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { uT: TIME }, vertexShader: 'uniform float uT; varying float vA; void main(){ vec3 q = position; float x = fract(q.x + uT * (.34 + q.z * .2)); vec3 p = vec3(mix(-4., 32., x), 6.6 + q.y * 7. + sin(uT * 2. + q.z * 30.) * .2, -24. + (q.z - .5) * 11.); vA = smoothstep(0., .1, x) * smoothstep(1., .85, x); vec4 mv = viewMatrix * vec4(p, 1.); gl_PointSize = min(20., (22. + 22. * q.y) / max(1., -mv.z)); vA *= smoothstep(.6, 2., -mv.z); gl_Position = projectionMatrix * mv; }', fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(.93, .97, 1., smoothstep(.5, .15, d) * vA * .85); }' })); m.frustumCulled = false; m.renderOrder = 9; m.name = 'core-snow'; return m;
}

export function coreLife(s: LevelScene, _view: WorldView): LevelLife {
  resetCore();
  const { scene, audio, fx } = s, before = scene.fog, root = new THREE.Group(), board = new Board(), credits = new Credits(), ghost = new DirectorView(s, true), snow = blizzard(FLAKES[s.quality]), eye = new THREE.Vector3();
  scene.fog = FOG; root.name = 'core-life'; root.add(swarm(AMOUNT[s.quality]), pulses(), falls(), snow, board.group, credits.group); ghost.root.position.set(...HOME); ghost.root.rotation.y = Math.PI; root.add(ghost.root);
  // Вспышка отмены: белая волна, что расходится от клавиатуры.
  const wave = { value: 0 }, ring = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 18), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uK: wave }, vertexShader: 'varying vec3 vN, vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }', fragmentShader: 'uniform float uK; varying vec3 vN, vV; void main(){ float f = pow(1. - abs(dot(normalize(vN), normalize(vV))), 2.2); gl_FragColor = vec4(vec3(.9, .95, 1.) * f * (1. - uK) * 1.4, 1.); }' })); ring.visible = false; ring.renderOrder = 11; root.add(ring); scene.add(root);
  const frame: MobFrame = { x: HOME[0], y: HOME[1], z: HOME[2], yaw: Math.PI, pitch: 0, speed: 0, hp: 1, act: 0, actTime: 0, flags: 0, p: [0, HEAD.desk[1] + 2, HEAD.desk[2] - 11, 0, 0, 0, 0, 0], eye }; let party = 0, chime = 0;
  return {
    update(dt, t, camera) {
      TIME.value = t; CORE.t = t; eye.setFromMatrixPosition(camera.matrixWorld); CORE.eye.copy(eye);
      const alone = !DirectorView.onStage && CORE.wonAt < 0; ghost.root.visible = alone; if (alone) {
        // Издали он нависает над горизонтом, как луна; по мере приближения встаёт на своё место в настоящий рост.
        const k = clamp01((eye.z + 40) / 78), far = k * k * (3 - 2 * k); ghost.root.scale.setScalar(1 + far * 1.7); ghost.root.position.set(HOME[0] - far * 10, HOME[1] - far * 9, HOME[2] - far * 18); frame.x = ghost.root.position.x; frame.y = ghost.root.position.y; frame.z = ghost.root.position.z; frame.actTime = t % 1000; ghost.update(dt, t, frame); }
      snow.visible = Math.hypot(eye.x - 13, eye.z + 24) < 46; board.update(dt, t); credits.update(dt, t);
      const since = t - CORE.undoAt; ring.visible = since >= 0 && since < 1.3; if (ring.visible) { wave.value = clamp01(since / 1.3); ring.position.set(ZKEY[0], Y.keys, ZKEY[2]); ring.scale.setScalar(1 + wave.value * 58); }
      if (party > 0) { party -= dt; if (Math.random() < dt * 12) fx.burst('confetti', V.set((Math.random() - 0.5) * 34, Y.keys + 4 + Math.random() * 8, KEYS.z0 + Math.random() * 20)); }
      // W подмигивает: соблазн должен быть виден издали.
      chime -= dt; if (CORE.office && chime < 0 && Math.hypot(eye.x - WKEY[0], eye.z - WKEY[2]) < 26 && eye.y < 6) { chime = 1.6; fx.burst('pickup', V.set(WKEY[0], Y.keys + 0.7, WKEY[2]), '#ff2138'); }
      if (CORE.dead < 63 && CORE.item >= 0) audio.loop('machine', 'holo', { at: [MEET.x, Y.meet + 3, MEET.z - 14], vol: 0.3, pitch: 1.6 });
    },
    cue(what, o) {
      switch (what) {
        case 'load': { const was = CORE.pct; CORE.pct = o.n ?? 0; if (Math.floor(was / 25) !== Math.floor(CORE.pct / 25)) audio.play('useTick', { vol: 0.8, pitch: 1 + CORE.pct / 200 }); if (CORE.pct === 99 && was < 99) audio.play('sad', { vol: 0.7 }); return; }
        case 'memory': audio.play('goal', { vol: 0.6, pitch: 0.8 }); return;
        case 'rules': CORE.rules = o.n ?? 0; return;
        case 'rule': if (o.p) { fx.explosion('orb', [o.p[0], o.p[1] + 1.4, o.p[2]], [0, 1, 0]); audio.play('gate', { at: o.p, vol: 0.9, pitch: 1.3 }); } return;
        case 'relock': audio.play('alarm', { vol: 0.9, pitch: 1.2 }); for (const r of RULES) fx.burst('land', V.set(r.x, r.y + 1, r.z), '#ff2138'); return;
        case 'zkey': CORE.zAt = o.p ?? null; return;
        case 'ported': if (o.p) { fx.explosion('rocket', [o.p[0], o.p[1] + 1.2, o.p[2]], [0, 1, 0]); s.shake(o.p, 0.7); } return;
        case 'agenda': CORE.item = o.n ?? -1; CORE.dead = Number(o.s ?? 0); return;
        case 'quorum': CORE.quorum = o.n ?? 0; return;
        case 'veto': CORE.dead = Number(o.s ?? 0); CORE.quorum = 0; board.stamp(); audio.play('stamp', { at: [MEET.x, Y.meet + 6, MEET.z], vol: 1, pitch: 0.7 }); audio.play('clap', { vol: 0.5 }); return;
        case 'holo': { const n = o.n ?? 0; CORE.holo[n] = CORE.t; audio.play('charge', { vol: 0.5, pitch: 0.7 + n * 0.08 }); return; }
        case 'office': if (!CORE.office) CORE.office = true; return;
        case 'cast': CORE.cast = (o.s ?? '').split(',').map(Number); return;
        case 'sweep': audio.play('slam', { at: [0, Y.desk, -88], vol: 1, pitch: 0.5 }); s.shake([0, Y.desk, -88], 1); for (let i = 0; i < 9; i++) fx.explosion('chunk', [-14 + i * 3.4, Y.desk + 0.4, -86 - (i % 3) * 4], [0, 1, 0]); return;
        case 'undo': CORE.undoAt = CORE.t; audio.play('win', { vol: 0.5, pitch: 1.3 }); for (const q of [CTRL, ZKEY]) fx.burst('spawn', V.set(q[0], q[1] + 0.8, q[2]), '#ffffff'); return;
        case 'tab': if (o.p) { fx.explosion('rocket', [o.p[0], o.p[1] + 0.3, o.p[2]], [0, 1, 0]); audio.play('uiBack', { vol: 1, pitch: 0.5 }); audio.play('laugh', { vol: 0.8 }); s.shake(o.p, 1); } return;
        case 'stuck': CORE.stuck[o.s ?? ''] = { till: CORE.t + 0.6, left: o.n ?? 0 }; return;
        case 'shut': CORE.shutAt = CORE.t; audio.play('lose', { vol: 0.4 }); return;
        case 'final': CORE.final = o.n ?? 0; audio.play('useTick', { vol: 0.9, pitch: 0.8 + CORE.final / 100 }); return;
        case 'victory': CORE.undoAt = CORE.t; CORE.wonAt = CORE.t; audio.play('win', { vol: 0.8 }); return;
        case 'salary': party = 26; CORE.salaryAt = CORE.t; audio.play('coin', { vol: 1 }); credits.salary(); return;
        case 'credits': CORE.creditsAt = CORE.t; credits.roll(); return;
      }
    },
    dispose() { scene.remove(root); if (scene.fog === FOG) scene.fog = before; ghost.dispose(); board.dispose(); credits.dispose(); for (const o of root.children) { const m = o as THREE.Mesh; if (m.isMesh || (m as unknown as THREE.Points).isPoints) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } } },
  };
}
