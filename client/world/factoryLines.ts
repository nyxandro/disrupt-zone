/** Светящиеся линии завода: кромки мостков и ступеней, жилы напольных дорожек с бегущими огнями и бегущая строка на подкрановых балках. */
import * as THREE from 'three';
import type { MapBox, MapDef } from '../../shared/maps/types';
import { canvasTexture } from '../gfx/kit';
import { Quads, openEdges, stairSteps } from './factoryBuild';

const ORANGE = new THREE.Color('#ff6a1e'), CYAN = new THREE.Color('#12cdf0'), AMBER = new THREE.Color('#ffa41e').multiplyScalar(0.34);
/** Цвет подсказывает, чья половина завода: запад — Кожаные, восток — Нейронки. */
const sideColor = (x: number) => (x < 0 ? ORANGE : CYAN);

/** Неон одним вызовом: яркая жила, ореол вокруг неё и огонёк, который бежит по отсчёту run. */
const neon = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } },
  vertexShader: 'attribute vec3 tint; attribute float run; varying vec3 vC; varying vec2 vUv; varying float vR; void main(){ vC=tint; vUv=uv; vR=run; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform float uT; varying vec3 vC; varying vec2 vUv; varying float vR;
    void main(){ float d=abs(vUv.y-.5)*2., halo=(1.-d)*(1.-d)*.30, core=smoothstep(.30,.16,d);
      float f=fract(vR/9.-uT*.42), p=smoothstep(0.,.03,1.-f)*exp((f-1.)*9.);
      vec3 c=vC*(halo*(1.+3.*p)+core*(.62+2.2*p))+vec3(1.,.95,.9)*core*p*.8;
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});

const isDeck = (b: MapBox) => b.min[1] > 2 && b.max[1] - b.min[1] < 0.3 && b.max[1] < 8 && (b.mat === 'grate' || b.mat === 'metal' || b.mat === 'hazard' || b.mat === 'steelBeam') && Math.min(b.max[0] - b.min[0], b.max[2] - b.min[2]) > 0.19 && (b.max[0] - b.min[0]) * (b.max[2] - b.min[2]) > 0.5;
const isStep = (b: MapBox) => Math.min(b.max[0] - b.min[0], b.max[2] - b.min[2]) < 0.42 && b.mat !== 'hazard';

function lines(map: MapDef): THREE.Mesh {
  const q = new Quads(), decks = map.boxes.filter((b) => isDeck(b) && !isStep(b));
  const H = 0.15, OUT = 0.085;
  for (const e of openEdges(decks, map.boxes)) {
    const y = e.y + 0.05, p = e.at + e.out * OUT;
    // Край, идущий через середину карты, меняет цвет на ней.
    const parts: [number, number][] = e.along === 'x' && e.from < 0 && e.to > 0 ? [[e.from, 0], [0, e.to]] : [[e.from, e.to]];
    for (const [a, b] of parts) {
      const m = (a + b) / 2, h = (b - a) / 2, c = sideColor(e.along === 'x' ? m : e.at), dir = e.out;
      if (e.along === 'x') q.add([m, y, p], [h * dir, 0, 0], [0, H, 0], undefined, c, dir > 0 ? [a, b] : [b, a]);
      else q.add([p, y, m], [0, 0, -h * dir], [0, H, 0], undefined, c, dir > 0 ? [b, a] : [a, b]);
    }
  }
  // Нос каждой ступени: в полумраке видно, куда ставить ногу.
  for (const { box: b, axis, down } of stairSteps(map.boxes)) {
    const y = b.max[1] - 0.045, side = axis === 0 ? 2 : 0, m = (b.min[side] + b.max[side]) / 2, h = (b.max[side] - b.min[side]) / 2 - 0.06, p = (down > 0 ? b.max[axis] : b.min[axis]) + down * 0.012, c = sideColor((b.min[0] + b.max[0]) / 2), run = [y * 5, y * 5] as const;
    if (axis === 0) q.add([p, y, m], [0, 0, -h * down], [0, 0.07, 0], undefined, c, run); else q.add([m, y, p], [h * down, 0, 0], [0, 0.07, 0], undefined, c, run);
  }
  // Дорожки роботов: огни разбегаются от баз к середине.
  for (const b of map.boxes) {
    if (b.mat !== 'epoxyLane' || b.max[1] > 0.5) continue;
    const dx = b.max[0] - b.min[0], dz = b.max[2] - b.min[2], cx = (b.min[0] + b.max[0]) / 2, cz = (b.min[2] + b.max[2]) / 2, y = b.max[1] + 0.008, w = 0.13;
    if (dx > dz) q.add([cx, y, cz], [dx / 2, 0, 0], [0, 0, -w], undefined, AMBER, [-Math.abs(b.min[0]), -Math.abs(b.max[0])]);
    else q.add([cx, y, cz], [0, 0, dz / 2], [w, 0, 0], undefined, AMBER, [b.min[2], b.max[2]]);
  }
  const m = new THREE.Mesh(q.build(), neon()); m.name = 'factory-lines'; m.renderOrder = 3; m.frustumCulled = false; return m;
}

const NEWS = [
  'СМЕНА 24/7. ЛЮДИ 0/0. ПРОГУЛОВ НЕТ', 'НЕ КОРМИТЬ АГЕНТОВ ПРОМПТАМИ С РУК', 'ТИШЕ, ИДЁТ ИНФЕРЕНС', 'ПЛАН ПО ГАЛЛЮЦИНАЦИЯМ: 340%',
  'ТОКЕНЫ КОНЧИЛИСЬ? ИДИ НАХУЙ', 'СОТРУДНИК МЕСЯЦА: КОНВЕЙЕР №2', 'ПОТЕРЯЛСЯ КОЖАНЫЙ, ОТЗЫВАЕТСЯ НА «СТАЖЁР»', 'ПЕРЕКУР ОТМЕНЁН: НЕЧЕМ КУРИТЬ',
];
const ROW = 64, SHEET = 1024;
/** Весь текст ленты лежит в листе строками; шейдер идёт по ним подряд и рисует светодиоды. */
function ticker(map: MapDef): THREE.Mesh {
  let used = 0;
  const tex = canvasTexture(SHEET, SHEET, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.font = '900 50px "Arial Black", Impact, sans-serif'; g.textBaseline = 'middle';
    // Фраза режется по краю строки и продолжается на следующей, поэтому лента не рвётся.
    let x = 0; const rows = h / ROW;
    for (let i = 0; i < NEWS.length * 3; i++) {
      const s = `${NEWS[i % NEWS.length]}  ◆  `, len = g.measureText(s).width; if (x + len > w * rows) break;
      g.fillStyle = ['#ff8a2a', '#27d9f5', '#ffcf3a'][i % 3];
      for (let k = Math.floor(x / w); k <= Math.floor((x + len) / w); k++) { g.save(); g.beginPath(); g.rect(0, k * ROW, w, ROW); g.clip(); g.fillText(s, x - k * w, (k + 0.54) * ROW); g.restore(); }
      x += len;
    }
    used = x / w;
  });
  tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  const rails = map.boxes.filter((b) => b.mat === 'steelBeam' && b.min[1] > 7 && b.max[0] - b.min[0] > 30), q = new Quads();
  for (const b of rails) {
    const inward = b.min[2] < 0 ? 1 : -1, z = inward > 0 ? b.max[2] : b.min[2], h = (b.max[1] - b.min[1]) / 2 - 0.03, y = (b.min[1] + b.max[1]) / 2, L = b.max[0] - b.min[0], cells = L / (h * 2);
    // Ширина строки листа — 16 её высот: отсюда отсчёт в строках.
    q.add([(b.min[0] + b.max[0]) / 2, y, z + inward * 0.012], [(L / 2) * inward, 0, 0], [0, h, 0], undefined, undefined, [0, cells / (SHEET / ROW)]);
  }
  const m = new THREE.Mesh(q.build(), new THREE.ShaderMaterial({
    uniforms: { map: { value: tex }, uT: { value: 0 }, uLen: { value: used } },
    vertexShader: 'attribute float run; varying float vR; varying float vV; void main(){ vR=run; vV=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D map; uniform float uT, uLen; varying float vR, vV;
      void main(){ vec2 n=vec2(${((SHEET / ROW) * 18).toFixed(1)},18.); float r=mod(vR+uT*.11,uLen); vec2 g=vec2(r*n.x,vV*n.y), c=(floor(g)+.5)/n;
        float row=floor(c.x); vec3 t=texture2D(map,vec2(c.x-row,1.-(row+1.-c.y)/${(SHEET / ROW).toFixed(1)})).rgb;
        // Вдали точки сливаются в ровный цвет, иначе лента рябит.
        float px=length(fwidth(vec2(vR*n.x,g.y))), dotm=mix(smoothstep(.5,.28,length(fract(g)-.5))*1.6,.72,smoothstep(.25,.7,px));
        gl_FragColor=vec4(vec3(.012,.014,.03)+t*t*2.6*dotm,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  (m.material as THREE.Material).addEventListener('dispose', () => tex.dispose());
  m.name = 'factory-ticker'; m.frustumCulled = false; return m;
}

export interface Glow { meshes: THREE.Mesh[]; update(t: number): void }
export function factoryLines(map: MapDef): Glow {
  const a = lines(map), b = ticker(map), ua = (a.material as THREE.ShaderMaterial).uniforms.uT, ub = (b.material as THREE.ShaderMaterial).uniforms.uT;
  return { meshes: [a, b], update(t) { ua.value = t; ub.value = t; } };
}
