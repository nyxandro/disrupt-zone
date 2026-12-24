/** Диффузор: базука-принтер. На боку картинка проступает из шума, сверху — цветные картриджи. */
import * as THREE from 'three';
import { TEAMS, type TeamId } from '../../../shared/config';
import type { WeaponModel } from '../../contracts';
import { canvasTexture, damp, PALETTE as C } from '../../gfx/kit';
import { anchor, forged, METAL, part, RUBBER } from './forge';
import { Counter, Gauge, grip, hump, smooth, span } from './bits';

const TY = 0.13;
export const INKS = ['#22d3ee', '#ff4fa3', '#ffd23f'] as const;

/** Картинка, которую «генерирует» базука: кот-космонавт на закате, рука с шестью пальцами машет. */
const picture = (() => {
  let t: THREE.CanvasTexture | undefined;
  return () => {
    if (t) return t;
    t = canvasTexture(128, 96, (g, w, h) => {
      const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#3b1a8f'); sky.addColorStop(0.55, '#ff4fa3'); sky.addColorStop(1, '#ffb84d');
      g.fillStyle = sky; g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(98, 58, 17, 0, 7); g.fill();
      g.fillStyle = '#2a1457'; g.beginPath(); g.moveTo(0, 84); g.lineTo(30, 64); g.lineTo(58, 82); g.lineTo(96, 68); g.lineTo(128, 80); g.lineTo(128, 96); g.lineTo(0, 96); g.fill();
      g.fillStyle = '#f4f7fa'; g.beginPath(); g.arc(46, 44, 25, 0, 7); g.fill(); g.fillStyle = '#1d2b52'; g.beginPath(); g.arc(46, 44, 20, 0, 7); g.fill();
      g.fillStyle = '#ff9a3d'; g.beginPath(); g.arc(46, 48, 14, 0, 7); g.fill();
      for (const k of [-1, 1]) { g.beginPath(); g.moveTo(46 + k * 14, 28); g.lineTo(46 + k * 3, 37); g.lineTo(46 + k * 14, 46); g.fill(); }
      g.fillStyle = '#fff'; for (const k of [-6, 6]) { g.beginPath(); g.arc(46 + k, 46, 4, 0, 7); g.fill(); } g.fillStyle = '#111'; for (const k of [-5, 7]) g.fillRect(45 + k, 45, 3, 3);
      g.fillStyle = '#f4f7fa'; g.beginPath(); g.ellipse(46, 84, 24, 17, 0, 0, 7); g.fill();
      g.strokeStyle = '#ffd6b0'; g.lineCap = 'round'; g.lineWidth = 5; g.beginPath(); g.moveTo(70, 82); g.lineTo(84, 40); g.stroke(); g.lineWidth = 3;
      for (let i = 0; i < 6; i++) { const a = -2.6 + i * 0.42; g.beginPath(); g.moveTo(84, 38); g.lineTo(84 + Math.cos(a) * 14, 38 + Math.sin(a) * 14); g.stroke(); }
    });
    t.magFilter = THREE.NearestFilter;
    return t;
  };
})();

interface ScreenMat extends THREE.MeshBasicMaterial { u: { uK: { value: number }; uT: { value: number } } }
function screenMaterial(): ScreenMat {
  const m = new THREE.MeshBasicMaterial({ map: picture() }) as ScreenMat;
  m.u = { uK: { value: 0 }, uT: { value: 0 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, m.u);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uK, uT;
float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`)
      // Как у диффузионной модели: сперва цветной шум, потом крупные пятна, потом детали.
      .replace('#include <map_fragment>', `
float cells = mix(10., 64., uK * uK);
vec2 q = (floor(vMapUv * vec2(cells, cells * .75)) + .5) / vec2(cells, cells * .75);
vec3 pic = texture2D(map, q).rgb;
float ft = floor(uT * 14.);
vec2 np = floor(vMapUv * vec2(48., 36.));
vec3 noi = vec3(h1(np + ft), h1(np + ft + 7.3), h1(np + ft + 3.1));
float k = smoothstep(0., 1., uK * 1.5 - h1(np + 1.7) * .5);
diffuseColor.rgb = mix(noi * vec3(.9, .7, 1.1), pic, k) * 1.25;
diffuseColor.rgb *= .88 + .12 * sin(vMapUv.y * 220.);`);
  };
  m.customProgramCacheKey = () => 'dz-diffusion';
  return m;
}

export function diffuserGun(team: TeamId, fp = false): WeaponModel {
  const tc = TEAMS[team].color, beige = '#e8dfca';
  const root = new THREE.Group();
  const body = part(forged(`diff/body/${team}${fp ? '/fp' : ''}`, (f) => {
    grip(f, C.graphite, C.ink);
    f.box(0.05, 0.03, 0.16, 0.01, C.ink, 0, 0.056, -0.02);
    // Труба: казённик с раструбом и дуло
    if (fp) {
      f.drum(0.06, 0.09, '#2c3142', 0, TY, 0.04, { metal: 0.35, rough: 0.4 }, 18); f.ring(0.068, 0.05, 0.02, tc, 0, TY, 0.084, { glow: 0.3 }, 20); f.drum(0.05, 0.006, '#0c0d14', 0, TY, 0.084, {}, 16);
      for (let i = 0; i < 6; i++) f.box(0.01, 0.01, 0.006, 0, INKS[i % 3], Math.cos(i * 2.4) * 0.028, TY + Math.sin(i * 2.4) * 0.028, 0.088, { glow: 1.2 });
    } else {
    f.drum(0.06, 0.24, '#2c3142', 0, TY, 0.12, { metal: 0.35, rough: 0.4 }, 16);
    f.lathe([[0.05, 0.3], [0.088, 0.302], [0.092, 0.29], [0.062, 0.225]], tc, 0, TY, 0, {}, 18);
    f.lathe([[0.004, 0.24], [0.05, 0.25], [0.082, 0.303]].reverse(), '#0c0d14', 0, TY, 0, {}, 18);
    f.ring(0.066, 0.056, 0.016, C.steel, 0, TY, 0.06, METAL, 18);
    f.box(0.052, 0.03, 0.12, 0.012, C.ink, 0, 0.066, 0.16, RUBBER);
    }
    f.drum(0.064, 0.17, '#2c3142', 0, TY, -0.37, { metal: 0.35, rough: 0.4 }, 18);
    ['#22d3ee', '#ff4fa3', '#ffd23f', '#1b1a2b'].forEach((c, i) => f.ring(0.0705 + i * 0.0035, 0.06, 0.02, c, 0, TY, -0.405 - i * 0.026, { glow: i < 3 ? 0.55 : 0, rough: 0.3 }, 16));
    f.lathe([[0.066, -0.48], [0.088, -0.52], [0.09, -0.535], [0.08, -0.54]], beige, 0, TY, 0, {}, 16);
    f.lathe([[0.08, -0.54], [0.062, -0.5], [0.05, -0.42], [0.002, -0.4]], '#15101f', 0, TY, 0, {}, 18);
    // Недогенерированные пиксели в дуле
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.014 + (i % 3) * 0.016; f.box(0.013, 0.013, 0.013, 0, INKS[i % 3], Math.cos(a) * r, TY + Math.sin(a) * r, -0.425 - (i % 4) * 0.008, { rx: i, ry: i * 2, glow: 1.5 }); }
    // Корпус офисного принтера вокруг трубы
    f.box(0.172, 0.15, 0.25, 0.022, beige, 0, TY + 0.004, -0.15);
    f.box(0.178, 0.018, 0.256, 0.006, C.graphite, 0, 0.076, -0.15);
    f.box(0.178, 0.008, 0.24, 0.003, tc, 0, 0.093, -0.15, { glow: 0.4 });
    f.box(0.008, 0.122, 0.166, 0.004, C.ink, -0.086, TY + 0.012, -0.152, { rough: 0.25 });
    f.decal('diffLogo', 0.17, 0.034, beige, 0.0865, TY + 0.034, -0.15, { ry: Math.PI / 2 });
    f.box(0.004, 0.05, 0.15, 0.002, C.graphite, 0.0865, TY - 0.012, -0.15); for (let i = 0; i < 4; i++) f.box(0.004, 0.005, 0.13, 0, '#0c0d14', 0.0885, TY + 0.005 - i * 0.011, -0.15);
    // Панель управления, лицом к стрелку
    f.box(0.15, 0.052, 0.02, 0.006, C.graphite, 0, 0.196, -0.022, { rx: -0.35 });
    f.box(0.084, 0.034, 0.008, 0.003, '#0b2a5a', -0.022, 0.197, -0.0115, { rx: -0.35, rough: 0.2 });
    f.decal('jam', 0.08, 0.024, '#ffb84d', -0.022, 0.1985, -0.0065, { rx: -0.35, glow: 41.8 });
    for (let i = 0; i < 3; i++) f.drum(0.0065, 0.008, ['#3ddc5b', '#ffd23f', '#ff3b47'][i], 0.034 + i * 0.0165, 0.199, -0.0105, { rx: -0.35, glow: i === 2 ? 1.8 : 0.3 }, 6);
    // Гнездо картриджей и задний лоток
    f.box(0.128, 0.03, 0.1, 0.008, C.graphite, 0, 0.206, -0.12);
    f.box(0.13, 0.008, 0.09, 0.003, beige, 0, 0.226, -0.235, { rx: 0.62 });
    f.box(0.034, 0.1, 0.042, 0.014, C.graphite, 0, 0.012, -0.34, { rx: 0.14, rough: 0.8 });
    f.box(0.038, 0.012, 0.047, 0.005, tc, 0, -0.037, -0.347, { rx: 0.14 });
    f.box(0.03, 0.02, 0.05, 0.006, C.ink, 0, 0.062, -0.34);
  }));

  const screenMat = screenMaterial();
  const screen = new THREE.Mesh(forged('diff/screen', (f) => { f.add(new THREE.PlaneGeometry(0.15, 0.108), '#fff', 0, 0, 0); }).clone(), screenMat);
  // UV картинки — свои, полные: этот меш рисуется не атласом.
  (screen.geometry as THREE.BufferGeometry).setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2));
  screen.position.set(-0.0905, TY + 0.012, -0.152); screen.rotation.y = -Math.PI / 2;

  const cart = new THREE.Group(); cart.position.set(0, 0.214, -0.12);
  const cartBody = part(forged('diff/cart', (f) => {
    f.box(0.116, 0.022, 0.084, 0.006, C.ink, 0, 0.004, 0); f.box(0.116, 0.008, 0.084, 0.003, C.ink, 0, 0.052, 0);
    for (const x of [-0.055, -0.0185, 0.0185, 0.055]) f.box(0.005, 0.046, 0.08, 0.001, C.ink, x, 0.03, 0);
    f.box(0.04, 0.018, 0.014, 0.005, C.ink, 0, 0.063, 0.02);
  }));
  const inks = new Gauge(INKS.length, (f, i) => f.box(0.03, 0.038, 0.076, 0.006, '#fff', (i - 1) * 0.0365, 0.031, 0, { rough: 0.15 }), (i) => INKS[i], '#4a4e60', 0.9);
  cart.add(cartBody, inks.mesh);

  const paper = part(forged('diff/paper', (f) => { f.box(0.1, 0.13, 0.0015, 0, '#fbfaf5', 0, 0.065, 0); f.decal('sheet', 0.098, 0.124, '#fbfaf5', 0, 0.065, 0.0012); }), 0, 0.218, -0.2);
  paper.rotation.x = -0.5;

  const pct = new Counter(2, 0.032, 0.02, '#7cff5b');
  pct.mesh.position.set(-0.0915, TY - 0.034, -0.2); pct.mesh.rotation.y = -Math.PI / 2;

  const muzzle = anchor(0, TY, -0.55), foregrip = anchor(0, 0.012, -0.34);
  root.add(body, screen, cart, paper, pct.mesh, muzzle, foregrip);
  let k = 1, shown = 1, feed = 1;
  return {
    root, muzzle, foregrip, parts: { cart, paper, screen },
    update(dt, t, s) {
      const rl = s.reload, loaded = s.ammo > 0;
      // Заряд один: выстрелил — на экране шум и лист втянут, пока новый снаряд не «отрендерится» к концу перезарядки.
      k = rl >= 0 ? span(rl, 0.7, 1) : loaded ? Math.min(1, k + dt / 0.85) : 0;
      shown = damp(shown, k, 14, dt);
      screenMat.u.uK.value = shown; screenMat.u.uT.value = t;
      pct.set(shown * 99, shown < 0.4);
      feed = rl >= 0 ? smooth(span(rl, 0.68, 0.95)) : loaded ? Math.min(1, feed + dt * 1.1) : 0;
      paper.position.y = 0.128 + feed * 0.09 + (feed < 1 && feed > 0 ? Math.sin(t * 70) * 0.0012 : 0);
      paper.position.z = -0.151 - feed * 0.049;
      // Картридж: старый вылетает дугой влево перед лицом, новый возвращается той же дорогой и защёлкивается.
      const lift = rl < 0 ? 0 : hump(rl, 0.12, 0.24, 0.52, 0.64);
      // Новый перед установкой трясут, как тонер.
      const shake = rl < 0 ? 0 : hump(rl, 0.4, 0.42, 0.5, 0.52) * Math.sin(t * 36);
      cart.position.set(-lift * 0.42, 0.214 - lift * 0.05 + Math.sin(lift * Math.PI) * 0.13 + shake * 0.035, -0.12 - lift * 0.22);
      cart.rotation.set(0, 0, lift * 0.7 + shake * 0.2);
      cart.visible = !(rl > 0.25 && rl < 0.4);
      inks.set(loaded || rl >= 0.32 ? INKS.length : 0);
    },
    dispose() { inks.dispose(); pct.dispose(); screenMat.dispose(); screen.geometry.dispose(); },
  };
}
