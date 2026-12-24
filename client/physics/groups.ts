/** Кто с кем сталкивается: мир, осколки и до десяти кукол, у каждой свой разряд. */
export const STATIC_BIT = 1;
export const DEBRIS_BIT = 2;
export const DOLL_BIT = 4;
export const STATIC_BITS = STATIC_BIT | DEBRIS_BIT;
export const MAX_DOLLS = 10;
export const groups = (member: number, filter: number): number => ((member & 0xffff) << 16) | (filter & 0xffff);
