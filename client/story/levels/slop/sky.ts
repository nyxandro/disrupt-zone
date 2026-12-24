/** Небо и даль: рассвет, который нейросеть перекрутила в завитки, море пикселей внизу, два солнца и острова до горизонта. */
import * as THREE from 'three';
import { canvasTexture } from '../../../gfx/kit';
import { dot, line } from '../../../world/props/paint';

export const SLOP_SUN = new THREE.Vector3(0.42, 0.76, 0.5).normalize();
/** Общие часы неба, моря, реки и травы; двигает life. */
export const SLOP_TIME = { value: 0 };
/** Дальняя граница камеры — 260 м: небо и море ездят вместе с глазом чуть ближе неё. */
const FAR = 240;
const follow = (m: THREE.Object3D, y: boolean, off = new THREE.Vector3()) => { m.onBeforeRender = (_r, _s, cam) => { m.position.set(cam.matrixWorld.elements[12] + off.x, y ? cam.matrixWorld.elements[13] + off.y : m.position.y, cam.matrixWorld.elements[14] + off.z); m.updateMatrix(); m.matrixWorld.copy(m.matrix); }; };
/** Уровень моря: ниже него упавшего уже не видно. */
export const SEA = -1.5;

export const NOISE = /* glsl */`
float h21(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + 1.), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
`;
/** Цвет неба по высоте: им же красятся море и дымка у горизонта. */
export const RAMP = /* glsl */`
vec3 ramp(float h){ vec3 c = mix(vec3(1.0, .52, .22), vec3(1., .30, .46), smoothstep(0., .13, h)); c = mix(c, vec3(.78, .20, .70), smoothstep(.10, .30, h)); c = mix(c, vec3(.16, .42, .86), smoothstep(.28, .60, h)); return mix(c, vec3(.03, .50, .68), smoothstep(.55, 1., h)); }
`;

function dome(): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.SphereGeometry(FAR, 40, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uT: SLOP_TIME, uSun: { value: new THREE.Vector3(-0.42, 0.3, -0.86).normalize() } },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float uT; uniform vec3 uSun; varying vec3 vD; ${NOISE} ${RAMP}
      void main(){ vec3 d = normalize(vD); float h = max(d.y, 0.); vec3 c = ramp(h);
        // Облака закручены: шум сдвинут шумом, полосы — как у Ван Гога, если бы он был видеокартой.
        vec2 p = d.xz / (abs(d.y) + .34) * 1.5; float t = uT * .012; vec2 q = vec2(fbm(p + t), fbm(p + vec2(5.2, 1.3) - t)); float f = fbm(p + q * 2.3 + t);
        float band = smoothstep(.42, .72, f), thin = smoothstep(.0, .06, abs(sin(f * 21.)) - .82);
        c = mix(c, mix(vec3(1., .74, .46), vec3(1., .56, .80), q.x * 1.3), band * .62 * smoothstep(.0, .16, h)); c = mix(c, vec3(.32, .92, .86), smoothstep(.52, .78, q.y) * .42 * smoothstep(.12, .4, h)); c += vec3(.35, .20, .30) * thin * band * .5;
        float s = max(dot(d, uSun), 0.); c += vec3(1., .55, .25) * pow(s, 9.) * .5 + vec3(1., .8, .5) * pow(s, 60.) * .7;
        // Звёзды-пиксели в зените.
        vec2 g = floor(d.xz * 90.); float st = step(.992, h21(g)) * smoothstep(.62, .9, h); c += st * (.5 + .5 * sin(uT * 2. + h21(g + 3.) * 40.));
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  m.name = 'sky'; m.renderOrder = -10; m.frustumCulled = false; follow(m, true);
  return m;
}

/** Второе солнце, лишнее: улыбается, но глаз у него три. */
function sun(): THREE.Mesh {
  const map = canvasTexture(512, 512, (g, w) => {
    const c = w / 2, q = g.createRadialGradient(c, c, 60, c, c, c); q.addColorStop(0, 'rgba(255,240,170,1)'); q.addColorStop(0.42, 'rgba(255,190,90,.55)'); q.addColorStop(1, 'rgba(255,120,80,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w);
    // Лучи — пальцы.
    for (let i = 0; i < 13; i++) { g.save(); g.translate(c, c); g.rotate((i / 13) * 6.283); g.fillStyle = '#ffd86a'; g.beginPath(); g.roundRect(-13, -196 + (i % 2) * 18, 26, 90, 13); g.fill(); g.fillStyle = '#fff2c0'; g.beginPath(); g.roundRect(-8, -190 + (i % 2) * 18, 16, 20, 8); g.fill(); g.restore(); }
    dot(g, c, c, 118, '#ffe37a', '#ff9a3a', 8); for (const [x, y, r] of [[-44, -22, 17], [44, -22, 17], [0, -62, 14]]) { dot(g, c + x, c + y, r, '#fff', '#7a2a5a', 5); dot(g, c + x + 4, c + y + 5, r * 0.5, '#5a1f5a'); }
    g.lineCap = 'round'; g.strokeStyle = '#7a2a5a'; g.lineWidth = 8; g.beginPath(); g.arc(c, c + 14, 52, 0.25, 2.89); g.stroke(); for (let i = 0; i < 9; i++) line(g, [[c - 40 + i * 10, c + 50 + Math.sin(i / 8 * 3.14) * 12], [c - 40 + i * 10, c + 58 + Math.sin(i / 8 * 3.14) * 14]], '#7a2a5a', 3); for (const x of [-74, 74]) dot(g, c + x, c + 24, 15, 'rgba(255,110,110,.6)');
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(58, 58), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  const at = new THREE.Vector3(-0.42, 0.3, -0.86).normalize().multiplyScalar(228);
  m.position.copy(at); m.lookAt(0, 0, 0); m.renderOrder = -9; m.frustumCulled = false; m.name = 'sun'; follow(m, true, at); return m;
}

/** Море пикселей: квадратные волны, у горизонта сливается с небом. */
function sea(): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CircleGeometry(FAR + 6, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: { uT: SLOP_TIME },
    vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT; varying vec3 vP; ${NOISE} ${RAMP}
      void main(){ float far = distance(vP, cameraPosition), size = far < 70. ? 1. : far < 150. ? 2. : 4.; vec2 g = floor(vP.xz / size); vec2 c = (g + .5) * size;
        float n = fbm(c * .045 + vec2(uT * .05, -uT * .03)), w = sin(c.x * .16 + uT * .8 + n * 7.) * .5 + sin(c.y * .13 - uT * .6 + n * 5.) * .5, r = h21(g);
        vec3 col = mix(vec3(.16, .06, .42), vec3(.86, .16, .56), smoothstep(-.8, .9, w + (r - .5) * .5)); col = mix(col, vec3(1., .55, .25), smoothstep(.62, 1.15, w + n * .5 + (r - .5) * .4)); col = mix(col, vec3(.10, .80, .80), step(.93, fract(r * 7. + uT * .12)) * .85);
        vec2 q = abs(fract(vP.xz / size) - .5); col *= 1. - .3 * smoothstep(.40, .5, max(q.x, q.y)) * smoothstep(190., 30., far);
        vec3 sky = ramp(.02); col = mix(col, sky, smoothstep(50., 215., far)); gl_FragColor = vec4(col, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  m.position.y = SEA; m.name = 'sea'; m.renderOrder = -8; m.frustumCulled = false; follow(m, false); return m;
}

export function slopSky(): THREE.Group { const g = new THREE.Group(); g.add(dome(), sun(), sea()); return g; }

/** Отражения: розовый низ, бирюзовый верх, тёплая полоса рассвета. */
export function slopEnvironment(): THREE.DataTexture {
  const w = 128, h = 64, data = new Uint16Array(w * h * 4), half = THREE.DataUtils.toHalfFloat, c = new THREE.Color(), stops: [number, THREE.Color][] = [[-90, new THREE.Color('#6a2a8a')], [-10, new THREE.Color('#e0508a')], [2, new THREE.Color('#ffb070').multiplyScalar(1.5)], [18, new THREE.Color('#ff8ab0').multiplyScalar(1.2)], [45, new THREE.Color('#6fb8e8')], [90, new THREE.Color('#3fc0d0')]];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const el = ((y + 0.5) / h - 0.5) * 180, a = ((x + 0.5) / w) * 6.283; let i = 1; while (i < stops.length - 1 && el > stops[i][0]) i++;
    c.copy(stops[i - 1][1]).lerp(stops[i][1], Math.min(1, Math.max(0, (el - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]))));
    const d = Math.hypot((el - 48) / 16, Math.sin((a - 0.9) / 2) * 5); if (d < 1) c.lerp(new THREE.Color(7, 5.6, 4), (1 - d) * 0.9);
    const o = (y * w + x) * 4; data[o] = half(c.r); data[o + 1] = half(c.g); data[o + 2] = half(c.b); data[o + 3] = half(1);
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.LinearSRGBColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true;
  return t;
}
