/**
 * Украшения «Dark Factory», которых нет в столкновениях. Места берутся из самих блоков карты: кромки мостков, балки, фонари,
 * дорожки; надписи прижимаются к стенам лучом. Планировку можно двигать, украшения переедут следом.
 */
import * as THREE from 'three';
import { FACTORY } from '../../shared/maps/factory';
import { World } from '../../shared/sim/world';
import { canvasTexture } from '../gfx/kit';
import { factoryFrame } from './factoryFrame';
import { factoryLines } from './factoryLines';
import { factoryText } from './factoryText';
import type { Decor } from './looks/types';

/** Рекламный дирижабль: плоская картинка, всегда повёрнутая к заводу. Проплывает в зенитных фонарях. */
function blimp(): THREE.Mesh {
  const map = canvasTexture(1024, 512, (g, w, h) => {
    const put = (s: string, y: number, size: number, c: string) => { g.font = `900 ${size}px "Arial Black", Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, w * 0.47, y, 560); };
    g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = '#101433';
    const fin = (p: [number, number][]) => { g.fillStyle = '#ff7a36'; g.beginPath(); for (const [x, y] of p) g.lineTo(x, y); g.closePath(); g.fill(); g.stroke(); };
    fin([[800, 120], [960, 40], [985, 150], [870, 215]]); fin([[800, 340], [960, 420], [985, 310], [870, 245]]);
    g.fillStyle = '#ffb52e'; g.beginPath(); g.roundRect(390, 396, 200, 64, 24); g.fill(); g.stroke(); g.fillStyle = '#fff3c9'; for (let i = 0; i < 4; i++) g.fillRect(412 + i * 42, 412, 26, 24);
    const q = g.createLinearGradient(0, 40, 0, 430); q.addColorStop(0, '#6f8ae0'); q.addColorStop(0.55, '#4a5fb4'); q.addColorStop(1, '#27336f'); g.fillStyle = q; g.beginPath(); g.ellipse(480, 230, 440, 185, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#0c1030'; g.beginPath(); g.roundRect(180, 120, 604, 214, 30); g.fill(); g.strokeStyle = '#27d9f5'; g.lineWidth = 9; g.stroke();
    put('МЫ НАНИМАЕМ', 190, 74, '#ffb52e'); put('но не вас', 278, 58, '#27d9f5');
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(34, 17), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  m.renderOrder = -7; m.name = 'factory-blimp'; return m;
}

export function factoryDecor(): Decor {
  // Лучам нужны только стены: предметы заслонили бы их.
  const blocks = new World({ ...FACTORY, props: [] }), frame = factoryFrame(FACTORY, blocks), lines = factoryLines(FACTORY), ship = blimp();
  return {
    statics: frame.statics, extra: [...lines.meshes, ...frame.meshes, ...factoryText(blocks), ship],
    update(_dt, t) {
      lines.update(t); frame.update(t);
      const a = t * 0.021 + 1.9; ship.position.set(Math.cos(a) * 46, 52, Math.sin(a) * 40); ship.lookAt(0, 0, 0);
    },
  };
}
