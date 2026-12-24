/**
 * Туша Быка: одна сетка, которая плавно переходит из мускулистого торса в мыльный пузырь. Форма единичная, размеры задаёт
 * bullShape через uniform, поэтому то, что видно, совпадает с тем, куда попадают пули.
 */
import * as THREE from 'three';
import { canvasTexture } from '../../../../gfx/kit';
import { block, icon, line, poop, text, type G } from '../../../../world/props/paint';
import { bullFace } from '../art';
import { goldV, star } from '../ink';

const NU = 64, NV = 44;
const bump = (v: number, at: number, w: number) => Math.exp(-(((v - at) / w) ** 2));
/** Во сколько раз торс толще единичного эллипсоида в этом направлении: холка, грудь, талия, круп. */
const muscle = (x: number, y: number, z: number) => 1 + 0.26 * bump(z, -0.5, 0.36) * Math.max(0, y) + 0.12 * bump(z, -0.55, 0.34) * Math.max(0, -y) - 0.13 * bump(z, 0.18, 0.3) + 0.09 * bump(z, 0.7, 0.26) * Math.abs(x) + 0.05 * bump(Math.abs(x), 0.75, 0.2) * bump(z, -0.5, 0.3);

export function hideGeometry(): THREE.BufferGeometry {
  const pos: number[] = [], ball: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
    const p = (i / NU) * Math.PI * 2, t = (j / NV) * Math.PI, x = -Math.sin(p) * Math.sin(t), y = -Math.cos(p) * Math.sin(t), z = -Math.cos(t), k = muscle(x, y, z);
    pos.push(x * k, y * k, z); ball.push(x, y, z); uv.push(i / NU, 1 - j / NV);
    if (i && j) { const a = j * (NU + 1) + i, b = a - 1, c = a - NU - 1, d = c - 1; idx.push(d, b, c, c, b, a); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  // Нормали торса считаем на его настоящих размерах, иначе вытянутое тело блестело бы, как шар.
  const real = g.clone(); real.scale(2.05, 2.2, 3.2); real.computeVertexNormals(); const n = real.getAttribute('normal'); for (let j = 0; j <= NV; j++) { const a = j * (NU + 1), b = a + NU, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; for (const q of [a, b]) n.setXYZ(q, x / l, y / l, z / l); }
  g.setAttribute('normal', n); g.setAttribute('aBall', new THREE.Float32BufferAttribute(ball, 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 9); return g;
}

const side = (g: G, u: number, v: number, W: number, H: number, draw: (g: G) => void) => { g.save(); g.translate(u * W, v * H); g.rotate(u > 0.5 ? -Math.PI / 2 : Math.PI / 2); draw(g); g.restore(); };
/** Шкура: литое золото по швам, бордовый жилет в полоску, клейма раундов, график на боку. */
export const hideMap = () => canvasTexture(2048, 1024, (g, w, h) => {
  const q = g.createLinearGradient(0, 0, w, 0); for (const [k, c] of [[0, '#8a5216'], [0.14, '#c98528'], [0.3, '#f2bd4c'], [0.5, '#ffe08a'], [0.7, '#f2bd4c'], [0.86, '#c98528'], [1, '#8a5216']] as const) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, w, h);
  // Литые пластины с заклёпками.
  g.lineWidth = 7; for (const v of [0.46, 0.62, 0.78, 0.9]) { g.strokeStyle = 'rgba(96,50,8,.55)'; g.beginPath(); for (let i = 0; i <= 60; i++) g.lineTo((i / 60) * w, h * v + Math.sin((i / 60) * Math.PI * 8) * 10); g.stroke(); for (let i = 0; i < 48; i++) { const x = (i / 48) * w, y = h * v + Math.sin((i / 48) * Math.PI * 8) * 10 + 20; g.fillStyle = 'rgba(80,40,6,.6)'; g.beginPath(); g.arc(x + 2, y + 3, 7, 0, 7); g.fill(); g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); } }
  for (let i = 0; i < 8; i++) { const x = ((i + 0.5) / 8) * w; g.strokeStyle = 'rgba(96,50,8,.4)'; g.beginPath(); g.moveTo(x, h * 0.46); g.lineTo(x + 24, h); g.stroke(); }
  // Жилет: от шеи до талии, вырез сверху, на животе пуговицы.
  g.save(); g.beginPath(); g.moveTo(0, h * 0.05); g.lineTo(w * 0.3, h * 0.16); g.quadraticCurveTo(w * 0.42, h * 0.3, w * 0.4, h * 0.44); g.lineTo(0, h * 0.5); g.closePath(); g.moveTo(w, h * 0.05); g.lineTo(w * 0.7, h * 0.16); g.quadraticCurveTo(w * 0.58, h * 0.3, w * 0.6, h * 0.44); g.lineTo(w, h * 0.5); g.closePath(); g.fillStyle = '#8f1f3c'; g.fill(); g.clip();
  for (let i = 0; i < 80; i++) { g.fillStyle = 'rgba(255,214,150,.34)'; g.fillRect((i / 80) * w, 0, 4, h * 0.6); } for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(30,0,12,.16)'; g.fillRect((i / 40) * w + 12, 0, 16, h * 0.6); } g.restore();
  g.strokeStyle = '#ffd97a'; g.lineWidth = 12; for (const s of [0, 1]) { g.beginPath(); const X = (v: number) => (s ? w - v * w : v * w); g.moveTo(X(0), h * 0.05); g.lineTo(X(0.3), h * 0.16); g.quadraticCurveTo(X(0.42), h * 0.3, X(0.4), h * 0.44); g.lineTo(X(0), h * 0.5); g.stroke(); } for (let i = 0; i < 5; i++) for (const x of [10, w - 10]) { g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(x, h * (0.13 + i * 0.08), 19, 0, 7); g.fill(); g.strokeStyle = '#7a4414'; g.lineWidth = 5; g.stroke(); }
  // Бока.
  for (const u of [0.25, 0.75]) {
    side(g, u, 0.33, w, h, (c) => { c.fillStyle = '#ffe9a8'; c.fillRect(-64, -50, 128, 14); block(c, ['IPO'], -60, -36, 120, 62, { color: '#ffe9a8' }); });
    side(g, u, 0.63, w, h, (c) => { c.strokeStyle = '#6a3408'; c.lineWidth = 9; line(c, [[-190, 90], [-110, 30], [-60, 62], [10, -30], [56, 4], [150, -110]], '#12a066', 26); line(c, [[92, -112], [158, -118], [150, -52]], '#12a066', 26); text(c, 'РОСТ ∞', -90, -96, { size: 58, color: '#7a3a0c' }); });
    side(g, u, 0.86, w, h, (c) => { text(c, '$', 0, 0, { size: 150, color: '#8a4a10' }); });
  }
  // Заплатки раундов и пластырь.
  for (const [u, v, s, c, a] of [[0.38, 0.55, 'A', '#c21f3a', 0.2], [0.63, 0.53, 'B', '#12795a', -0.2], [0.41, 0.72, 'C', '#4a3a9a', -0.3], [0.6, 0.73, 'D', '#c26a1e', 0.25]] as const) { g.save(); g.translate(u * w, v * h); g.rotate(a + (u > 0.5 ? -Math.PI / 2 : Math.PI / 2)); g.fillStyle = c; g.fillRect(-46, -46, 92, 92); g.setLineDash([12, 8]); g.strokeStyle = '#fff3d6'; g.lineWidth = 5; g.strokeRect(-38, -38, 76, 76); g.setLineDash([]); text(g, s, 0, 3, { size: 66, color: '#fff3d6' }); g.restore(); }
  for (const [u, v] of [[0.31, 0.73], [0.7, 0.62]] as const) { g.save(); g.translate(u * w, v * h); g.rotate(0.7); for (const r of [0, Math.PI / 2]) { g.save(); g.rotate(r); g.fillStyle = '#ffd3b0'; g.beginPath(); g.roundRect(-50, -15, 100, 30, 14); g.fill(); g.strokeStyle = '#b07a5a'; g.lineWidth = 3; g.stroke(); g.restore(); } g.restore(); }
  icon(g, w * 0.5, h * 0.95, 26, poop);
  // Люк на спине, за которым сердце.
  g.save(); g.translate(w * 0.5, h * 0.435); g.scale(0.62, 1); g.fillStyle = goldV(g, -80, 160); g.beginPath(); g.arc(0, 0, 84, 0, 7); g.fill(); g.strokeStyle = '#6a3408'; g.lineWidth = 10; g.stroke(); star(g, 0, 0, 62, 8, '#fff0c0', '#c98a2a'); g.restore(); void bullFace;
});

export interface HideUniforms { uR: { value: THREE.Vector3 }; uK: { value: number }; uT: { value: number }; uWob: { value: number }; uFlash: { value: number }; uHot: { value: number }; uDim: { value: number } }
const MOVE = /* glsl */`
vec3 nBall = normalize(aBall / uR), nHide = normal * vec3(2.05, 2.2, 3.2) / uR;
objectNormal = normalize(mix(normalize(nHide), nBall, uK));`;
const SHIFT = /* glsl */`
vec3 q = mix(position, aBall, uK) * uR; float w = uWob * (sin(position.x * 5. + uT * 7.3) + sin(position.y * 4.3 - uT * 6.1) + sin(position.z * 3.7 + uT * 5.2)) * .333;
transformed = q * (1. + w); vHide = aBall;`;
const HEAD = 'attribute vec3 aBall; uniform vec3 uR; uniform float uK, uT, uWob; varying vec3 vHide;';
/** Краска: золото, которое с надуванием становится мыльной плёнкой. */
export function hideMaterial(map: THREE.Texture): { paint: THREE.MeshStandardMaterial; depth: THREE.MeshDepthMaterial; u: HideUniforms } {
  const u: HideUniforms = { uR: { value: new THREE.Vector3(2, 2, 3) }, uK: { value: 0 }, uT: { value: 0 }, uWob: { value: 0 }, uFlash: { value: 0 }, uHot: { value: 0 }, uDim: { value: 1 } };
  const paint = new THREE.MeshStandardMaterial({ map, roughness: 0.26, metalness: 0.5 });
  paint.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${HEAD}`).replace('#include <beginnormal_vertex>', `vec3 objectNormal = vec3(normal);\n${MOVE}`).replace('#include <begin_vertex>', `vec3 transformed;\n${SHIFT}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uK, uT, uFlash, uHot, uDim; varying vec3 vHide;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        float fres = pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 1.6), film = clamp(uK, 0., 1.);
        vec3 soap = .55 + .45 * cos(6.2832 * (fres * 1.5 + vHide.y * .35 + uT * .11 + vec3(0., .33, .67)));
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb, vec3(1., .62, .5), .35) * (.75 + soap * .5), film * .75); diffuseColor.rgb *= uDim;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += soap * fres * film * 1.15 + diffuseColor.rgb * fres * .45 + vec3(1., .16, .06) * uHot * (.12 + fres * .7) + vec3(uFlash) * vec3(1., .92, .7);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .07, film);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mix(metalness, .15, film);');
  };
  paint.customProgramCacheKey = () => 'vc-hide';
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${HEAD}`).replace('#include <begin_vertex>', `vec3 transformed;\n${SHIFT}`); }; depth.customProgramCacheKey = () => 'vc-hide-depth';
  return { paint, depth, u };
}
