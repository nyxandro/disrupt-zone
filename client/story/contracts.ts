/** Договорённости клиентской части прохождения: модели мобов, вид механизмов и живость уровней. */
import type * as THREE from 'three';
import type { V3 } from '../../shared/protocol';
import type { LevelKey } from '../../shared/maps/types';
import type { World } from '../../shared/sim/world';
import type { AudioEngine, Fx, LoopId, Physics, Quality, WorldView } from '../contracts';
import type { MapLook } from '../world/looks/types';
import type { PropSpec } from '../world/props/spec';
import type { ExtraSkin, Skin } from '../world/skins/types';
import type { SurfaceMat } from '../../shared/maps/types';

/** Снимок моба на кадр, уже сглаженный. */
export interface MobFrame {
  x: number; y: number; z: number; yaw: number; pitch: number;
  /** Скорость по сглаженному положению, м/с: для шагов. */
  speed: number;
  hp: number; // 0..1
  act: number;
  /** Секунд с начала действия, по часам сервера. */
  actTime: number;
  flags: number;
  p: readonly [number, number, number, number, number, number, number, number];
  /** Где глаза нашего игрока: на него можно таращиться. */
  eye: THREE.Vector3;
}

/** Модель моба или босса. root ставит на место движок (точка ног, поворот yaw), лицо смотрит в -Z. */
export interface MobView {
  root: THREE.Object3D;
  update(dt: number, t: number, f: MobFrame): void;
  /** Разовое действие: what из события mobDo, а также 'spawn', 'hurt', 'crit', 'shield'. p — точка в мире. */
  play(what: string, p?: V3): void;
  /** Белая вспышка при попадании, 0..1. */
  flash(k: number): void;
  /**
   * Смерть. Вернуть секунды, сколько ещё показывать свою анимацию гибели; 0 — движок сам разбрасывает модель на куски.
   */
  die(impulse: V3): number;
  dispose(): void;
}
export type BuildMob = (scene: LevelScene) => MobView;

/** Что доступно клиентской части уровня и моделям. */
export interface LevelScene {
  scene: THREE.Scene;
  world: World;
  fx: Fx; audio: AudioEngine; physics: Physics;
  quality: Quality;
  /** Тик сервера, по которому нарисованы площадки в этом кадре (дробный). */
  clock(): number;
  shake(p: V3, k: number): void;
}

/** Живые декорации уровня: поезд, облака, гигантские экраны. */
export interface LevelLife {
  update(dt: number, t: number, camera: THREE.PerspectiveCamera): void;
  /** Событие level от сценария. */
  cue?(what: string, o: { p?: V3; n?: number; s?: string }): void;
  /** Переключился механизм или ворота. */
  switched?(id: string, on: boolean): void;
  dispose(): void;
}

/** Клиентская половина уровня; грузится отдельным куском, когда в него заходят. */
export interface LevelClient {
  key: LevelKey;
  look: MapLook;
  /** Свои покрытия и предметы; ключи без приставки уровня. */
  skins?: Record<string, Skin>;
  sides?: Record<string, { top?: SurfaceMat | ExtraSkin; bottom?: SurfaceMat | ExtraSkin }>;
  props?: Record<string, PropSpec>;
  /** Модели мобов уровня по полному ключу «уровень:имя». */
  mobs?: Record<string, BuildMob>;
  /**
   * Свой вид механизма вместо общего: look → сборщик. Возвращает объект в системе механизма (для площадки — её начало координат).
   * Ключ может быть и с родом механизма («gate:laser»): одно имя вида бывает у разных родов.
   * Что такое k: для ворот 0 закрыты … 1 открыты; для ловушки 0 отдыхает, до 0.5 предупреждает, 1 бьёт;
   * для точки действий 0 недоступна, 0.1 ждёт, дальше ход удержания, 1 сделано; для остальных 0 выключен … 1 работает.
   */
  machines?: Record<string, (o: { id: string; kind: MachineKind; scene: LevelScene }) => { root: THREE.Object3D; update?(dt: number, t: number, k: number): void }>;
  life?(s: LevelScene, view: WorldView): LevelLife;
  ambience?: LoopId;
}
export type MachineKind = 'gate' | 'mover' | 'rail' | 'pad' | 'flow' | 'hazard' | 'use';

// ───────────────────────── показания для интерфейса ─────────────────────────

export interface StoryHud {
  goal: string; hint: string; have: number; need: number;
  /** Секунд до срока цели; -1 — без срока. */
  left: number;
  section: number; sections: number;
  boss: { name: string; title: string; hp: number; shield: boolean; open: boolean } | null;
  squad: { id: string; name: string; hero: number; hp: number; bot: boolean; self: boolean; alive: boolean; /** 0..1 сколько ещё продержится лёжа; -1 — на ногах. */ down: number; /** 0..1 как далеко зашла помощь. */ help: number; /** Громкость живого голоса 0..1; нет — молчит. */ voice?: number }[];
  /** Метки целей в пикселях экрана; edge — цель за краем, стрелка показывает angle. */
  marks: { id: string; x: number; y: number; edge: boolean; angle: number; dist: number; icon: string; text: string }[];
  /** Подсказка у механизма: «E — открыть ворота»; k — ход удержания. */
  prompt: { text: string; k: number; hold: boolean } | null;
  jet: number; // 0..1 топливо; -1 — джетпака нет
  carrying: boolean;
  riding: boolean;
  /** Наш игрок лежит: 0..1 осталось времени; -1 — на ногах. */
  down: number;
  wipes: number;
}
