/** Сценарий уровня «Ctrl+Z»: отрезки лежат рядом, в папке core. */
import type { LevelScript } from '../api';
import { boot } from './core/boot';
import { Director } from './core/director';
import { firewall } from './core/firewall';
import { Cursor, ErrorWindow, Undoer } from './core/guards';
import { meeting } from './core/meeting';
import { memory } from './core/memory';
import { office } from './core/office';

export const script: LevelScript = {
  sections: [boot, memory, firewall, meeting, office],
  brains: { 'core:cursor': () => new Cursor(), 'core:window': () => new ErrorWindow(), 'core:undo': () => new Undoer(), 'core:director': () => new Director() },
};
