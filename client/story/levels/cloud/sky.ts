/** Вечное закатное небо: солнце в дымке, перистые облака, гряды кучевых у горизонта и облачное море под ногами. */
import * as THREE from 'three';
import { AIR, DISC, HAZE, NOISE } from './air';

const RADIUS = 240;

function dome(): THREE.Mesh {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: AIR,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); }',
    fragmentShader: /* glsl */`uniform float uT; varying vec3 vD; ${NOISE} ${HAZE}
      // Гряда кучевых: силуэт из шума по азимуту, кромка к солнцу горит.
      vec4 bank(vec3 d, float a, float base, float tall, float freq, float seed, vec3 lit, vec3 shade){
        float n = fbm(vec2(a * freq + seed, seed * 3.1 + uT * .002)), big = fbm(vec2(a * freq * .35 + seed * 1.7, 4.));
        float top = base + tall * (n * .62 + big * .7 - .32), h = top - d.y;
        float puff = fbm(vec2(a * freq * 3.2 + seed, d.y * 26. - n * 2.)), edge = smoothstep(-.004, .012, h + (puff - .5) * .03);
        float rim = smoothstep(.055, .0, h + (puff - .5) * .05), body = smoothstep(.0, .16, h) ;
        vec3 c = mix(lit, shade, clamp(body + (.55 - puff) * 1.1, 0., 1.)); c = mix(c, lit * 1.25, rim * .8);
        return vec4(c, edge);
      }
      void main(){
        vec3 d = normalize(vD); float up = d.y, s = max(0., dot(d, uSun)), a = atan(d.x, -d.z);
        vec3 haze = hazeAt(d);
        vec3 c = mix(vec3(.46, .19, .37), vec3(.135, .125, .43), smoothstep(.05, .42, up)); c = mix(c, vec3(.030, .055, .235), smoothstep(.35, .95, up));
        c = mix(haze, c, smoothstep(-.02, .24, up));
        // Ореол и диск.
        c += vec3(.75, .33, .10) * pow(s, 8.) * .55 + vec3(1., .62, .26) * pow(s, 60.) * .7;
        float disc = smoothstep(.99905, .99945, s); c = mix(c, vec3(6., 4., 1.9), disc * smoothstep(-.03, .03, up));
        // Лучи веером от солнца.
        vec3 r = normalize(cross(uSun, vec3(0., 1., 0.))), q = cross(r, uSun); float ang = atan(dot(d, q), dot(d, r));
        c += vec3(.8, .42, .16) * pow(s, 4.) * smoothstep(.45, .8, fbm(vec2(ang * 5., 3.) + vec2(0., uT * .01))) * .24 * smoothstep(-.05, .1, up);
        // Перистые, вытянутые ветром, и рябь повыше.
        if (up > .03) {
          vec2 p = d.xz / (up + .12);
          float w = fbm(p * .5 + 3.), ci = fbm(vec2(p.x * .55 + w * 1.2 + uT * .004, p.y * 1.9 + w)), rip = fbm(p * vec2(2.6, 5.2) + vec2(uT * .01, 0.));
          vec3 lit = mix(vec3(.72, .34, .40), vec3(1.15, .62, .30), pow(s, 2.));
          c = mix(c, lit, smoothstep(.50, .82, ci) * smoothstep(.03, .2, up) * smoothstep(1., .4, up) * .72);
          c = mix(c, lit, smoothstep(.58, .8, rip) * smoothstep(.42, .62, w) * smoothstep(.1, .3, up) * .35);
        }
        // Первая звезда уже на службе.
        vec2 g = d.xz / max(.2, up) * 22.; vec2 id = floor(g); float st = h21(id); c += step(.965, st) * smoothstep(.09, 0., length(fract(g) - .5)) * smoothstep(.45, .85, up) * .8;
        vec4 b = bank(d, a, .055, .17, 2.6, 7.3, vec3(.86, .44, .32), vec3(.27, .15, .40)); c = mix(c, mix(b.rgb, haze, .34), b.a * .92);
        b = bank(d, a, .012, .11, 4.4, 2.1, vec3(1.0, .52, .28), vec3(.38, .17, .33)); c = mix(c, mix(b.rgb, haze, .2), b.a);
        c = mix(c, haze, smoothstep(.03, -.05, up));
        // В туче неба нет: клубится тьма, вспышки подсвечивают её изнутри.
        float k = fbm(vec2(a * 3. + uT * .05, up * 5. - uT * .03)); vec3 dark = mix(vec3(.008, .008, .032), vec3(.055, .048, .13), k) + uFlash * vec3(.30, .34, .66) * smoothstep(.35, .75, k);
        c = mix(c, dark, uStorm);
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const o = new THREE.Mesh(new THREE.SphereGeometry(RADIUS, 48, 32), m);
  o.name = 'sky'; o.renderOrder = -10; o.frustumCulled = false; o.matrixAutoUpdate = false;
  return o;
}

/** Высота облачного моря в среднем и размах его холмов. */
export const SEA_Y = -15.5;
/** Облачное море: круглая сетка ездит за глазом, холмы стоят на месте. */
function sea(): THREE.Mesh {
  const rings = 58, segs = 84, pos: number[] = [0, 0, 0], idx: number[] = [];
  for (let i = 1; i <= rings; i++) for (let k = 0; k < segs; k++) { const r = RADIUS * 0.985 * (i / rings) ** 1.75, a = (k / segs) * Math.PI * 2; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); }
  const at = (i: number, k: number) => 1 + (i - 1) * segs + (k % segs);
  for (let k = 0; k < segs; k++) { idx.push(0, at(1, k + 1), at(1, k)); for (let i = 1; i < rings; i++) idx.push(at(i, k), at(i, k + 1), at(i + 1, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const HILLS = /* glsl */`
    float bil(vec2 p){ float a = .55, s = 0.; for (int i = 0; i < 3; i++) { float n = 1. - abs(vn(p) * 2. - 1.); s += a * n * n; p = p * 2.17 + 9.3; a *= .42; } return s; }
    float hills(vec2 p){ vec2 q = p * .020 + vec2(uT * .010, uT * .004); return bil(q + fbm(q * .7) * .9) * 7.5 + vn(p * .008) * 7. - 6.; }`;
  const m = new THREE.ShaderMaterial({
    fog: false, uniforms: AIR,
    vertexShader: /* glsl */`uniform float uT; varying vec3 vW; ${NOISE} ${HILLS}
      void main(){ vec3 w = vec3(position.x + cameraPosition.x, ${SEA_Y.toFixed(2)}, position.z + cameraPosition.z); w.y += hills(w.xz) * smoothstep(${(RADIUS * 0.95).toFixed(1)}, 90., length(position.xz)); vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: /* glsl */`uniform float uT; varying vec3 vW; ${NOISE} ${HAZE} ${HILLS}
      void main(){
        vec3 v = vW - cameraPosition; float dist = length(v.xz); vec3 d = normalize(v);
        float e = 1.1 + dist * .012, h = hills(vW.xz), hx = hills(vW.xz + vec2(e, 0.)), hz = hills(vW.xz + vec2(0., e));
        vec3 n = normalize(vec3(h - hx, e * .9, h - hz)), l = normalize(vec3(uSun.x, .34, uSun.z));
        float dif = clamp(dot(n, l) * .62 + .38, 0., 1.), tall = smoothstep(-6., 5., h), fuzz = fbm(vW.xz * .22 + vec2(uT * .03, 0.));
        vec3 low = vec3(.135, .085, .32), mid = vec3(.52, .21, .31), hi = vec3(1.0, .60, .42);
        vec3 c = mix(low, mid, smoothstep(.12, .62, dif * .75 + tall * .35)); c = mix(c, hi, smoothstep(.5, 1.05, dif * .8 + tall * .42 + (fuzz - .5) * .22));
        // Просвет солнца сквозь гребни.
        float back = pow(max(0., dot(d, normalize(vec3(uSun.x, -.05, uSun.z)))), 5.); c += vec3(.72, .28, .07) * back * (.35 + .65 * tall);
        vec3 haze = hazeAt(d); c = mix(c, haze, smoothstep(40., ${(RADIUS * 0.9).toFixed(1)}, dist) * .96);
        c = mix(c, haze, uStorm);
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const o = new THREE.Mesh(g, m); o.name = 'sea'; o.frustumCulled = false; o.renderOrder = -8; o.matrixAutoUpdate = false;
  return o;
}
export function createCloudSky(): THREE.Group { const g = new THREE.Group(); g.add(dome(), sea()); return g; }

/** Отражения для мрамора и золота: синее сверху, персиковое по кругу, солнце слепит. */
export function cloudEnvironment(): THREE.DataTexture {
  const w = 128, h = 64, data = new Uint16Array(w * h * 4), half = THREE.DataUtils.toHalfFloat, c = new THREE.Color(), d = new THREE.Vector3();
  const top = new THREE.Color('#7f97e8'), mid = new THREE.Color('#e0b4dc'), rim = new THREE.Color('#ffc09a'), low = new THREE.Color('#d79fb4'), gold = new THREE.Color('#ffdf9a');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const el = ((y + 0.5) / h - 0.5) * Math.PI, az = ((x + 0.5) / w - 0.5) * Math.PI * 2; d.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    const e = Math.sin(el), s = Math.max(0, d.dot(DISC));
    if (e > 0) c.copy(rim).lerp(mid, Math.min(1, e * 3.2)).lerp(top, Math.min(1, Math.max(0, e - 0.25) * 1.6)); else c.copy(rim).lerp(low, Math.min(1, -e * 2.4));
    c.lerp(gold, 0.6 * s ** 6).multiplyScalar(0.8 + 2.4 * s ** 50);
    const o = (y * w + x) * 4; data[o] = half(c.r); data[o + 1] = half(c.g); data[o + 2] = half(c.b); data[o + 3] = half(1);
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.LinearSRGBColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true;
  return t;
}
