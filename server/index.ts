import { existsSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { LobbyRoom, defineRoom, defineServer } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import express from 'express';
import { LOBBY_NAME, ROOM_NAME, SERVER_PORT, STORY_ROOM } from '../shared/config';
import { MAPS } from '../shared/maps';
import { World } from '../shared/sim/world';
import { LEVELS } from '../shared/story';
import { navFor } from './bots/nav';
import { ArenaRoom } from './room/ArenaRoom';
import { StoryRoom } from './story/StoryRoom';
import { levelNav } from './story/nav';

class Lobby extends LobbyRoom { seatReservationTimeout = 40; }

/** Собранный клиент (pnpm build): на сервере игра живёт на одном адресе вместе с комнатами. */
const dist = fileURLToPath(new URL('../dist', import.meta.url));

const server = defineServer({
  greet: false,
  // Сжатие выключено: сообщения крошечные, а оно добавляет задержку.
  transport: new WebSocketTransport({ perMessageDeflate: false }),
  rooms: {
    [LOBBY_NAME]: defineRoom(Lobby),
    [ROOM_NAME]: defineRoom(ArenaRoom).enableRealtimeListing().sortBy({ clients: -1 }),
    [STORY_ROOM]: defineRoom(StoryRoom).enableRealtimeListing().sortBy({ clients: -1 }),
  },
  express: (app) => {
    app.get('/healthz', (_req, res) => { res.type('text').send('ok'); });
    if (!existsSync(dist)) return;
    // Файлы сборки неизменны (в имени — отпечаток содержимого), поэтому сжимаем один раз и держим в памяти.
    const packed = new Map<string, Buffer>();
    app.get(/^\/assets\/[\w.-]+\.(js|css)$/, (req, res, next) => {
      const file = join(dist, req.path);
      if (!/\bgzip\b/.test(req.headers['accept-encoding'] ?? '') || !existsSync(file)) { next(); return; }
      let body = packed.get(file);
      if (!body) { body = gzipSync(readFileSync(file)); packed.set(file, body); }
      res.set({ 'Content-Encoding': 'gzip', 'Cache-Control': 'public, max-age=31536000, immutable', Vary: 'Accept-Encoding' }).type(extname(file)).send(body);
    });
    app.use(express.static(dist));
  },
});

// Сетка путей для ботов считается до секунды: делаем это до первых игроков, а не посреди боя.
for (const map of Object.values(MAPS)) navFor(new World(map));

await server.listen(SERVER_PORT);
console.log(`Сервер Disrupt Zone: порт ${SERVER_PORT}`);

// Уровни прохождения крупнее арен: их дороги считаем уже на ходу, по одной карте, чтобы сервер поднялся сразу.
const ahead = [...LEVELS];
function prepareNext() {
  const level = ahead.shift();
  if (!level) return;
  // Сломанная карта одного уровня не должна уронить остальную игру: при входе на уровень ошибка повторится и дойдёт до игрока.
  try { levelNav(level); } catch (e) { console.error(`STORY_NAV_FAILED: уровень «${level.key}»`, e); }
  setImmediate(prepareNext);
}
setImmediate(prepareNext);
