#!/usr/bin/env bash
# Выкладка игры на remote-vibe-station: собрать образ здесь, передать на сервер, запустить и проверить.
# Идущие бои прерываются: контейнер заменяется новым.
set -euo pipefail
cd "$(dirname "$0")/.."

HOST=remote-vibe-station
DIR=/opt/projects/disrupt-zone
URL=https://disrupt-zone.nyxandro.ru
TAG=$(date -u +%Y%m%d-%H%M%S)

docker build -t "disrupt-zone:$TAG" .
docker save "disrupt-zone:$TAG" | gzip | ssh "$HOST" 'gunzip | docker load'
ssh "$HOST" "mkdir -p $DIR"
scp -q deploy/compose.yaml "$HOST:$DIR/compose.yaml"
# Метка хранится рядом с compose: docker compose на сервере берёт её из .env сам.
ssh "$HOST" "cd $DIR && echo TAG=$TAG > .env && docker compose up -d --wait --wait-timeout 60 && echo \"\$(date -u +%FT%TZ) $TAG\" >> releases.log"
# Мимо VPN на этой машине: проверяем сам сервер, а не дорогу через VPN.
curl -fsS --noproxy '*' --retry 5 --retry-all-errors --retry-delay 3 -o /dev/null "$URL/healthz"
echo "Выложено: $URL (образ disrupt-zone:$TAG)"
