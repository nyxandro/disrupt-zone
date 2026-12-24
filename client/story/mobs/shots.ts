/** Модели снарядов мобов и боссов. Лицо смотрит в −Z: токен, разряд, окно и шар летят им вперёд, остальные крутятся по-своему. */
import * as THREE from 'three';
import type { MobShot } from '../../../shared/sim/projectile';
import { clamp01 } from '../../gfx/kit';
import { GLOW, METAL, pic, type TechForge } from './tech/forge';
import { solid } from './tech/rig';
import { setTechTime, stillSkin } from './tech/skin';
import type { TechCell } from './tech/atlas';

type Shot = { object: THREE.Object3D; update?(dt: number, t: number): void };
const P2 = Math.PI / 2;
function part(key: string, make: (f: TechForge) => void): THREE.Mesh {
  const m = new THREE.Mesh(solid(`shot/${key}`, make), stillSkin());
  m.castShadow = true;
  return m;
}

/** Папка с отказом: летит плашмя, как фрисби, и теряет листы. */
function paper(): Shot {
  const object = new THREE.Group(), body = part('paper', (f) => {
    f.box(0.36, 0.012, 0.27, 0.004, '#e8b45e', 0, 0.018, 0, { rz: 0.05, rough: 0.7 }); f.box(0.36, 0.012, 0.27, 0.004, '#d99f45', 0, -0.018, 0, { rz: -0.04, rough: 0.7 }); f.box(0.1, 0.012, 0.03, 0, '#e8b45e', -0.1, 0.012, 0.148, { rough: 0.7 });
    f.add(new THREE.PlaneGeometry(0.34, 0.245), '#e8b45e', 0, 0.0255, 0, pic('folder', { rx: -P2, ry: 0.05, rough: 0.7, glow: 0.12 })); f.add(new THREE.PlaneGeometry(0.34, 0.245), '#d99f45', 0, -0.0255, 0, pic('folder', { rx: P2, ry: 0.04, rough: 0.7, glow: 0.12 }));
    for (let i = 0; i < 3; i++) f.add(new THREE.BoxGeometry(0.21, 0.002, 0.29), '#ffffff', 0.05 - i * 0.05, -0.006 + i * 0.006, 0.01, pic('sheet', { ry: 0.22 - i * 0.24, rough: 0.8 }));
  });
  object.add(body);
  return { object, update(_dt, t) { object.rotation.set(Math.sin(t * 11) * 0.16, 0, Math.cos(t * 9) * 0.16); body.rotation.y = -t * 15; } };
}

/** Токен: светящаяся фишка с кометным хвостом. */
function token(): Shot {
  const object = new THREE.Group(), body = part('token', (f) => {
    f.drum(0.085, 0.034, '#12b48c', 0, 0, 0, { rough: 0.3, glow: 0.7 }, 12);
    f.add(new THREE.CircleGeometry(0.068, 14), '#0b3b33', 0, 0, -0.0178, pic('chip', { ry: Math.PI, glow: 1.6 })); f.add(new THREE.CircleGeometry(0.068, 14), '#0b3b33', 0, 0, 0.0178, pic('chip', { glow: 1.6 }));
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; f.box(0.024, 0.02, 0.038, 0, '#eafffa', Math.cos(a) * 0.086, Math.sin(a) * 0.086, 0, { rz: a, glow: 1 }); }
    f.add(new THREE.ConeGeometry(0.05, 0.42, 7, 1, true), '#6dffd2', 0, 0, 0.225, { rx: P2, glow: 1.5 });
  });
  body.castShadow = false; object.add(body);
  return { object, update(_dt, t) { body.rotation.z = t * 13; } };
}

/** Разряд: раскалённый сгусток, вокруг которого перескакивают молнии. */
function bolt(): Shot {
  const object = new THREE.Group(), core = part('bolt', (f) => {
    f.add(new THREE.SphereGeometry(1, 9, 7), '#ffffff', 0, 0, 0, { sx: 0.045, sy: 0.045, sz: 0.2, glow: 2.2 }); f.add(new THREE.ConeGeometry(0.075, 0.5, 7, 1, true), '#22d3ee', 0, 0, 0.16, { rx: P2, glow: 1.5 });
  }), zig = (key: string, seed: number) => part(key, (f) => {
    for (let k = 0; k < 3; k++) {
      const pts: [number, number, number][] = [];
      for (let i = 0; i <= 6; i++) { const a = k * 2.09 + i * 1.1 + seed, r = i === 0 || i === 6 ? 0.02 : 0.075 + ((i * 5 + k * 3 + seed * 7) % 4) * 0.022; pts.push([Math.cos(a) * r, Math.sin(a) * r, -0.2 + i * 0.085]); }
      // Ломаная из прямых кусков: гладкая трубка молнией не выглядит.
      for (let i = 0; i < 6; i++) { const a = new THREE.Vector3(...pts[i]), b = new THREE.Vector3(...pts[i + 1]), d = b.clone().sub(a), l = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.normalize())); f.add(new THREE.CylinderGeometry(0.009, 0.009, l, 4, 1, true).rotateX(P2), k === 1 ? '#a98bff' : '#9af2ff', (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, { rx: e.x, ry: e.y, rz: e.z, glow: 2 }); }
    }
  }), a = zig('zigA', 0), b = zig('zigB', 1.7);
  for (const m of [core, a, b]) m.castShadow = false;
  object.add(core, a, b);
  return { object, update(_dt, t) {
    const beat = Math.floor(t * 34);
    a.visible = beat % 2 === 0; b.visible = !a.visible; a.rotation.z = b.rotation.z = beat * 2.4; core.scale.setScalar(0.9 + ((beat * 7) % 5) * 0.07);
  } };
}

/** Золотая монета с человеческий кулак: звенит и кувыркается. */
function coin(): Shot {
  const object = new THREE.Group(), body = part('coin', (f) => {
    f.drum(0.18, 0.042, '#ffbe22', 0, 0, 0, { rough: 0.22, metal: 0.7, glow: 0.16 }, 20); f.ring(0.186, 0.15, 0.056, '#ffd75a', 0, 0, 0, { rough: 0.2, metal: 0.75, glow: 0.2 }, 20);
    for (const s of [-1, 1]) f.add(new THREE.CircleGeometry(0.15, 20), '#ffc21a', 0, 0, s * 0.0222, pic('rub', { ry: s < 0 ? Math.PI : 0, rough: 0.25, metal: 0.4, glow: 0.35 }));
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; f.box(0.012, 0.02, 0.036, 0, '#b86a00', Math.cos(a) * 0.182, Math.sin(a) * 0.182, 0, { rz: a, rough: 0.4 }); }
  });
  object.add(body);
  return { object, update(_dt, t) { object.rotation.set(0.35, t * 2.2, 0.2); body.rotation.x = -t * 13; } };
}

/** Посылка-бомба: катится, затихает на боку и пищит всё чаще. */
function bomb(): Shot {
  const W = 0.31, H = 0.26, object = new THREE.Group(), body = part('bomb', (f) => {
    f.box(W, H, W, 0.01, '#cf9a62', 0, 0, 0, pic('card', { rough: 0.8 })); f.box(0.052, H + 0.006, W + 0.006, 0, '#e6d3a8', 0, 0, 0, { rough: 0.45 });
    for (const s of [-1, 1]) f.add(new THREE.PlaneGeometry(0.25, 0.156), '#e8283a', 0, 0.01, s * (W / 2 + 0.005), pic('fragile', { ry: s < 0 ? Math.PI : 0, rough: 0.6, glow: 0.15 }));
    f.add(new THREE.PlaneGeometry(0.25, 0.156), '#e8283a', -W / 2 - 0.004, 0.01, 0, pic('fragile', { ry: -P2, rough: 0.6, glow: 0.15 })); f.add(new THREE.PlaneGeometry(0.2, 0.133), '#fffdf6', W / 2 + 0.004, 0, 0, pic('address', { ry: P2, rough: 0.7 }));
    f.box(0.13, 0.03, 0.09, 0.01, '#1b1a2b', 0, H / 2 + 0.012, 0, { rough: 0.4 }); f.tube([[0.05, H / 2 + 0.01, 0.03], [0.1, H / 2 + 0.05, 0.08], [0.12, H / 2 - 0.02, 0.15]], 0.008, '#ff3b47', { rough: 0.5 }, 6, 4); f.tube([[-0.05, H / 2 + 0.01, 0.03], [-0.08, H / 2 + 0.06, 0.09], [-0.1, H / 2 - 0.02, 0.15]], 0.008, '#3d7bff', { rough: 0.5 }, 6, 4);
  }), lamp = part('bombLamp', (f) => { f.ball(0.038, '#ff2236', 0, 0, 0, { glow: 2.6 }, 9); });
  lamp.position.y = H / 2 + 0.035; lamp.castShadow = false; body.add(lamp); object.add(body);
  let age = 0, last = -9, y = 0, vy = 0, rx = 0, rz = 0;
  return { object, update(dt, t) {
    // Модель берут из запаса заново: перерыв в кадрах — это новый бросок.
    if (t - last > 0.25) { age = 0; y = object.position.y; vy = -1; rx = Math.random() * 3; rz = Math.random() * 3; }
    last = t; age += dt;
    const v = dt > 1e-4 ? (object.position.y - y) / dt : 0; y = object.position.y; vy += (v - vy) * Math.min(1, dt * 14);
    const air = clamp01((Math.abs(vy) - 0.25) * 1.2);
    // Улёгшись, коробка доворачивается до ближайшей грани.
    rx += dt * 5.5 * air + (Math.round(rx / P2) * P2 - rx) * (1 - air) * Math.min(1, dt * 14); rz += dt * 3.6 * air + (Math.round(rz / P2) * P2 - rz) * (1 - air) * Math.min(1, dt * 14);
    object.rotation.set(rx, 0, rz);
    const beep = Math.sin(age * age * 17) > 0.1, near = clamp01((age - 1.1) / 0.5);
    lamp.scale.setScalar(beep ? 1.35 : 0.55); body.scale.setScalar(1 + (beep ? 0.05 : 0) + near * 0.22 + Math.sin(age * 70) * 0.03 * near);
  } };
}

let ads = 0;
/** Рекламное окно: лезет в лицо, за ним ещё парочка поменьше. Крестик нарисован, но не нажимается. */
function spam(): Shot {
  const n = ads++ % 4, cell = `ad${n as 0 | 1 | 2 | 3}` as TechCell, next = `ad${((n + 1) % 4) as 0 | 1 | 2 | 3}` as TechCell, W = 0.66, H = 0.477;
  const object = new THREE.Group(), win = (key: string, c: TechCell, w: number, h: number) => part(`spam/${key}${n}`, (f) => {
    f.box(w + 0.03, h + 0.03, 0.03, 0.01, '#1b1a2b', 0, 0, 0, { rough: 0.5 });
    f.add(new THREE.PlaneGeometry(w, h), '#ffffff', 0, 0, -0.0162, pic(c, { ry: Math.PI, rough: 0.6, glow: 0.62 })); f.add(new THREE.PlaneGeometry(w, h), '#ffffff', 0, 0, 0.0162, pic(c, { rough: 0.6, glow: 0.62 }));
  }), big = win('a', cell, W, H), small = win('b', next, W * 0.6, H * 0.6);
  small.position.set(-0.22, -0.17, 0.13); object.add(big, small);
  // Всё — от общих часов: самонаведение переиздаёт снаряд на лету, и рывка быть не должно.
  return { object, update(_dt, t) {
    const pop = 1 + Math.max(0, Math.sin(t * 9 + n)) ** 6 * 0.1;
    big.rotation.set(Math.sin(t * 3.1 + n) * 0.12, Math.sin(t * 2.3 + n) * 0.22, Math.sin(t * 2.7) * 0.1); big.scale.setScalar(pop);
    small.rotation.set(0, Math.sin(t * 2.9) * 0.3, -0.16 + Math.sin(t * 3.7) * 0.1); small.position.y = -0.17 + Math.sin(t * 4.1) * 0.03;
  } };
}

let aura: THREE.ShaderMaterial | null = null;
/** Оболочка шара: светится по краю, внутри бегут полосы. */
const orbShell = () => (aura ??= new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: 'varying vec3 vN, vV, vP; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -m.xyz; vP = position; gl_Position = projectionMatrix * m; }',
  fragmentShader: `uniform float uTime; varying vec3 vN, vV, vP;
void main(){
  float f = 1. - abs(dot(normalize(vN), normalize(vV)));
  float s = sin(vP.y * 17. + sin(vP.x * 11. + uTime * 3.) * 1.7 + sin(vP.z * 13. - uTime * 2.3) * 1.5 - uTime * 6.);
  vec3 c = mix(vec3(.45, .1, 1.5), vec3(1.5, .25, .95), s * .5 + .5);
  gl_FragColor = vec4(c * (pow(f, 2.2) * 1.5 + smoothstep(.55, 1., s) * .5 * (1. - f * .5) + .1), 1.);
}`,
}));
/** Светящийся шар: медленный, зато большой. Внутри ядро и кольца. */
function orb(): Shot {
  const object = new THREE.Group(), core = part('orb', (f) => { f.add(new THREE.IcosahedronGeometry(0.2, 2), '#ffb3f2', 0, 0, 0, { glow: 1.5 }); });
  const rings = part('orbRings', (f) => { f.add(new THREE.TorusGeometry(0.34, 0.014, 5, 30), '#ffffff', 0, 0, 0, { glow: GLOW.rainbow + 1.5, phase: (p) => Math.atan2(p.y, p.x) / 6.283 }); f.add(new THREE.TorusGeometry(0.29, 0.011, 5, 28), '#ffffff', 0, 0, 0, { rx: 1.2, ry: 0.5, glow: GLOW.rainbow + 1.3, phase: (p) => Math.atan2(p.z, p.x) / 6.283 }); });
  const shell = new THREE.Mesh(solid('shot/orbShell', (f) => { f.add(new THREE.SphereGeometry(0.42, 22, 16), '#ffffff'); }), orbShell());
  core.castShadow = rings.castShadow = false; shell.renderOrder = 5; object.add(core, rings, shell);
  return { object, update(_dt, t) { orbShell().uniforms.uTime.value = t; setTechTime(t); core.scale.setScalar(1 + Math.sin(t * 11) * 0.12); rings.rotation.set(t * 1.9, t * 2.7, 0); shell.scale.setScalar(1 + Math.sin(t * 7) * 0.035); } };
}

/** Обломок: кусок стены вместе с проводкой, арматурой и чьей-то платой. */
function chunk(): Shot {
  const object = new THREE.Group(), body = part('chunk', (f) => {
    const rock = new THREE.IcosahedronGeometry(0.44, 1), p = rock.getAttribute('position') as THREE.BufferAttribute, v = new THREE.Vector3();
    // Мятый камень: сдвиг считаем от места вершины, чтобы грани не разошлись.
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 0.72 + 0.46 * Math.abs(Math.sin(v.x * 7.1 + v.y * 5.3 + 0.6) * Math.cos(v.z * 6.7 - v.y * 3.1)); p.setXYZ(i, v.x * k * 1.2, v.y * k * 0.88, v.z * k); }
    rock.computeVertexNormals(); f.add(rock, '#8f8088', 0, 0, 0, pic('scuff', { rough: 0.9 }));
    f.box(0.52, 0.05, 0.44, 0.01, '#0e6b46', 0.1, 0.3, 0.02, pic('board', { rz: -0.35, ry: 0.3, rough: 0.35, glow: 0.12 })); f.box(0.36, 0.13, 0.3, 0.015, '#3a3d4d', -0.2, -0.2, 0.14, pic('vents', { rx: 0.4, rz: 0.3, rough: 0.5, metal: 0.4 }));
    f.box(0.3, 0.09, 0.09, 0, '#ffc91f', 0.05, -0.12, -0.36, pic('hazard', { ry: 0.3, rz: 0.5, rough: 0.6 }));
    for (const [x, y, z, a] of [[0.3, -0.1, 0.2, 0.7], [-0.32, 0.18, -0.1, -0.9], [0.05, 0.3, -0.3, 0.2]]) f.rod(0.019, 0.55, '#9c5a34', x, y, z, { rx: a * 1.4, ry: a * 2.1, ...METAL, rough: 0.6 }, 6);
    f.tube([[-0.3, 0.1, 0.3], [-0.42, 0.3, 0.42], [-0.3, 0.44, 0.3], [-0.4, 0.55, 0.16]], 0.02, '#ff4fa3', { rough: 0.45 }, 8, 5); f.tube([[0.3, 0.05, -0.28], [0.5, 0.14, -0.36], [0.56, -0.06, -0.24], [0.68, -0.1, -0.32]], 0.02, '#22d3ee', { rough: 0.45 }, 8, 5);
    f.ball(0.03, '#fff0a0', -0.4, 0.56, 0.16, { glow: 2.4 }, 6); f.ball(0.03, '#fff0a0', 0.69, -0.1, -0.32, { glow: 2.4 }, 6);
  });
  object.add(body);
  const seed = Math.random() * 9;
  return { object, update(_dt, t) { object.rotation.set(t * 3.4 + seed, seed, t * 2.3); } };
}

export function buildMobShot(kind: MobShot): Shot {
  switch (kind) {
    case 'paper': return paper();
    case 'token': return token();
    case 'bolt': return bolt();
    case 'coin': return coin();
    case 'bomb': return bomb();
    case 'spam': return spam();
    case 'orb': return orb();
    case 'chunk': return chunk();
    default: { const v: never = kind; throw new Error(`MOB_SHOT_UNKNOWN: нет модели снаряда «${String(v)}»`); }
  }
}
