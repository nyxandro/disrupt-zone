import type * as THREE from 'three';
import type { AudioEngine, CreateCharacter, Fx, Physics, ScreenFx, Settings, UI, ViewModel, WorldView } from '../contracts';
import type { World } from '../../shared/sim/world';
import type { StoryKit } from '../story/kit';
import type { Voice } from '../voice';
import type { Input } from './input';
import type { Renderer } from './render';

/** Всё, что живёт дольше одного боя: создаётся один раз при запуске. */
export interface Parts {
  renderer: Renderer;
  world: World;
  worldView: WorldView;
  fx: Fx;
  physics: Physics;
  screen: ScreenFx;
  audio: AudioEngine;
  voice: Voice;
  ui: UI;
  input: Input;
  vm: ViewModel;
  createCharacter: CreateCharacter;
  settings: Settings;
  /** Модели и механизмы уровня прохождения; в дедматче и в меню — null. */
  kit: StoryKit | null;
}
export type Vec = THREE.Vector3;
