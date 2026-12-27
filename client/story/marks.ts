/** Метки целей на экране: где цель, а если её не видно — у какого края и куда повернуться. */
import * as THREE from 'three';
import type { Story } from '../../shared/schema';
import type { StoryHud } from './contracts';

type Mark = StoryHud['marks'][number];
/** Доля полуэкрана, дальше которой цель считается ушедшей за край. */
const EDGE_X = 0.86, EDGE_Y = 0.74;
const v = new THREE.Vector3();

/** Точка мира → место метки. angle — радианы на экране: 0 вправо, дальше по часовой, как в CSS. */
export function place(cam: THREE.PerspectiveCamera, x: number, y: number, z: number, out: Mark): Mark {
  out.dist = v.set(x, y, z).distanceTo(cam.position);
  v.applyMatrix4(cam.matrixWorldInverse);
  const behind = v.z > -cam.near;
  v.applyMatrix4(cam.projectionMatrix);
  // За спиной проекция перевёрнута: возвращаем на свою сторону.
  let nx = behind ? -v.x : v.x, ny = behind ? -v.y : v.y;
  if (behind && nx === 0 && ny === 0) ny = -1;
  out.edge = behind || Math.abs(nx) > EDGE_X || Math.abs(ny) > EDGE_Y;
  out.angle = Math.atan2(-ny, nx * cam.aspect);
  if (out.edge) { const k = 1 / Math.max(Math.abs(nx) / EDGE_X, Math.abs(ny) / EDGE_Y); nx *= k; ny *= k; }
  out.x = (nx * 0.5 + 0.5) * innerWidth; out.y = (-ny * 0.5 + 0.5) * innerHeight;
  return out;
}

export class Marks {
  readonly list: Mark[] = [];
  private readonly pool = new Map<string, Mark>();

  begin(): void { this.list.length = 0; }
  add(cam: THREE.PerspectiveCamera, id: string, x: number, y: number, z: number, icon: string, text: string): void {
    let m = this.pool.get(id);
    if (!m) { m = { id, x: 0, y: 0, edge: false, angle: 0, dist: 0, icon, text }; this.pool.set(id, m); }
    m.icon = icon; m.text = text;
    this.list.push(place(cam, x, y, z, m));
  }
  /** Метка только у края: пока место видно и так, она не нужна. Вернёт, поставил ли. */
  edge(cam: THREE.PerspectiveCamera, id: string, x: number, y: number, z: number, icon: string, text: string): boolean {
    this.add(cam, id, x, y, z, icon, text);
    if (this.list[this.list.length - 1].edge) return true;
    this.list.pop();
    return false;
  }
  goals(cam: THREE.PerspectiveCamera, story: Story): void { for (const [id, k] of story.marks) this.add(cam, id, k.x, k.y, k.z, k.icon, k.text); }
}
