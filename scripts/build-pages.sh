#!/usr/bin/env bash
# Собирает статический снимок сайта для GitHub Pages.
#
# Сайт рендерится Cloudflare Worker'ом, а Pages отдаёт только статику, поэтому
# мы поднимаем прод-сервер, забираем отрендеренный HTML и складываем его вместе
# с ассетами сборки. Абсолютные пути переписываются под подкаталог Pages.
#
# Использование:  bash scripts/build-pages.sh [BASE_PATH]
#   BASE_PATH — подкаталог публикации, по умолчанию /kupin-ugc-creator-team

set -euo pipefail

BASE="${1:-/kupin-ugc-creator-team}"
BASE="${BASE%/}"                       # без завершающего слэша
BASE_NOSLASH="${BASE#/}"               # без ведущего слэша
PORT="${PORT:-3000}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/pages-dist"

cd "$ROOT"

echo "==> Сборка проекта"
WRANGLER_LOG_PATH=.wrangler/wrangler.log npx vinext build

echo "==> Запуск прод-сервера на порту $PORT"
WRANGLER_LOG_PATH=.wrangler/wrangler.log npx vinext start >/tmp/vinext-pages.log 2>&1 &
SERVER_PID=$!
trap 'kill "$SERVER_PID" 2>/dev/null || true' EXIT

for i in $(seq 1 60); do
  if curl -sf -o /dev/null "http://localhost:$PORT/"; then break; fi
  if [ "$i" = "60" ]; then echo "Сервер не поднялся:"; cat /tmp/vinext-pages.log; exit 1; fi
  sleep 1
done

echo "==> Сохранение отрендеренных страниц"
rm -rf "$OUT"; mkdir -p "$OUT"
cp -r "$ROOT/dist/client/." "$OUT/"
rm -rf "$OUT/.vite" "$OUT/vinext-client-entry-manifest.json" "$OUT/.assetsignore" "$OUT/_headers"

# Маршруты сайта. Каждый кладётся как <маршрут>/index.html, чтобы Pages
# отдавал его по «чистому» адресу без .html на конце.
ROUTES=("/" "/oferta" "/policy" "/consent")
HTML_FILES=()
for r in "${ROUTES[@]}"; do
  if [ "$r" = "/" ]; then dest="$OUT/index.html"; else mkdir -p "$OUT${r}"; dest="$OUT${r}/index.html"; fi
  curl -sf "http://localhost:$PORT$r" -o "$dest" || { echo "Не удалось получить $r"; exit 1; }
  HTML_FILES+=("$dest")
  echo "    $r -> ${dest#$OUT/}"
done

kill "$SERVER_PID" 2>/dev/null || true
trap - EXIT

echo "==> Переписывание путей под $BASE"

ASSETS=("_next/")
for f in "$ROOT/public/"*; do ASSETS+=("$(basename "$f")"); done

for html in "${HTML_FILES[@]}"; do
  # 1. Атрибуты href/src
  perl -pi -e "s{(href|src)=\"/(?!$BASE_NOSLASH/)}{\$1=\"$BASE/}g" "$html"

  # 2. url(...) в инлайновых стилях (там лежат @font-face)
  perl -pi -e "s{url\(/(?!$BASE_NOSLASH/)}{url($BASE/}g" "$html"

  # 3. Пути внутри RSC-payload: _next и файлы из public/
  for a in "${ASSETS[@]}"; do
    perl -pi -e "s{(?<!/$BASE_NOSLASH)/\Q$a\E}{$BASE/$a}g" "$html"
  done
done

# 4. url(...) в собранном CSS
for css in "$OUT/_next/static/css/"*.css; do
  [ -e "$css" ] || continue
  perl -pi -e "s{url\(/(?!$BASE_NOSLASH/)}{url($BASE/}g" "$css"
done

# 5. Резолвер base в Vite: function(e){return`/`+e} — используется для
#    modulepreload динамических чанков. Имя переменной меняется между сборками,
#    поэтому ищем по форме функции.
PATCHED=0
for js in "$OUT/_next/static/chunks/"*.js; do
  [ -e "$js" ] || continue
  before=$(md5sum < "$js")
  perl -pi -e 's{function\(([a-zA-Z_\$][\w\$]*)\)\{return`/`\+\1\}}{function($1){return`'"$BASE"'/`+$1}}g' "$js"
  after=$(md5sum < "$js")
  [ "$before" != "$after" ] && PATCHED=$((PATCHED+1))
done
echo "    пропатчено JS-файлов (base-резолвер): $PATCHED"

# Jekyll на Pages игнорирует папки, начинающиеся с _
touch "$OUT/.nojekyll"

echo "==> Проверка: абсолютные пути мимо $BASE"
for html in "${HTML_FILES[@]}"; do
  LEFT=$(perl -ne 'while (/(?:href|src)="(\/[^"]*)"|url\((\/[^)]*)\)/g) { my $p = defined $1 ? $1 : $2; print "$p\n" unless $p =~ m{^'"$BASE"'/}; }' "$html" | sort -u)
  if [ -n "$LEFT" ]; then echo "ОСТАЛИСЬ в ${html#$OUT/}:"; echo "$LEFT"; exit 1; fi
done
echo "    чисто во всех страницах"

echo
echo "Готово: $OUT ($(find "$OUT" -type f | wc -l) файлов)"
echo "Публикация:  bash scripts/deploy-pages.sh"
