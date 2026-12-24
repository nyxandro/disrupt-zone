/** Жопатэ-5: белый робот с кинескопом вместо головы, вентилятором в груди, развевающимся галстуком, пломбами, наклейками и хвостом-шнуром. */
import * as THREE from 'three';
import { MOVE } from '../../../shared/config';
import { gBox } from '../../gfx/kit';
import { label } from '../model/atlas';
import { Body, SIDES, chrome, jersey, lit, metal, paper, rubbery, shell, suf, teamLook, tubeRings, vinyl } from '../model/body';
import { hem } from '../model/cloth';
import { Profile, column, moved } from '../model/field';
import { hand } from '../model/hand';
import { sneaker } from '../model/shoe';
import type { P3, Ring } from '../model/shapes';
import { HeadShape, ball, cyl, grid, loft, ringGeo, tube } from '../model/shapes';
import type { MakePlan } from './index';
import { disc, flat, plaque, warp } from './parts';

export const zhpt: MakePlan = (hero) => {
  const b = new Body(hero), { s, atlas } = b, c = b.def.colors, white = shell('#e3e8ed', 0.24), panel = shell('#d3dbe3', 0.34), rubber = rubbery('#2b3640', 0.6), green = shell(c.accent, 0.28), steel = metal('#aab4c0', 0.32), dark = shell('#1a242c', 0.3), silk = jersey('#12a57f');
  const at = (bone: string, P: P3): THREE.Vector3 => s.world(bone).clone().add(new THREE.Vector3(...P));
  /** Винт под крестовую отвёртку, лицом к -Z. */
  const screw = (bone: string, x: number, y: number, z: number, r = 0.0058, turn = 0.4) => { disc(b, bone, [x, y, z], r, 0.004, steel, 8); for (const a of [0, Math.PI / 2]) s.add(gBox(r * 1.5, r * 0.32, 0.001, 0), vinyl('#39434d', 0.6), { bone, at: [x, y, z - 0.0021], rot: [0, 0, turn + a] }); };

  // Корпус: грудной короб, гофра-поясница, тазовый короб.
  const front = atlas.add(480, 440, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#aebac5'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(0, h * 0.52); g.lineTo(w * 0.17, h * 0.52); g.lineTo(w * 0.21, h * 0.6); g.moveTo(w, h * 0.52); g.lineTo(w * 0.83, h * 0.52); g.lineTo(w * 0.79, h * 0.6); g.moveTo(w * 0.22, 0); g.lineTo(w * 0.22, h * 0.16); g.moveTo(w * 0.78, 0); g.lineTo(w * 0.78, h * 0.16); g.stroke();
    label(g, '99%', w * 0.845, h * 0.25, 44, c.accent, 110); label(g, 'УВЕРЕН', w * 0.845, h * 0.345, 20, '#51606c', 100);
    g.fillStyle = '#2b3640'; for (let i = 0; i < 16; i++) g.fillRect(w * 0.055 + i * 5.2, h * 0.2, 1.5 + (i * 7) % 4, 30); g.font = '700 13px monospace'; g.textAlign = 'left'; g.fillText('SN 5-0-ПОШЁЛ', w * 0.05, h * 0.31);
  });
  const back = atlas.add(500, 440, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#aebac5'; g.lineWidth = 4; g.beginPath(); g.roundRect(w * 0.13, h * 0.07, w * 0.74, h * 0.84, 22); g.stroke();
    g.fillStyle = c.accent; g.beginPath(); g.roundRect(w * 0.18, h * 0.13, w * 0.64, 76, 10); g.fill(); label(g, 'ЖОПАТЭ-5', w * 0.5, h * 0.13 + 41, 56, '#ffffff', 300);
    label(g, 'ОТВЕТЫ МОГУТ', w * 0.5, h * 0.42, 34, '#2b3640', 300); label(g, 'БЫТЬ ЧУШЬЮ', w * 0.5, h * 0.51, 34, '#2b3640', 300);
    g.fillStyle = '#ffd23f'; g.save(); g.translate(w * 0.36, h * 0.73); g.rotate(-0.12); g.fillRect(-66, -36, 132, 72); label(g, 'ГАРАНТИЯ', 0, -13, 23, '#2b3640', 120); label(g, 'ВСКРЫТА', 0, 13, 25, '#e0202e', 120); g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(-70, 26); g.lineTo(-20, -4); g.lineTo(6, 10); g.lineTo(70, -30); g.stroke(); g.restore();
  });
  const rings: Ring[] = [
    { y: 1.0, rx: 0.17, zf: 0.12, zb: 0.12, p: 3 }, { y: 1.02, rx: 0.2, zf: 0.146, zb: 0.14, p: 3.4 }, { y: 1.04, rx: 0.212, zf: 0.157, zb: 0.148, p: 3.5 }, { y: 1.12, rx: 0.224, zf: 0.168, zb: 0.157, p: 3.6 }, { y: 1.24, rx: 0.228, zf: 0.167, zb: 0.157, p: 3.6 }, { y: 1.33, rx: 0.205, zf: 0.146, zb: 0.142, p: 3.2 }, { y: 1.375, rx: 0.14, zf: 0.1, zb: 0.1, p: 2.6 },
  ], pr = new Profile(rings), box = column(pr), half = (rear: boolean) => {
    const seg = 20, ys = [0, 0.03, 0.06, 0.1, 0.2, 0.32, 0.46, 0.6, 0.72, 0.82, 0.9, 0.96, 1].map((t) => 1.0 + t * 0.375), cols = seg + 1, pos = new Float32Array(cols * ys.length * 3), uv = new Float32Array(cols * ys.length * 2);
    ys.forEach((y, j) => { pr.at(y); for (let i = 0; i <= seg; i++) { const t = i / seg, a = (rear ? Math.PI : 0) + Math.PI * (t + 0.09 * Math.sin(t * Math.PI * 4) * -0.5), cs = Math.cos(a), sn = Math.sin(a), k = (Math.abs(cs) ** pr.p + Math.abs(sn) ** pr.p) ** (-1 / pr.p), x = cs * k * pr.rx, z = -sn * k * (sn >= 0 ? pr.zf : pr.zb), n = j * cols + i; pos.set([x, y, z], n * 3); uv.set([THREE.MathUtils.clamp((rear ? x : -x) / 0.4 + 0.5, 0, 1), THREE.MathUtils.clamp((y - 1.03) / 0.31, 0, 1)], n * 2); } });
    return grid(pos, uv, cols, ys.length, false);
  };
  const seam = (_u: number, v: number, _w: number, h: number) => Math.min(Math.abs(v - 0.02), Math.abs(v - 0.985)) * h + 0.0005;
  s.add(half(false), { ...white, color: '#f0f2f4' }, { bone: 'chest', placed: true, region: front }); s.add(half(true), { ...white, color: '#f0f2f4' }, { bone: 'chest', placed: true, region: back, seam });
  s.add(loft([{ y: 0, rx: 0.14, zf: 0.1, zb: 0.1, p: 2.6 }, { y: 0.008, rx: 0.1, zf: 0.07, zb: 0.07, p: 2.4 }], { seg: 20, sub: 1, bottom: false, top: 0.004 }), panel, { bone: 'chest', at: [0, 0.2245, 0] }); s.add(loft([{ y: 0, rx: 0.17, zf: 0.12, zb: 0.12, p: 3 }, { y: 0.004, rx: 0.172, zf: 0.122, zb: 0.122, p: 3 }], { seg: 20, sub: 1, bottom: 0, top: false }), panel, { bone: 'chest', at: [0, -0.15, 0] });
  s.solid(box, new THREE.Box3(new THREE.Vector3(-0.25, 1, -0.2), new THREE.Vector3(0.25, 1.38, 0.2)));
  const chest = new HeadShape(rings.map((r) => ({ ...r, y: r.y - 1.15 }))), cz = (x: number, y: number) => chest.raw(x, y);
  const ribs: Ring[] = Array.from({ length: 13 }, (_, i) => { const y = 0.89 + i * 0.0105, k = i % 2 ? 1 : 0.86; return { y, rx: 0.146 * k, zf: 0.117 * k, zb: 0.113 * k }; });
  s.add(loft(ribs.map((r) => ({ ...r, y: r.y - 0.86 })), { seg: 20, sub: 1, top: false, bottom: false }), rubber, { bone: 'hips', skin: b.spineSkin });
  // Из гофры лезут провода: собирали в спешке.
  for (const [x, col, k] of [[-0.05, '#e23b3b', 1], [-0.032, '#ffd23f', 0.7], [0.06, '#2f7bff', 0.9]] as const) s.add(tube([[x, 0.03, -0.095], [x - 0.012, 0.05, -0.127 - 0.012 * k], [x + 0.008, 0.09, -0.13 - 0.014 * k], [x + 0.014, 0.125, -0.122], [x + 0.01, 0.16, -0.1]], 0.0048, { seg: 5, steps: 8, caps: false }), vinyl(col, 0.4), { bone: 'hips', skin: b.spineSkin });
  const pelvis: Ring[] = [{ y: 0.735, rx: 0.13, zf: 0.095, zb: 0.095, p: 2.6 }, { y: 0.755, rx: 0.17, zf: 0.122, zb: 0.12, p: 2.9 }, { y: 0.79, rx: 0.188, zf: 0.138, zb: 0.134, p: 3 }, { y: 0.86, rx: 0.192, zf: 0.142, zb: 0.136, p: 3.2 }, { y: 0.89, rx: 0.175, zf: 0.128, zb: 0.122, p: 3 }, { y: 0.9, rx: 0.15, zf: 0.108, zb: 0.104, p: 3 }];
  s.add(loft(pelvis.map((r) => ({ ...r, y: r.y - 0.86 })), { seg: 24, sub: 1, bottom: 0.02, top: 0.004 }), white, { bone: 'hips', seam: (_u, v, _w, h) => Math.abs(v - 0.3) * h });
  s.solid(column(new Profile(pelvis)), new THREE.Box3(new THREE.Vector3(-0.2, 0.735, -0.15), new THREE.Vector3(0.2, 0.9, 0.15)));
  s.add(hem(new Profile(pelvis), 0.852, [[-0.003, 0.012], [0.003, 0.0095], [0.0036, 0], [0.003, -0.0095], [-0.003, -0.012]], 28), teamLook, { bone: 'hips', placed: true });
  // Щель для монет: «премиум».
  s.add(gBox(0.074, 0.04, 0.008, 0), steel, { bone: 'hips', at: [0, -0.052, -0.14] }); s.add(gBox(0.04, 0.006, 0.004, 0), vinyl('#0b1114'), { bone: 'hips', at: [0, -0.044, -0.1445] }); const coin = atlas.add(150, 46, (g, w, h) => { g.fillStyle = '#c4ccd4'; g.fillRect(0, 0, w, h); label(g, '20$ / МЕС', w / 2, h * 0.54, 27, '#1a242c', 140); }); s.add(flat(0.06, 0.0165), steel, { bone: 'hips', at: [0, -0.0605, -0.1445], region: coin });
  for (const x of SIDES) { screw('hips', x * 0.13, -0.035, -0.1405, 0.0065, x); screw('chest', x * 0.178, -0.09, cz(0.178, -0.09) - 0.001, 0.0062, x + 0.3); screw('chest', x * 0.168, 0.155, cz(0.168, 0.155) - 0.001, 0.0062, x * 2); }

  // Вентилятор в груди: чёрная шахта, светящийся обод, лопасти на своей косточке, решётка, пыль.
  const fz = cz(0, 0);
  disc(b, 'chest', [0, 0, fz - 0.001], 0.098, 0.014, vinyl('#0a1513', 0.7), 24);
  s.add(ringGeo(0.1, 0.0115, 28, 6), steel, { bone: 'chest', at: [0, 0, fz - 0.011], scale: [1, 1, 1.3] }); s.add(ringGeo(0.086, 0.0042, 24, 4), lit('#3dffb0', 1.5), { bone: 'chest', at: [0, 0, fz - 0.0125] });
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.78; screw('chest', Math.cos(a) * 0.1, Math.sin(a) * 0.1, fz - 0.0255, 0.0052, i); }
  s.bone('fan', 'chest', [0, 0, fz - 0.017]);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; s.add(warp(new THREE.PlaneGeometry(0.062, 0.036, 3, 2), (v) => { v.y *= 0.62 + (v.x + 0.031) * 7; v.y += (v.x + 0.031) ** 2 * 4; v.z = v.y * 0.34; }), i === 2 ? vinyl('#ff7f92', 0.4) : green, { bone: 'fan', at: [Math.cos(a) * 0.049, Math.sin(a) * 0.049, 0], rot: [0, Math.PI, Math.PI - a] }); }
  s.add(ball(10), white, { bone: 'fan', scale: [0.022, 0.022, 0.0125] }); disc(b, 'fan', [0, 0, -0.0115], 0.012, 0.003, green, 12);
  for (let i = 0; i < 3; i++) s.add(tube([[-0.099, 0, 0.006], [-0.05, 0, -0.008], [0, 0, -0.0125], [0.05, 0, -0.008], [0.099, 0, 0.006]], 0.0028, { seg: 5, steps: 8, caps: false }), chrome, { bone: 'chest', at: [0, 0, fz - 0.027], rot: [0, 0, (i * Math.PI) / 3 + 0.26] });
  s.add(ringGeo(0.05, 0.0024, 22, 4), chrome, { bone: 'chest', at: [0, 0, fz - 0.0355] });

  // Галстук висит над вентилятором и трепещет.
  const stripe = atlas.add(150, 380, (g, w, h) => { g.fillStyle = '#12a57f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d9fff0'; g.lineWidth = 7; for (let y = -160; y < h; y += 58) { g.beginPath(); g.moveTo(0, y + 130); g.lineTo(w, y); g.stroke(); } g.strokeStyle = '#0b6b52'; g.lineWidth = 3; for (let y = -146; y < h; y += 58) { g.beginPath(); g.moveTo(0, y + 130); g.lineTo(w, y); g.stroke(); } });
  s.add(warp(gBox(0.062, 0.05, 0.034, 0.012, 1), (v) => { v.x *= 1 + v.y * 9; }), silk, { bone: 'chest', at: [0, 0.203, cz(0, 0.19) + 0.004], rot: [0.5, 0, 0] }); s.add(tube([[-0.13, 0.225, 0.02], [-0.09, 0.224, cz(0.09, 0.21) + 0.01], [0, 0.216, cz(0, 0.21) + 0.004], [0.09, 0.224, cz(0.09, 0.21) + 0.01], [0.13, 0.225, 0.02]], 0.0085, { seg: 5, steps: 10, flat: 0.5, caps: false }), silk, { bone: 'chest' });
  s.bone('tie1', 'chest', [0, 0.185, cz(0, 0.175) - 0.012]); s.bone('tie2', 'tie1', [0, -0.085, -0.006]);
  s.add(loft([{ y: -0.228, rx: 0.003, zf: 0.003, z: -0.034 }, { y: -0.175, rx: 0.056, zf: 0.0065, z: -0.032, p: 2.6 }, { y: -0.085, rx: 0.042, zf: 0.0075, z: -0.022, p: 2.6 }, { y: 0.005, rx: 0.025, zf: 0.0085, z: 0, p: 2.6 }], { seg: 10, sub: 2, top: 0, bottom: 0 }), jersey('#ffffff'), { bone: 'tie1', region: { ...stripe, u1: stripe.u0 + (stripe.u1 - stripe.u0) * 2 - (stripe.u1 - stripe.u0) }, skin: (p) => ['tie1', 'tie2', Math.min(1, Math.max(0, (1.27 - p.y) / 0.06))] });
  s.add(gBox(0.07, 0.007, 0.006, 0), metal('#ffc04a', 0.24), { bone: 'tie1', at: [0, -0.07, -0.032] });

  for (const side of SIDES) {
    const k = suf(side), sh = `shoulder${k}`, el = `elbow${k}`, hd = `hand${k}`, hp = `hip${k}`, kn = `knee${k}`, ft = `foot${k}`;
    // Плечо: шаровой шарнир в чаше, сверху наплечник со шкивом.
    s.add(ball(9), rubber, { bone: sh, at: [side * -0.012, 0.0, 0], scale: 0.075 });
    s.add(loft([[-0.03, 0.074], [-0.034, 0.086], [-0.028, 0.0925], [-0.004, 0.095], [0.022, 0.0915], [0.05, 0.0765], [0.072, 0.051], [0.085, 0.02]].map(([y, r]) => ({ y, rx: r, zf: r })), { seg: 20, sub: 1, bottom: 0, top: 0.002 }), white, { bone: sh, at: [side * 0.006, 0.006, 0], seam: (_u, v, _w, h) => Math.abs(v - 0.42) * h });
    s.add(cyl(1, 1.08, 1, 20), green, { bone: sh, at: [side * 0.096, 0.006, 0], rot: [0, 0, -side * Math.PI / 2], scale: [0.04, 0.014, 0.04] }); s.add(cyl(1, 1, 1, 6), steel, { bone: sh, at: [side * 0.105, 0.006, 0], rot: [0, 0, -side * Math.PI / 2], scale: [0.017, 0.012, 0.017] });
    s.add(loft(tubeRings([[-0.05, 0.05], [-0.056, 0.066], [-0.075, 0.0745], [-0.16, 0.0765], [-0.205, 0.0705], [-0.218, 0.064], [-0.22, 0.05]]), { seg: 16, sub: 1 }), white, { bone: sh, seam: (u, _v, w) => Math.abs(u - 0.75) * w });
    b.armband(side, 0.125, [[0, 0.0765], [-0.1, 0.0765], [-0.3, 0.0765]]);
    // Локоть: вилка, ось с гайками, гофра.
    s.add(loft(Array.from({ length: 7 }, (_, i): Ring => { const r = i % 2 ? 0.056 : 0.047; return { y: -0.048 + i * 0.016, rx: r, zf: r }; }), { seg: 14, sub: 1, top: false, bottom: false }), rubber, { bone: sh, at: [0, -0.27, 0], skin: b.armSkin(side) });
    s.add(cyl(1, 1, 1, 14), steel, { bone: el, rot: [0, 0, Math.PI / 2], scale: [0.03, 0.128, 0.03] }); for (const x of SIDES) { s.add(cyl(1, 1, 1, 14), panel, { bone: el, at: [x * 0.061, 0, 0], rot: [0, 0, Math.PI / 2], scale: [0.036, 0.012, 0.036] }); s.add(cyl(1, 1, 1, 6), steel, { bone: el, at: [x * 0.07, 0, 0], rot: [0, 0, Math.PI / 2], scale: [0.015, 0.009, 0.015] }); s.add(gBox(0.01, 0.075, 0.036, 0), panel, { bone: el, at: [x * 0.0605, -0.036, 0] }); }
    s.add(loft(tubeRings([[-0.045, 0.05], [-0.052, 0.062], [-0.07, 0.07], [-0.14, 0.085], [-0.18, 0.0875], [-0.193, 0.081], [-0.195, 0.066]]), { seg: 16, sub: 1 }), white, { bone: el, seam: (_u, v, _w, h) => Math.abs(v - 0.28) * h });
    s.add(ringGeo(0.0865, 0.0052, 18, 4), lit('#3dffb0', 1.2), { bone: el, at: [0, -0.162, 0], rot: [Math.PI / 2, 0, 0] });
    s.add(loft(Array.from({ length: 5 }, (_, i): Ring => { const r = i % 2 ? 0.05 : 0.043; return { y: -0.022 + i * 0.013, rx: r, zf: r }; }), { seg: 12, sub: 1, top: false, bottom: false }), rubber, { bone: hd });
    hand(b, side, rubber, { scale: 1.3, fingers: 3, plain: true });

    // Нога: шаровой тазобедренный, бедро, колено с наколенником, голень.
    s.add(ball(11), rubber, { bone: hp, scale: 0.088 });
    s.add(loft(tubeRings([[-0.045, 0.074], [-0.052, 0.09], [-0.075, 0.1], [-0.2, 0.0995], [-0.265, 0.088], [-0.285, 0.078], [-0.29, 0.064]], 2.4), { seg: 18, sub: 1 }), white, { bone: hp, seam: (u, _v, w) => Math.abs(u - (side > 0 ? 0 : 0.5)) * w });
    s.add(loft(Array.from({ length: 7 }, (_, i): Ring => { const r = i % 2 ? 0.07 : 0.06; return { y: -0.054 + i * 0.018, rx: r, zf: r }; }), { seg: 16, sub: 1, top: false, bottom: false }), rubber, { bone: hp, at: [0, -0.36, 0], skin: (p) => [hp, kn, Math.min(1, Math.max(0, (0.5 - p.y) / 0.08))] });
    s.add(warp(ball(13), (v) => { v.z = Math.min(v.z, 0.1); }), panel, { bone: kn, at: [0, 0.004, -0.044], scale: [0.058, 0.062, 0.043], seam: (_u, v, _w, h) => Math.abs(v - 0.5) * h + 0.003 }); screw(kn, 0, 0.004, -0.087, 0.0085, side);
    for (const x of SIDES) { s.add(cyl(1, 1, 1, 14), steel, { bone: kn, at: [x * 0.073, 0, 0], rot: [0, 0, Math.PI / 2], scale: [0.034, 0.016, 0.034] }); s.add(cyl(1, 1, 1, 6), panel, { bone: kn, at: [x * 0.083, 0, 0], rot: [0, 0, Math.PI / 2], scale: [0.016, 0.01, 0.016] }); }
    const shin = tubeRings([[-0.055, 0.062], [-0.062, 0.078], [-0.085, 0.089], [-0.2, 0.107], [-0.25, 0.111], [-0.268, 0.105], [-0.273, 0.09]], 2.4); s.add(loft(shin, { seg: 18, sub: 1 }), white, { bone: kn, seam: (_u, v, _w, h) => Math.abs(v - 0.16) * h });
    s.add(gBox(0.05, 0.085, 0.01, 0), green, { bone: kn, at: [0, -0.165, -0.103], rot: [0.12, 0, 0] }); for (let i = 0; i < 3; i++) s.add(gBox(0.034, 0.008, 0.004, 0), dark, { bone: kn, at: [0, -0.146 - i * 0.02, -0.1075 - i * 0.0024], rot: [0.12, 0, 0] });
    s.add(ball(10), rubber, { bone: ft, at: [0, 0.035, 0.005], scale: 0.068 });
    sneaker(b, side, { scale: 1.24, upper: shell('#dfe5ea', 0.3), sole: rubbery('#2b3640', 0.6), toe: panel, trim: green, heel: green });
  }

  // Голова-монитор: корпус, задняя «горбушка» с решёткой, рамка, крутилки.
  const cy = 0.19, headRings: Ring[] = [{ y: -0.2, rx: 0.2, zf: 0.12, zb: 0.05, p: 5 }, { y: -0.194, rx: 0.216, zf: 0.134, zb: 0.066, p: 5.5 }, { y: -0.18, rx: 0.227, zf: 0.143, zb: 0.076, p: 5.5 }, { y: 0, rx: 0.234, zf: 0.148, zb: 0.085, p: 5.5 }, { y: 0.18, rx: 0.227, zf: 0.143, zb: 0.076, p: 5.5 }, { y: 0.194, rx: 0.216, zf: 0.134, zb: 0.066, p: 5.5 }, { y: 0.2, rx: 0.2, zf: 0.12, zb: 0.05, p: 5 }];
  s.add(loft(headRings, { seg: 36, sub: 1, top: 0, bottom: 0 }), white, { bone: 'head', at: [0, cy, -0.02] });
  s.solid(moved(column(new Profile(headRings)), new THREE.Matrix4().makeTranslation(...at('head', [0, cy, -0.02]).toArray())), new THREE.Box3(at('head', [-0.24, -0.01, -0.18]), at('head', [0.24, 0.4, 0.1])));
  s.add(loft([{ y: -0.15, rx: 0.13, zf: 0.05, zb: 0.12, p: 4 }, { y: -0.12, rx: 0.17, zf: 0.05, zb: 0.15, p: 4 }, { y: 0.11, rx: 0.165, zf: 0.05, zb: 0.14, p: 4 }, { y: 0.145, rx: 0.12, zf: 0.05, zb: 0.09, p: 4 }], { seg: 20, sub: 1, top: 0.004, bottom: 0.004 }), panel, { bone: 'head', at: [0, cy, 0.05] });
  for (let i = 0; i < 5; i++) s.add(gBox(0.19, 0.009, 0.014, 0), dark, { bone: 'head', at: [0, cy + 0.082 - i * 0.025, 0.193 + (i === 0 ? -0.008 : 0)] });
  const pass = atlas.add(170, 170, (g, w, h) => { g.fillStyle = '#ffe66b'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,0.07)'; g.fillRect(0, 0, w, 22); label(g, 'ПАРОЛЬ:', w / 2, 52, 30, '#2a2a3a', 150); label(g, '123456', w / 2, 96, 38, '#c8342b', 150); label(g, 'никому!', w / 2, 138, 27, '#2a2a3a', 150); });
  s.add(warp(new THREE.PlaneGeometry(0.076, 0.076, 3, 4), (v) => { v.z += 0.016 * Math.max(0, 0.45 - (v.y + 0.038) / 0.076) ** 2 * 4; }), paper('#ffffff', 0.8), { bone: 'head', at: [-0.158, cy + 0.142, -0.186], rot: [0.05, Math.PI + 0.12, -0.14], region: pass });
  const specs = atlas.add(210, 130, (g, w, h) => { g.fillStyle = '#e7ebef'; g.fillRect(0, 0, w, h); g.strokeStyle = '#51606c'; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10); ['МОЗГ: АРЕНДОВАН', 'ПАМЯТЬ: 3 СООБЩ.', 'СОВЕСТЬ: НЕТ', 'НЕ КОРМИТЬ'].forEach((t, i) => label(g, t, w / 2, 26 + i * 27, 19, i === 3 ? '#e0202e' : '#2b3640', w - 24)); });
  plaque(b, 'head', [0.0, cy - 0.07, 0.2025], 0.105, 0.062, specs, steel, { face: 1, rot: [0.1, 0, 0], t: 0.002 });
  // Рамка экрана: тёмная щель и цветной кант.
  const fz2 = -0.17, frame = (w: number, h: number, r: number, look: typeof rubber, z: number, seg: number) => { const pts: P3[] = Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), q = (Math.abs(ca) ** 6 + Math.abs(sa) ** 6) ** (-1 / 6); return [ca * q * w, cy + 0.012 + sa * q * h, z]; }); s.add(tube(pts, r, { seg, steps: 36, closed: true }), look, { bone: 'head' }); };
  frame(0.196, 0.156, 0.013, rubber, fz2 + 0.004, 6); frame(0.2115, 0.1715, 0.0048, teamLook, fz2 + 0.0, 5);
  s.add(gBox(0.35, 0.27, 0.02, 0), vinyl('#0a1613', 0.6), { bone: 'head', at: [0, cy + 0.012, fz2 + 0.016] });
  for (const [x, col] of [[0.165, '#ff3b47'], [0.143, '#ffd23f'], [0.121, '#3dffb0']] as const) { s.add(ball(8), lit(col, 0.9), { bone: 'head', at: [x, cy - 0.176, -0.1655], scale: [0.007, 0.007, 0.005] }); s.add(ringGeo(0.0082, 0.002, 12, 4), steel, { bone: 'head', at: [x, cy - 0.176, -0.1645] }); }
  s.add(gBox(0.085, 0.015, 0.006, 0), dark, { bone: 'head', at: [-0.13, cy - 0.176, -0.163] }); s.add(gBox(0.05, 0.003, 0.004, 0), vinyl('#0b1114'), { bone: 'head', at: [-0.13, cy - 0.176, -0.1655] });
  // Дискета застряла в дисководе ещё в версии 3.5.
  s.add(gBox(0.052, 0.0065, 0.03, 0), vinyl('#3b5bd8', 0.4), { bone: 'head', at: [-0.13, cy - 0.176, -0.176], rot: [0.05, 0.12, 0.03] });
  // Ручки-«уши», антенна на пружине.
  for (const side of SIDES) { s.add(loft([{ y: 0, rx: 0.044, zf: 0.044 }, { y: 0.008, rx: 0.05, zf: 0.05 }, { y: 0.024, rx: 0.046, zf: 0.046 }, { y: 0.03, rx: 0.038, zf: 0.038 }], { seg: 24, sub: 1, bottom: false, top: 0, mod: (a) => 1 + 0.05 * Math.sign(Math.sin(a * 12)) }), green, { bone: 'head', at: [side * 0.231, cy, -0.02], rot: [0, 0, -side * Math.PI / 2] }); s.add(cyl(1, 1, 1, 14), white, { bone: 'head', at: [side * 0.264, cy, -0.02], rot: [0, 0, Math.PI / 2], scale: [0.024, 0.008, 0.024] }); s.add(gBox(0.003, 0.02, 0.005, 0), dark, { bone: 'head', at: [side * 0.2685, cy + 0.01, -0.02] }); }
  s.add(loft([{ y: 0.0, rx: 0.04, zf: 0.04 }, { y: 0.01, rx: 0.036, zf: 0.036 }, { y: 0.022, rx: 0.02, zf: 0.02 }], { seg: 14, sub: 1, bottom: false }), rubber, { bone: 'head', at: [0.05, cy + 0.2, 0.0] });
  s.bone('ant1', 'head', [0.05, cy + 0.22, 0]); s.bone('ant2', 'ant1', [0, 0.045, 0]);
  s.add(tube(Array.from({ length: 21 }, (_, i): P3 => [Math.cos(i * Math.PI / 2) * 0.012 * (1 - i * 0.022), i * 0.0036, Math.sin(i * Math.PI / 2) * 0.012 * (1 - i * 0.022)]), 0.0032, { seg: 3, steps: 28 }), chrome, { bone: 'ant1', skin: (p) => ['ant1', 'ant2', Math.min(1, Math.max(0, (p.y - 1.875) / 0.05))] });
  s.add(ball(12), lit('#3dffb0', 1.6), { bone: 'ant2', at: [0, 0.048, 0], scale: 0.025 });
  // Шея-гофра.
  s.add(loft(Array.from({ length: 9 }, (_, i): Ring => { const r = i % 2 ? 0.066 : 0.053; return { y: -0.075 + i * 0.0181, rx: r, zf: r }; }), { seg: 16, sub: 1, top: false, bottom: false }), rubber, { bone: 'neck', skin: (p) => ['chest', 'head', Math.min(1, Math.max(0, (p.y - 1.36) / 0.09))] });

  // Хвост — шнур питания, который никуда не воткнут.
  s.bone('tail1', 'hips', [0, 0.0, 0.13]); s.bone('tail2', 'tail1', [0, -0.05, 0.13]); s.bone('tail3', 'tail2', [0, -0.13, 0.08]);
  disc(b, 'hips', [0, 0, 0.138], 0.034, 0.02, dark, 16); s.add(ringGeo(0.031, 0.005, 16, 5), steel, { bone: 'hips', at: [0, 0, 0.148] });
  s.add(tube([[0, 0, 0], [0, -0.008, 0.07], [0, -0.05, 0.13], [0, -0.12, 0.175], [0, -0.18, 0.21], [0, -0.22, 0.25]], 0.0125, { seg: 7, steps: 18, caps: false }), rubber, { bone: 'tail1', skin: (p) => { const z = p.z - 0.13; return z < 0.17 ? ['tail1', 'tail2', Math.min(1, Math.max(0, (z - 0.08) / 0.09))] : ['tail2', 'tail3', Math.min(1, Math.max(0, (z - 0.18) / 0.06))]; } });
  for (let i = 0; i < 4; i++) s.add(ringGeo(0.015 - i * 0.0006, 0.0028, 9, 4), dark, { bone: 'tail3', at: [0, -0.024 + i * 0.008, 0.012 - i * 0.011], rot: [0.95, 0, 0] });
  s.add(loft([{ y: -0.036, rx: 0.016, zf: 0.015 }, { y: -0.022, rx: 0.025, zf: 0.02 }, { y: 0.0, rx: 0.036, zf: 0.026, p: 2.6 }, { y: 0.036, rx: 0.038, zf: 0.028, p: 2.8 }, { y: 0.041, rx: 0.034, zf: 0.024, p: 2.8 }], { seg: 16, sub: 1, top: 0, mod: (a, v) => 1 - 0.09 * Math.max(0, Math.cos(a * 2)) * Math.max(0, Math.sin(v * Math.PI)) }), green, { bone: 'tail3', at: [0, -0.052, 0.05], rot: [Math.PI / 2 + 0.6, 0, 0] });
  for (const x of [-0.016, 0.016]) s.add(cyl(1, 1, 1, 9), chrome, { bone: 'tail3', at: [x, -0.086, 0.1], rot: [Math.PI / 2 + 0.6, 0, 0], scale: [0.0055, 0.05, 0.0055] });

  return {
    body: b, hoseZ: -0.165, gripScale: 1.3, face: null,
    screen: { bone: 'head', at: [0, cy + 0.012, fz2 + 0.004], w: 0.385, h: 0.306, bulge: 0.024 },
    jiggles: [
      { bone: 'ant1', tip: [0, 0.05, 0], stiffness: 260, damping: 5, limit: 0.6 }, { bone: 'ant2', tip: [0, 0.05, 0], stiffness: 170, damping: 3, limit: 0.9 },
      { bone: 'tie1', tip: [0, -0.09, 0], stiffness: 160, damping: 5, limit: 0.6 },
      { bone: 'tail1', tip: [0, -0.05, 0.13], stiffness: 170, damping: 6, limit: 0.6 }, { bone: 'tail2', tip: [0, -0.13, 0.08], stiffness: 120, damping: 4.5, limit: 0.8 }, { bone: 'tail3', tip: [0, -0.07, 0.08], stiffness: 100, damping: 4, limit: 0.9 },
    ],
    animate: (bones) => {
      const fan = bones('fan'), tie2 = bones('tie2');
      return (dt, t, speed) => { fan.rotation.z -= dt * (9 + 22 * speed / MOVE.run); tie2.rotation.set(0.28 + 0.16 * Math.sin(t * 17) + 0.08 * Math.sin(t * 27.3), 0, 0.1 * Math.sin(t * 11)); };
    },
  };
};
