"""Генерирует фирменный знак Kupin Media во всех нужных форматах.

Монограмма «K» в брендовом коралловом. Геометрия задана один раз
в долях от стороны, поэтому SVG и растровые версии совпадают.

Запуск:
    python scripts/gen-logo.py

Кладёт в public/: favicon.svg, favicon.ico, icon-192.png, icon-512.png,
apple-touch-icon.png
"""

import io
import os
import sys

try:
    from PIL import Image, ImageDraw
except ImportError:
    sys.exit("Нужен Pillow:  pip install Pillow")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUBLIC = os.path.join(ROOT, "public")

CORAL = "#ff6049"   # --coral
CREAM = "#fffaf1"   # --cream

# Геометрия в долях стороны квадрата
RADIUS = 0.09
STEM = (0.215, 0.175, 0.375, 0.825)     # x1, y1, x2, y2
JOINT = (0.355, 0.50)                    # точка схождения перекладин
# Концы перекладин подобраны так, чтобы поля справа и сверху совпали с
# полями стойки: обводка выступает за конечную точку на половину толщины
# по перпендикуляру, поэтому координаты чуть меньше «на глаз».
ARM_UP = (0.765, 0.19)
ARM_DOWN = (0.765, 0.81)
ARM_W = 0.155


def svg() -> str:
    def p(v: float) -> str:
        return f"{v * 100:.4g}"

    x1, y1, x2, y2 = STEM
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-label="Kupin Media">
  <rect width="100" height="100" rx="{p(RADIUS)}" fill="{CORAL}"/>
  <g stroke="{CREAM}" stroke-width="{p(ARM_W)}" stroke-linecap="butt" fill="none">
    <path d="M{p(JOINT[0])} {p(JOINT[1])} L{p(ARM_UP[0])} {p(ARM_UP[1])}"/>
    <path d="M{p(JOINT[0])} {p(JOINT[1])} L{p(ARM_DOWN[0])} {p(ARM_DOWN[1])}"/>
  </g>
  <rect x="{p(x1)}" y="{p(y1)}" width="{p(x2 - x1)}" height="{p(y2 - y1)}" fill="{CREAM}"/>
</svg>
'''


def raster(size: int, transparent_bg: bool = False) -> Image.Image:
    # Рисуем с четырёхкратным запасом и уменьшаем — края получаются гладкими
    ss = 4
    s = size * ss
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    if not transparent_bg:
        r = RADIUS * s
        d.rounded_rectangle([0, 0, s - 1, s - 1], radius=r, fill=CORAL)

    w = int(ARM_W * s)
    j = (JOINT[0] * s, JOINT[1] * s)
    d.line([j, (ARM_UP[0] * s, ARM_UP[1] * s)], fill=CREAM, width=w)
    d.line([j, (ARM_DOWN[0] * s, ARM_DOWN[1] * s)], fill=CREAM, width=w)

    x1, y1, x2, y2 = STEM
    d.rectangle([x1 * s, y1 * s, x2 * s, y2 * s], fill=CREAM)

    return img.resize((size, size), Image.LANCZOS)


def main():
    os.makedirs(PUBLIC, exist_ok=True)

    path = os.path.join(PUBLIC, "favicon.svg")
    io.open(path, "w", encoding="utf-8", newline="\n").write(svg())
    print("favicon.svg")

    for name, size in [("icon-192.png", 192), ("icon-512.png", 512), ("apple-touch-icon.png", 180)]:
        raster(size).save(os.path.join(PUBLIC, name))
        print(f"{name} ({size}x{size})")

    # .ico с несколькими размерами — для старых браузеров и закладок
    ico_sizes = [16, 24, 32, 48, 64]
    frames = [raster(n) for n in ico_sizes]
    frames[-1].save(
        os.path.join(PUBLIC, "favicon.ico"),
        format="ICO",
        sizes=[(n, n) for n in ico_sizes],
        append_images=frames[:-1],
    )
    print(f"favicon.ico ({', '.join(str(n) for n in ico_sizes)})")


if __name__ == "__main__":
    main()
