/** Ночь над тундрой: звёзды, северное сияние, луна-часы без минуты двенадцать, зарево далёких городов. */
import * as THREE from 'three';
import { canvasTexture } from '../../../gfx/kit';

/** Луна: справа спереди, если смотреть по ходу поезда; она же — «солнце» с тенями. */
export const MOON = new THREE.Vector3(0.44, 0.72, -0.54).normalize();
const RADIUS = 235;

export const NOISE = /* glsl */`
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + 1.), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
`;
/** Время неба и земли: одно на всех, ставит его живость уровня. */
export const SKY_TIME = { value: 0 };

function dome(): THREE.Mesh {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uT: SKY_TIME },
    // Небо привязано к глазу: состав длиннее, чем видит камера.
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); }',
    fragmentShader: /* glsl */`uniform float uT; varying vec3 vD; ${NOISE} ${HAZE}
      void main(){
        vec3 d = normalize(vD); float up = d.y;
        vec3 c = mix(vec3(.050, .060, .200), vec3(.012, .016, .070), smoothstep(.05, .85, up));
        // Зарево: слева холодное, справа розовое, прямо по курсу — рыжее от ГигаЧё.
        vec3 haze = hazeAt(d);
        c += haze * exp(-max(up, 0.) * 7.5) * .9; c = mix(c, haze, smoothstep(.015, -.03, up));
        // Звёзды.
        vec2 g = d.xz / max(.15, up + .25) * 34.; vec2 id = floor(g); float s = h21(id); vec2 o = vec2(h21(id + 3.), h21(id + 7.)) * .7 + .15;
        float tw = .6 + .4 * sin(uT * (1. + s * 3.) + s * 40.); c += step(.93, s) * smoothstep(.11, .0, length(fract(g) - o)) * tw * smoothstep(.02, .3, up) * vec3(.9, .95, 1.) * 1.1;
        // Сияние: занавесы, которые медленно дышат.
        if (up > .02) {
          vec2 p = d.xz / (up + .18);
          float w = fbm(p * .7 + vec2(uT * .012, 0.)) * 2.4, band = fbm(vec2(p.x * 1.1 + w, p.y * .35 + uT * .02));
          float cur = smoothstep(.50, .74, band), ray = .55 + .45 * vn(vec2((p.x + w * .6) * 11., uT * .25));
          vec3 a = mix(vec3(.05, .95, .62), vec3(.75, .16, .95), smoothstep(.12, .62, up + band * .2 - .12));
          c += a * cur * ray * smoothstep(.02, .16, up) * smoothstep(1., .45, up) * .85;
        }
        gl_FragColor = vec4(c, 1.); #include <colorspace_fragment>
      }`.replace('#include', '\n#include'),
  });
  const o = new THREE.Mesh(new THREE.SphereGeometry(RADIUS, 48, 28), m);
  o.name = 'sky'; o.renderOrder = -10; o.frustumCulled = false; o.matrixAutoUpdate = false;
  return o;
}

/** Луна-циферблат: 23:59 навсегда. */
function moon(): THREE.Mesh {
  const map = canvasTexture(512, 512, (g, w) => {
    const c = w / 2, q = g.createRadialGradient(c, c, 110, c, c, c); q.addColorStop(0, 'rgba(255,226,170,.6)'); q.addColorStop(0.5, 'rgba(255,170,140,.16)'); q.addColorStop(1, 'rgba(255,160,160,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w);
    g.fillStyle = '#fff2d2'; g.beginPath(); g.arc(c, c, 124, 0, 7); g.fill(); g.fillStyle = '#ecd2a6';
    for (const [x, y, r] of [[-52, -36, 24], [50, -46, 17], [-70, 40, 13], [66, 40, 20], [8, -82, 12], [6, 74, 15]]) { g.beginPath(); g.arc(c + x, c + y, r, 0, 7); g.fill(); }
    g.save(); g.translate(c, c); g.fillStyle = g.strokeStyle = '#5a3a5c';
    for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * Math.PI / 6); g.fillRect(-4, -114, 8, i % 3 ? 13 : 24); g.restore(); }
    g.lineCap = 'round'; for (const [a, l, W] of [[-0.02, 62, 15], [-0.105, 94, 9]] as const) { g.save(); g.rotate(a); g.lineWidth = W; g.beginPath(); g.moveTo(0, 12); g.lineTo(0, -l); g.stroke(); g.restore(); } g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fill();
    g.restore();
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(74, 74), atEye(new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false })));
  m.position.set(0.36, 0.46, -0.81).normalize().multiplyScalar(RADIUS * 0.93); m.lookAt(0, 0, 0); m.renderOrder = -9; m.name = 'moon'; m.frustumCulled = false;
  return m;
}
/** Далёкое держится за глаз, а не за карту: к нему нельзя подъехать. */
export function atEye<T extends THREE.Material>(m: T): T {
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', 'vec4 mvPosition = vec4(mat3(viewMatrix) * (modelMatrix * vec4(transformed, 1.)).xyz, 1.); gl_Position = projectionMatrix * mvPosition;'); };
  m.customProgramCacheKey = () => 'train-at-eye';
  return m;
}
/** Зарево у горизонта в сторону d: им же растворяются земля и дальний город. */
export const HAZE = /* glsl */`
vec3 hazeAt(vec3 d){ float side = d.x * .5 + .5, ahead = smoothstep(.2, 1., -d.z); vec3 z = mix(vec3(.05, .17, .36), vec3(.34, .08, .32), side); return mix(z, vec3(.70, .26, .14), ahead * .5); }
`;

/** Башня ГигаЧё прямо по курсу: сколько ни едь, она всё впереди. */
function capital(): THREE.Mesh {
  const map = canvasTexture(1024, 512, (g, w, h) => {
    const r = ((s: number) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; })(77);
    const tower = (x: number, W: number, H: number, c: string) => { g.fillStyle = c; g.fillRect(x - W / 2, h - H, W, H); for (let y = h - H + 8; y < h - 8; y += 9) for (let k = 0; k < Math.floor(W / 8); k++) if (r() > 0.62) { g.fillStyle = ['#ffc46a', '#ff8f5a', '#6fe6ff', '#ffe9c2'][Math.floor(r() * 4)]; g.globalAlpha = 0.5 + r() * 0.5; g.fillRect(x - W / 2 + 3 + k * 8, y, 4, 4); g.globalAlpha = 1; } };
    for (let i = 0; i < 64; i++) { const x = r() * w, e = 1 - Math.abs(x / w - 0.5) * 1.7; tower(x, 16 + r() * 34, (30 + r() * 110) * Math.max(0.25, e), ['#191544', '#221a52', '#15183f'][i % 3]); }
    // Сама башня: игла с вывеской.
    g.fillStyle = '#120f38'; g.beginPath(); g.moveTo(452, h); g.lineTo(474, 150); g.lineTo(506, 60); g.lineTo(512, 6); g.lineTo(518, 60); g.lineTo(550, 150); g.lineTo(572, h); g.fill();
    for (let y = 160; y < h; y += 12) { g.fillStyle = y % 36 < 12 ? 'rgba(255,60,80,.85)' : 'rgba(255,190,110,.5)'; const W = 60 + (y - 150) * 0.1; g.fillRect(512 - W / 2, y, W, 3); }
    g.font = '900 60px "Arial Black", Impact, "Ubuntu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#ff2f45'; g.shadowBlur = 26; g.fillStyle = '#ff5a5f'; g.fillText('ГигаЧё', 512, 118); g.fillText('ГигаЧё', 512, 118); g.shadowBlur = 0; g.fillStyle = '#fff1ea'; g.fillText('ГигаЧё', 512, 118);
    g.globalCompositeOperation = 'destination-out'; const q = g.createLinearGradient(0, h - 70, 0, h); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,.9)'); g.fillStyle = q; g.fillRect(0, h - 70, w, 70);
    for (const [a, b] of [[0, 160], [w, w - 160]]) { const e = g.createLinearGradient(a, 0, b, 0); e.addColorStop(0, 'rgba(0,0,0,1)'); e.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = e; g.fillRect(Math.min(a, b), 0, 160, h); }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(200, 100), atEye(new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false })));
  m.position.set(-26, 40, -RADIUS * 0.9); m.renderOrder = -8; m.name = 'capital'; m.frustumCulled = false;
  return m;
}

export function createTrainSky(): THREE.Group { const g = new THREE.Group(); g.add(dome(), moon(), capital()); return g; }

/** Отражения для наледи и металла: луна, сияние сверху, натриевые огни по бокам. */
export function trainEnvironment(): THREE.DataTexture {
  const w = 128, h = 64, data = new Uint16Array(w * h * 4), half = THREE.DataUtils.toHalfFloat, c = new THREE.Color();
  const top = new THREE.Color('#27407e'), mid = new THREE.Color('#5a4a9c'), low = new THREE.Color('#38407a'), green = new THREE.Color('#39ffb0'), amber = new THREE.Color('#ffae55'), pink = new THREE.Color('#ff5fc0'), moonlight = new THREE.Color('#fff2d2');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = (x + 0.5) / w, el = ((y + 0.5) / h - 0.5) * 180;
    c.copy(el > 0 ? mid : low); if (el > 0) c.lerp(top, Math.min(1, el / 45)); else c.lerp(mid, Math.max(0, 1 + el / 24));
    if (el > 30 && el < 62) c.lerp(green, 0.4 * Math.max(0, Math.sin(u * 19 + Math.sin(el * 0.3) * 1.4)));
    if (el > 3 && el < 9 && Math.floor(u * 22) % 3 === 0) c.copy(Math.floor(u * 22) % 2 ? amber : pink).multiplyScalar(1.8);
    if (Math.hypot((u - 0.36) * 360, el - 30) < 9) c.copy(moonlight).multiplyScalar(5);
    const o = (y * w + x) * 4; data[o] = half(c.r); data[o + 1] = half(c.g); data[o + 2] = half(c.b); data[o + 3] = half(1);
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.LinearSRGBColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true;
  return t;
}
