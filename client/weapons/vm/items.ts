/** Реквизит в руках: ведёрко с мелочью, патрон-выдумка, шприц термопасты, кружка и капча перед броском. */
import * as THREE from 'three';
import { defineCell, FONT, text } from '../models/atlas';
import { type Forge, forged, FX, GOLD, part, RUBBER, STEEL } from '../models/forge';
import { captchaMesh, mugMesh } from '../models/projectiles';
import { ART, PIC } from '../models/tokenArt';

const UP = -Math.PI / 2;
export type ItemName = 'cup' | 'shell' | 'paste' | 'mug' | 'captcha';

/** Обёртка ведёрка: цирковые полосы и вывеска с двух сторон. */
const WRAP = defineCell('vm/cup', 384, 124, (g, w, h) => {
  for (let i = 0; i < 24; i++) { g.fillStyle = i & 1 ? '#ece3d0' : '#d8451f'; g.fillRect(i * w / 24, 0, w / 24 + 0.5, h); }
  for (const x of [w / 4, (w * 3) / 4]) {
    g.save(); g.translate(x, h / 2); g.fillStyle = '#7d2410'; g.beginPath(); g.ellipse(0, 1.5, 76, 38, 0, 0, 7); g.fill(); g.fillStyle = '#ffc93d'; g.beginPath(); g.ellipse(0, 0, 74, 36, 0, 0, 7); g.fill();
    g.fillStyle = '#ece3d0'; g.beginPath(); g.ellipse(0, 0, 69, 31.5, 0, 0, 7); g.fill(); g.restore();
    text(g, 'МЕЛОЧЬ', x, h / 2 - 11, 26, '#d8451f', 114); text(g, 'НА ТОКЕНЫ', x, h / 2 + 8, 14, '#1b1a2b', 104); text(g, 'мама не знает', x, h / 2 + 21, 8.5, '#7d2410', 80, 700);
  }
});
/** Этикетка шприца, во всю окружность. */
const GREASE = defineCell('vm/paste', 180, 92, (g, w, h) => {
  g.fillStyle = '#17181f'; g.fillRect(0, 0, w, h); g.fillStyle = '#76e600'; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6);
  for (const x of [w / 4, (w * 3) / 4]) { g.save(); g.translate(x, h / 2); g.rotate(-Math.PI / 2); text(g, 'ТЕРМОПАСТА', 0, -20, 12, '#76e600', 74); text(g, 'GD-900', 0, -4, 17, '#f4f7fa', 74); g.font = `700 7.5px ${FONT}`; g.fillText('вкус: мятный', 0, 11, 70); text(g, 'НЕ ЕСТЬ', 0, 24, 10, '#ff6b35', 60); g.restore(); }
});
const FACT = defineCell('vm/shell', 150, 40, (g, w, h) => { for (const x of [w / 4, (w * 3) / 4]) { text(g, 'ФАКТ*', x, h / 2 - 4, 20, '#fff', 66); text(g, '*выдуман', x, h / 2 + 12, 9, '#fff', 60, 700); } });

/** Бумажное ведёрко стоит по Y, мелочь горой. */
function cup(f: Forge) {
  const n = 26, wall = (y: number) => 0.029 + ((y + 0.062) / 0.114) * 0.0112, paper = '#d9d0bd';
  f.add(new THREE.CylinderGeometry(wall(0.052), wall(-0.058), 0.11, n, 1, true), paper, 0, -0.003, 0, { cell: WRAP, rough: 0.62, texK: 0.5, wear: 0 });
  f.at(0, 0, 0, { rx: UP }, () => {
    f.torus(0.0406, 0.0021, paper, 0, 0, 0.053, { rough: 0.6 }, n, 7);
    f.turned([[0.0293, -0.0575], [0.0293, -0.062], [0.0268, -0.062], [0.0262, -0.0585], [0, -0.0585]], '#b9ae98', 0, 0, 0, { rough: 0.8, wear: 0 }, n);
    f.turned([[0.0372, 0.03], [0.0392, 0.053]], '#cfc6b3', 0, 0, 0, { rough: 0.75, wear: 0 }, n);
    f.turned([[0.0375, 0.034], [0, 0.036]], '#3a2208', 0, 0, 0, { rough: 0.9, tex: 'none' }, 14);
  });
  // Горка: нижний ряд лежит плашмя, верхние монеты торчат из неё кто как
  const coin = (x: number, y: number, z: number, rx: number, rz: number) => f.at(x, y, z, { rx: UP + rx, ry: rz }, () => f.turned([[0, 0.0026], [0.0145, 0.0026], [0.016, 0.0014], [0.016, -0.0026], [0, -0.0026]], '#ffc02e', 0, 0, 0, { ...GOLD, rough: 0.3, tex: 'none', cell: ART, sub: PIC.coin, glow: FX.engrave + 1.4 }, 14));
  for (let i = 0; i < 6; i++) { const a = i * 1.047; coin(Math.cos(a) * 0.0205, 0.045 + (i % 2) * 0.003, Math.sin(a) * 0.0205, 0.34 * Math.sin(a), -0.34 * Math.cos(a)); }
  coin(0.002, 0.053, -0.003, 0.1, 0.16); coin(-0.013, 0.058, 0.008, 1.12, 0.3); coin(0.014, 0.0585, 0.004, -0.5, 1.02); coin(0.002, 0.061, -0.014, -0.75, -0.25);
}
/** Патрон-выдумка вдоль −Z: латунная гильза, радужное тело в оплётке из латуни, зелёный огонёк на носу. */
function shell(f: Forge) {
  const brass = '#d9982f', n = 18;
  f.turned([[0, 0.0345], [0.0046, 0.0345], [0.0046, 0.0335], [0.0152, 0.0335], [0.0158, 0.0326], [0.0158, 0.0302], [0.0138, 0.0288], [0.0138, 0.0262], [0.0149, 0.0248], [0.0149, 0.0125], [0.0141, 0.0112]], brass, 0, 0, 0, { ...GOLD, tex: 'brushed', texK: 0.5 }, n);
  f.turned([[0.0129, 0.0125], [0.0131, -0.0125], [0.0118, -0.0205]], '#ffffff', 0, 0, 0, { glow: FX.rainbow + 0.75, phase: (p) => p.z * 14 + Math.atan2(p.y, p.x) / 6.2832 }, n);
  f.add(new THREE.CylinderGeometry(0.0137, 0.0137, 0.0115, n, 1, true).rotateX(Math.PI / 2), '#17181f', 0, 0, 0.0008, { cell: FACT, rough: 0.35, tex: 'none', wear: 0, ao: 0 });
  for (let i = 0; i < 3; i++) { const a = i * 2.0944; f.hose(Array.from({ length: 7 }, (_, k) => { const b = a + k * 0.22; return [Math.cos(b) * 0.0135, Math.sin(b) * 0.0135, -0.0045 - k * 0.0028]; }), 0.0009, brass, { ...GOLD, tex: 'none', rad: 5 }, 9); }
  f.turned([[0.0134, -0.0195], [0.0137, -0.0208], [0.0122, -0.0242], [0.0068, -0.0288], [0.0062, -0.0305]], brass, 0, 0, 0, { ...GOLD, tex: 'none' }, n);
  f.turned([[0.0058, -0.0298], [0.0062, -0.0332], [0.0046, -0.0368], [0, -0.0384]], '#7cff5b', 0, 0, 0, { glow: 1.1, tex: 'none' }, 12);
}
/** Шприц лежит вдоль −Z: носик вперёд, поршень к себе. */
function paste(f: Forge) {
  const n = 18, body = '#c3cbd8';
  f.turned([[0.0133, 0.0085], [0.0141, 0.0075], [0.0141, -0.063], [0.0128, -0.0672], [0.0058, -0.0705], [0.0052, -0.0775]], body, 0, 0, 0, { rough: 0.16, tex: 'none' }, n);
  f.add(new THREE.CylinderGeometry(0.0144, 0.0144, 0.046, n, 1, true).rotateX(-Math.PI / 2), '#17181f', 0, 0, -0.034, { cell: GREASE, rough: 0.3, tex: 'none', wear: 0.1 });
  // Делений хватает до «хватит», дальше просвечивает серая масса
  for (let i = 0; i < 5; i++) f.box(0.0052, 0.0006, 0.0007, 0, '#3a4152', 0, 0.01405, -0.0085 + i * 0.0032, { tex: 'none', ao: 0, rz: 0 });
  f.turned([[0.0074, -0.0705], [0.0082, -0.0722], [0.0082, -0.0782], [0.0068, -0.0796]], '#76e600', 0, 0, 0, { rough: 0.4, tex: 'ribs', texS: 0.3 }, 14);
  f.turned([[0.0046, -0.0796], [0.0026, -0.0965], [0.0018, -0.0965], [0.0018, -0.092]], '#e6ebf2', 0, 0, 0, { rough: 0.25, tex: 'none' }, 10); f.ball(0.0028, '#8f98a8', 0, -0.0004, -0.0982, { rough: 0.35, metal: 0.4 }, 8);
  // Упоры под пальцы, поршень крестом, резиновая пробка
  f.plate(0.05, 0.022, 0.0032, 0.0085, body, 0, 0, 0.0075, { rough: 0.2, tex: 'none', bevel: 0.0008 });
  for (const rz of [0, Math.PI / 2]) f.box(0.0135, 0.0022, 0.046, 0.0006, '#dfe6f2', 0, 0, 0.031, { rz, rough: 0.35 });
  f.drum(0.0132, 0.0032, '#dfe6f2', 0, 0, 0.0545, { rough: 0.35 }, n); f.torus(0.0088, 0.0007, '#aab3c2', 0, 0, 0.0562, { ...STEEL, tex: 'none' }, 14, 4); f.drum(0.0126, 0.0045, '#1b1d25', 0, 0, 0.0052, RUBBER, 12);
}

export function buildItems(): Record<ItemName, THREE.Object3D> {
  return { cup: part(forged('vm/cup', cup)), shell: part(forged('vm/shell', shell)), paste: part(forged('vm/paste', paste)), mug: mugMesh(), captcha: captchaMesh() };
}
