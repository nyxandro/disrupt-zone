/** Общее для всех экранов: действия игры, звуки, текущие настройки и показ ошибок. */
import type { Settings, UiActions } from '../contracts';
import { Sounds } from './dom';

export interface Ctx {
  actions: UiActions;
  snd: Sounds;
  /** Текущие значения: приходят в showMenu, дальше меняются через applySettings. */
  readonly settings: Settings;
  loadSettings(s: Settings): void;
  applySettings(patch: Partial<Settings>): void;
  onSettings(cb: (s: Settings) => void): void;
  error(code: string, text: string): void;
  /** Выполнить действие с сервером: кнопка занята, ошибка — плашкой. */
  run(btn: HTMLButtonElement, act: () => Promise<void>): void;
}

const CODED = /^([A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+):?\s*([\s\S]*)$/;
/** Разбирает «КОД: текст»; технические английские сообщения игроку не показываем. */
export function explain(e: unknown): { code: string; text: string } {
  const raw = e instanceof Error ? e.message : String(e);
  const own = e instanceof Error && 'code' in e && typeof e.code === 'string' ? e.code : null;
  if (own && /[а-яё]/i.test(raw)) return { code: own, text: raw };
  const m = CODED.exec(raw);
  const text = m ? m[2] : raw;
  return {
    code: m ? m[1] : 'UI_ACTION_FAILED',
    text: /[а-яё]/i.test(text) ? text : 'Сервер не ответил или послал подальше. Подожди немного и попробуй ещё раз.',
  };
}

export function createContext(actions: UiActions, error: (code: string, text: string) => void): Ctx {
  const listeners: ((s: Settings) => void)[] = [];
  let settings: Settings | null = null;
  const spread = (s: Settings) => { settings = s; for (const l of listeners) l(s); };
  const ctx: Ctx = {
    actions, error,
    snd: new Sounds(actions),
    get settings() {
      if (!settings) throw new Error('UI_SETTINGS_MISSING: сначала нужно вызвать showMenu с профилем и настройками');
      return settings;
    },
    loadSettings(s) { spread({ ...s }); },
    applySettings(patch) {
      const next = { ...ctx.settings, ...patch };
      spread(next);
      actions.setSettings(next);
    },
    onSettings(cb) { listeners.push(cb); },
    run(btn, act) {
      if (btn.disabled) return;
      btn.disabled = true; btn.classList.add('is-busy');
      act().catch((e: unknown) => {
        console.error('UI_ACTION_FAILED', e);
        const { code, text } = explain(e);
        error(code, text);
      }).finally(() => { btn.disabled = false; btn.classList.remove('is-busy'); });
    },
  };
  return ctx;
}
