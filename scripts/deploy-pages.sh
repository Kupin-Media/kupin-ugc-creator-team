#!/usr/bin/env bash
# Публикует содержимое pages-dist/ в ветку gh-pages.
#
# Ветка деплоя не хранит историю — каждый раз force-push одного коммита,
# потому что это собранный артефакт, а не исходники.
#
# Использование:  bash scripts/deploy-pages.sh ["сообщение коммита"]

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/pages-dist"
MSG="${1:-Обновление статической публикации}"
REMOTE="$(git -C "$ROOT" remote get-url origin)"

[ -d "$OUT" ] || { echo "Нет $OUT — сначала запустите scripts/build-pages.sh"; exit 1; }
[ -f "$OUT/index.html" ] || { echo "В $OUT нет index.html"; exit 1; }

cd "$OUT"
rm -rf .git
git init -q
git checkout -qb gh-pages
git add -A
git commit -q -m "$MSG"
git remote add origin "$REMOTE"
git push -q --force origin gh-pages
echo "Опубликовано в gh-pages: $(git log --oneline -1)"
