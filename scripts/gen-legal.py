"""Генерирует app/legal-content.ts из .docx с юридическими документами.

Документы остаются источником правды: поправили .docx — перезапустили скрипт.

Запуск:
    python scripts/gen-legal.py [путь_к_папке_с_docx]

По умолчанию берётся ../site_legal_docs относительно корня проекта.
"""

import io
import json
import os
import re
import sys

try:
    import docx
    from docx.table import Table
    from docx.text.paragraph import Paragraph
except ImportError:
    sys.exit("Нужен python-docx:  pip install python-docx")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_SRC = os.path.join(os.path.dirname(ROOT), "site_legal_docs")

# slug -> (файл, заголовок вкладки, описание для метатегов)
DOCS = {
    "oferta": (
        "01_Публичная_оферта.docx",
        "Публичная оферта — UGC Creator Team",
        "Публичная оферта на оказание информационно-консультационных услуг «UGC Creator Team».",
    ),
    "policy": (
        "02_Политика_обработки_ПДн.docx",
        "Политика обработки персональных данных — UGC Creator Team",
        "Политика в отношении обработки персональных данных.",
    ),
    "consent": (
        "03_Согласие_на_обработку_ПДн.docx",
        "Согласие на обработку персональных данных — UGC Creator Team",
        "Согласие на обработку персональных данных.",
    ),
}

SITE = "https://kupin-media.github.io/kupin-ugc-creator-team"

# Правки, применяемые при генерации. Каждая — осознанная и заметная,
# чтобы не было тихого редактирования юридического текста.
FIXES = {
    "policy": [
        # В .docx после «Размещена по адресу:» пусто — подставляем адрес,
        # на который ссылаются два других документа.
        (
            re.compile(r"^Размещена по адресу:\s*$"),
            f"Размещена по адресу: {SITE}/policy",
            "подставлен пустой адрес размещения",
        ),
        # Служебная пометка составителю, не предназначенная для публикации.
        (
            re.compile(r"\s*\(Если фактически используются иностранные сервисы[^)]*\)"),
            "",
            "убрана служебная пометка составителю из п. 5.5",
        ),
    ]
}

META_RE = re.compile(r"^(Редакция от|Размещена по адресу|Размещён по адресу|Размещено по адресу)")
NUMBERED_RE = re.compile(r"^\d")


def apply_fixes(slug, text):
    applied = []
    for pattern, repl, note in FIXES.get(slug, []):
        new = pattern.sub(repl, text)
        if new != text:
            applied.append(note)
            text = new
    return text.strip(), applied


def parse(path, slug):
    d = docx.Document(path)
    raw = []
    for child in d.element.body.iterchildren():
        tag = child.tag.split("}")[-1]
        if tag == "p":
            p = Paragraph(child, d)
            t = p.text.strip()
            if not t:
                continue
            style = p.style.name if p.style is not None else ""
            raw.append({"kind": "p", "style": style, "text": t})
        elif tag == "tbl":
            tb = Table(child, d)
            rows = [[c.text.strip().replace("\n", " ") for c in r.cells] for r in tb.rows]
            raw.append({"kind": "table", "rows": rows})

    notes = []
    for item in raw:
        if item["kind"] == "p":
            item["text"], applied = apply_fixes(slug, item["text"])
            notes.extend(applied)
    raw = [i for i in raw if i["kind"] == "table" or i["text"]]

    title = subtitle = meta = None
    blocks = []
    pending_list = []

    def flush_list():
        if pending_list:
            blocks.append({"t": "ul", "items": list(pending_list)})
            pending_list.clear()

    for i, item in enumerate(raw):
        if item["kind"] == "table":
            flush_list()
            blocks.append({"t": "table", "rows": item["rows"]})
            continue

        text, style = item["text"], item["style"]

        if title is None and style == "Heading 1":
            title = text
            continue
        if subtitle is None and meta is None and not blocks and not NUMBERED_RE.match(text) and len(text) < 130 \
                and style in ("Heading 2", "", "Normal") and not META_RE.match(text):
            subtitle = text
            continue
        if meta is None and META_RE.match(text):
            meta = text
            continue

        if style == "Heading 1":
            flush_list()
            blocks.append({"t": "section", "text": text})
        elif style == "Heading 2":
            flush_list()
            blocks.append({"t": "h2", "text": text})
        elif style == "List Paragraph":
            pending_list.append(text)
        else:
            flush_list()
            blocks.append({"t": "p", "text": text})

    flush_list()
    return {"title": title or "", "subtitle": subtitle or "", "meta": meta or "", "blocks": blocks}, notes


def main():
    src = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_SRC
    if not os.path.isdir(src):
        sys.exit(f"Не найдена папка с документами: {src}")

    out = {}
    for slug, (fname, page_title, description) in DOCS.items():
        path = os.path.join(src, fname)
        if not os.path.isfile(path):
            sys.exit(f"Не найден файл: {path}")
        doc, notes = parse(path, slug)
        doc["pageTitle"] = page_title
        doc["description"] = description
        out[slug] = doc
        counts = {}
        for b in doc["blocks"]:
            counts[b["t"]] = counts.get(b["t"], 0) + 1
        print(f"{slug:8} <- {fname}")
        print(f"         блоков: {counts}")
        for n in notes:
            print(f"         правка: {n}")

    body = json.dumps(out, ensure_ascii=False, indent=2)
    ts = (
        "// СГЕНЕРИРОВАНО скриптом scripts/gen-legal.py — не редактируйте вручную.\n"
        "// Источник: .docx в папке site_legal_docs. Поправили документ —\n"
        "// перезапустите:  python scripts/gen-legal.py\n\n"
        "export type LegalBlock =\n"
        "  | { t: \"section\"; text: string }\n"
        "  | { t: \"h2\"; text: string }\n"
        "  | { t: \"p\"; text: string }\n"
        "  | { t: \"ul\"; items: string[] }\n"
        "  | { t: \"table\"; rows: string[][] };\n\n"
        "export type LegalDoc = {\n"
        "  title: string;\n"
        "  subtitle: string;\n"
        "  meta: string;\n"
        "  pageTitle: string;\n"
        "  description: string;\n"
        "  blocks: LegalBlock[];\n"
        "};\n\n"
        f"export const legalDocs: Record<string, LegalDoc> = {body};\n"
    )
    dest = os.path.join(ROOT, "app", "legal-content.ts")
    io.open(dest, "w", encoding="utf-8", newline="\n").write(ts)
    print(f"\nЗаписано: {dest} ({len(ts)} символов)")


if __name__ == "__main__":
    main()
