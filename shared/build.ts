declare const __SHARED_STAMP__: string | undefined;

/**
 * Отпечаток папки shared, одинаковый у сервера и страницы из одной сборки (ставит vite.config.ts).
 * Не совпал — вкладку открыли до выкладки: она не знает нового оружия и схемы и сломалась бы посреди боя.
 * В разработке (pnpm dev) отпечатка у сервера нет: страница и сервер обновляются на ходу, сверять нечего.
 */
export const BUILD: string | null = typeof __SHARED_STAMP__ === 'undefined' ? null : __SHARED_STAMP__;
