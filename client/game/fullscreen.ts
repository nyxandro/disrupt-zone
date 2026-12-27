/**
 * Игра на весь экран. Только в полном экране, включённом самой страницей, браузер отдаёт игре и Esc, и сочетания
 * вроде Ctrl+W: в обычной вкладке они закрывают её, и запретить это нельзя.
 */
interface KeyboardLock { lock(codes: string[]): Promise<void>; unlock(): void }
const keyboard = () => (navigator as Navigator & { keyboard?: Partial<KeyboardLock> }).keyboard;

/** Клавиши игры, у которых с Ctrl есть своя работа в браузере, и Esc: иначе он сбрасывал бы полный экран на каждой паузе. */
const GAME_KEYS = [
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyR', 'KeyF', 'KeyG', 'KeyQ', 'KeyT', 'KeyC', 'KeyB', 'KeyV', 'KeyX', 'KeyY', 'KeyN',
  'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'ControlLeft', 'ShiftLeft', 'Tab', 'Escape',
];

/** Весь экран выбран для всей игры (кнопкой или запуском приложения), а не только на время боя. */
let whole = false;
let pending: Promise<void> | null = null;
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) whole = false; });

export const canFullscreen = (): boolean => document.fullscreenEnabled;
export const isFullscreen = (): boolean => document.fullscreenElement !== null;

/**
 * Вызывать из ответа на щелчок или клавишу: без действия игрока браузер откажет.
 * Один щелчок может попросить дважды (кнопка и запуск приложения), поэтому второй вызов ждёт первый.
 */
export function enterFullscreen(keep = false): Promise<void> {
  if (!canFullscreen()) return Promise.resolve();
  if (keep) whole = true;
  return pending ??= expand().finally(() => { pending = null; });
}

async function expand(): Promise<void> {
  try {
    if (!isFullscreen()) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    // Есть только в Chrome, Edge и их родне; в остальных от случайного Ctrl+W спасает вопрос перед закрытием.
    await keyboard()?.lock?.(GAME_KEYS);
  } catch (e) {
    // Отказ не мешает играть: игра просто останется в окне.
    if (!isFullscreen()) whole = false;
    console.warn('FULLSCREEN_DENIED: браузер не дал полный экран', e);
  }
}

export function leaveFullscreen(): void {
  keyboard()?.unlock?.();
  if (isFullscreen()) document.exitFullscreen().catch((e) => console.warn('FULLSCREEN_EXIT_FAILED: не удалось выйти из полного экрана', e));
}

/** Бой кончился: сворачиваемся, только если разворачивались ради него. */
export function endFight(): void { if (!whole) leaveFullscreen(); }

export function toggleFullscreen(): void { if (isFullscreen()) leaveFullscreen(); else void enterFullscreen(true); }
