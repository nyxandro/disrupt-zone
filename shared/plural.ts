const rules = new Intl.PluralRules('ru');
/** «1 бот, 2 бота, 5 ботов». */
export function plural(n: number, one: string, few: string, many: string): string {
  const r = rules.select(n);
  return `${n} ${r === 'one' ? one : r === 'few' ? few : many}`;
}
