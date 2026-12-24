/** Шкура кита: одна развёртка вокруг туловища, на ней — заплаты, клёпка, иллюминаторы и бухгалтерия. Рядом — его же светящийся слой. */
import * as THREE from 'three';
import { canvasTexture } from '../../../../gfx/kit';
import { block, icon, line, rr, skull, text, dot, type G } from '../../../../world/props/paint';
import { blotches, fill, grain, rng } from '../../../../world/skins/paint';
import { AIR } from '../air';
import { GOLD, GOLD_D, INK } from '../art';

const W = 2048, H = 1024;
/** По горизонтали — от носа к хвосту, по вертикали — от хребта (верх и низ листа) к брюху (середина). */
function paint(glow: boolean) {
  return canvasTexture(W, H, (g) => {
    const r = rng(23), mirror = (fn: (y: (v: number) => number, s: 1 | -1) => void) => { fn((v) => v * H, 1); fn((v) => (1 - v) * H, -1); };
    if (glow) {
      fill(g, '#000', 0, 0, W, H);
      mirror((y) => { for (let i = 0; i < 26; i++) { const x = 520 + i * 46; if (i % 7 === 3) continue; dot(g, x, y(0.262), 11, i % 5 === 2 ? '#7ff0ff' : '#ffc46a'); } });
      return;
    }
    // Спина — индиго, бока — бирюза, брюхо — персиковое с бороздами.
    const q = g.createLinearGradient(0, 0, 0, H); for (const [k, c] of [[0, '#2b2f74'], [0.14, '#34449a'], [0.27, '#2f78a8'], [0.35, '#5fb0c4'], [0.4, '#f0cfc0'], [0.5, '#fbe2d2'], [0.6, '#f0cfc0'], [0.65, '#5fb0c4'], [0.73, '#2f78a8'], [0.86, '#34449a'], [1, '#2b2f74']] as const) q.addColorStop(k, c);
    g.fillStyle = q; g.fillRect(0, 0, W, H); blotches(g, W, H, 46, ['rgba(255,255,255,.07)', 'rgba(20,14,70,.12)', 'rgba(120,220,230,.08)'], 40, 200, 9);
    for (let i = 0; i < 15; i++) { const y = (0.405 + i * 0.0136) * H; fill(g, 'rgba(150,80,90,.38)', 120, y, 1050, 5); fill(g, 'rgba(255,250,240,.6)', 120, y + 5, 1050, 3); }
    // Пятна косатки-должника и шрамы от налоговой.
    mirror((y) => { for (let i = 0; i < 60; i++) { const x = r() * W, v = 0.04 + r() * 0.24, s = 4 + r() * 13; g.fillStyle = 'rgba(170,220,235,.32)'; g.beginPath(); g.ellipse(x, y(v), s * 1.4, s, r(), 0, 7); g.fill(); } });
    for (const x of [300, 700, 1100, 1480, 1760]) { fill(g, 'rgba(14,12,56,.5)', x, 0, 7, H); fill(g, 'rgba(180,220,255,.28)', x + 7, 0, 3, H); for (let i = 0; i < 40; i++) dot(g, x - 11, (i + 0.5) * H / 40, 4.6, '#c9a052'); }
    mirror((y) => { fill(g, GOLD_D, 460, y(0.262) - 25, 1270, 50); fill(g, GOLD, 460, y(0.262) - 21, 1270, 36); for (let i = 0; i < 26; i++) { const x = 520 + i * 46; dot(g, x, y(0.262), 16, '#7a4a1c'); dot(g, x, y(0.262), 12, i % 7 === 3 ? '#20244e' : '#ffdc9a'); } });
    // Заплаты с подписями; нижняя половина листа — правый борт, там развёртка перевёрнута.
    const patch = (x: number, v: number, w: number, h: number, c: string, a: number, draw: (g: G) => void) => mirror((y, s) => { g.save(); g.translate(x, y(v)); g.rotate((s < 0 ? Math.PI : 0) + a); rr(g, -w / 2, -h / 2, w, h, 8, c, INK, 4); g.setLineDash([11, 8]); g.strokeStyle = '#fff3d8'; g.lineWidth = 4; g.strokeRect(-w / 2 + 9, -h / 2 + 9, w - 18, h - 18); g.setLineDash([]); draw(g); g.restore(); });
    patch(860, 0.165, 210, 96, '#e0604a', 0.08, (c) => block(c, ['ПЕНЯ 40 %'], -88, -32, 176, 64)); patch(1240, 0.15, 170, 110, '#7a4aa8', -0.1, (c) => icon(c, 0, 0, 38, skull)); patch(1560, 0.17, 190, 90, '#e8b04a', 0.06, (c) => block(c, ['НДС С ВОЗДУХА'], -80, -30, 160, 60, { color: INK })); patch(620, 0.33, 150, 74, '#fff3e0', -0.06, (c) => block(c, ['б/у'], -56, -26, 112, 52, { color: '#d0453a' }));
    mirror((y, s) => { g.save(); g.translate(1330, y(0.335)); g.rotate(s < 0 ? Math.PI : 0); text(g, 'СЧЁТ № 000 000 001 · К ОПЛАТЕ', 0, 0, { size: 46, color: 'rgba(255,248,232,.85)', max: 720 }); g.restore(); });
    for (let i = 0; i < 12; i++) { const x = 200 + r() * 1700, y = (0.06 + r() * 0.2) * H; line(g, [[x, y], [x + 60 + r() * 80, y + 14 - r() * 28]], 'rgba(220,235,250,.4)', 4); }
    grain(g, W, H, 8);
  });
}
let maps: { map: THREE.Texture; lit: THREE.Texture } | null = null;
const sheets = () => (maps ??= { map: paint(false), lit: paint(true) });
/** Контровой свет от солнца и вспышка попадания: одинаково у шкуры и у железа. */
export function rimmed(m: THREE.MeshStandardMaterial, key: string): { flash: { value: number }; heat: { value: number } } {
  const flash = { value: 0 }, heat = { value: 0 }, hook = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    hook.call(m, s, r); s.uniforms.uFlash2 = flash; s.uniforms.uHeat = heat; s.uniforms.uDisc = AIR.uSun;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFlash2, uHeat; uniform vec3 uDisc;')
      .replace('#include <opaque_fragment>', '{ vec3 vv = normalize(vViewPosition), sd = normalize((viewMatrix * vec4(uDisc, 0.)).xyz); float rim = pow(1. - abs(dot(normal, vv)), 2.6); outgoingLight += (diffuseColor.rgb * .5 + vec3(.16, .11, .18)) * rim * .55 + vec3(1., .52, .22) * rim * pow(max(0., dot(-vv, sd)), 2.) * .9 + vec3(1., .20, .04) * uHeat * (.03 + rim * .55) + vec3(uFlash2); }\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => `cloud-whale-${key}`;
  return { flash, heat };
}
export function hide(): { m: THREE.MeshStandardMaterial; flash: { value: number }; heat: { value: number } } {
  const { map, lit } = sheets(), m = new THREE.MeshStandardMaterial({ map, emissiveMap: lit, emissive: '#ffffff', emissiveIntensity: 2.2, roughness: 0.38, metalness: 0.04 });
  return { m, ...rimmed(m, 'hide') };
}
