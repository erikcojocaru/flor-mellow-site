#!/usr/bin/env python3
"""Regenerate the small "share" pages used for WhatsApp link previews.

WhatsApp cannot attach a photo to a message started from the website, but it
shows a preview card (photo, name, price) for the first link in the message.
The preview is read from the page's og: tags, and catalog.html has one photo
for all products, so every visible product gets its own tiny page:

    p/<slug>.html     og: tags with the product's name, price and photo,
                      and a redirect to catalog.html#<slug> for visitors
    p/img/<slug>.jpg  the main photo, made smaller (WhatsApp skips big images)

Pages of products that are no longer visible are kept, so links in old
WhatsApp chats still work.

Run it after adding a product or changing its name, price or main photo
(together with tools/update-seo.py):

    python tools/update-share-pages.py           # update p/
    python tools/update-share-pages.py --check   # only report; exit code 1 if out of date
"""
import html
import importlib.util
import io
import json
import re
import sys
from pathlib import Path

from PIL import Image, ImageOps

SITE = "https://www.flormellow.ro"
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "p"
THUMB = (800, 800)  # max size; the photo keeps its shape

# same card reader as update-seo.py
_spec = importlib.util.spec_from_file_location("update_seo", Path(__file__).with_name("update-seo.py"))
seo = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(seo)


def variants(tag):
    # data-variants is written in single quotes (the JSON inside uses double quotes)
    m = re.search(r"\sdata-variants='([^']*)'", tag) or re.search(r'\sdata-variants="([^"]*)"', tag)
    return json.loads(html.unescape(m.group(1))) if m else {}


def price_label(tag):
    prices = []
    for raw in [seo.attr(tag, "data-price") or ""] + [
        v.get("price", "") for v in variants(tag).values()
    ]:
        digits = re.sub(r"\D", "", str(raw))
        if digits:
            prices.append(int(digits))
    if not prices:
        return ""
    low = min(prices)
    return f"{'de la ' if low != max(prices) else ''}{low} RON"


def short(text, limit=150):
    text = re.sub(r"\s+", " ", text.replace("\xa0", " ")).strip()
    if len(text) <= limit:
        return text
    return text[:limit].rsplit(" ", 1)[0].rstrip(",;:.–-") + "…"


def products():
    page = re.sub(r"<!--.*?-->", "", seo.CATALOG.read_bytes().decode("utf-8"), flags=re.S)
    for tag in seo.opening_tags(page):
        yield {
            "slug": seo.attr(tag, "data-slug") or seo.attr(tag, "id"),
            "title": seo.attr(tag, "data-title"),
            "img": seo.attr(tag, "data-img"),
            "price": price_label(tag),
            "desc": short(seo.attr(tag, "data-desc") or ""),
        }


def thumbnail(src):
    with Image.open(src) as im:
        im = ImageOps.exif_transpose(im).convert("RGB")
        im.thumbnail(THUMB, Image.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, "JPEG", quality=82, optimize=True, progressive=True)
        return buf.getvalue(), im.size


def page_html(p, size):
    e = lambda s: html.escape(s, quote=True)
    target = f"../catalog.html#{p['slug']}"
    desc = " · ".join(x for x in (p["price"], p["desc"]) if x)
    return f"""<!DOCTYPE html>
<html lang="ro">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>{e(p['title'])} – Flor Mellow</title>
<meta name="robots" content="noindex"/>
<meta name="description" content="{e(desc)}"/>
<meta property="og:type" content="website"/>
<meta property="og:site_name" content="Flor Mellow"/>
<meta property="og:title" content="{e(p['title'])}"/>
<meta property="og:description" content="{e(desc)}"/>
<meta property="og:url" content="{SITE}/p/{p['slug']}.html"/>
<meta property="og:image" content="{SITE}/p/img/{p['slug']}.jpg"/>
<meta property="og:image:type" content="image/jpeg"/>
<meta property="og:image:width" content="{size[0]}"/>
<meta property="og:image:height" content="{size[1]}"/>
<meta property="og:image:alt" content="{e(p['title'])}"/>
<meta name="twitter:card" content="summary_large_image"/>
<script>location.replace({json.dumps(target)});</script>
</head>
<body style="font-family:sans-serif;text-align:center;padding:40px 20px">
<p><a href="{e(target)}">Vezi {e(p['title'])} în catalogul Flor Mellow</a></p>
</body>
</html>
"""


def main():
    check_only = "--check" in sys.argv
    changed, count = [], 0
    for p in products():
        count += 1
        src = ROOT / p["img"]
        if not src.is_file():
            print(f"WARNING: main photo not found for {p['title']}: {p['img']}")
            continue
        jpg, size = thumbnail(src)
        files = {OUT / "img" / f"{p['slug']}.jpg": jpg,
                 OUT / f"{p['slug']}.html": page_html(p, size).encode("utf-8")}
        for path, data in files.items():
            if path.is_file() and path.read_bytes() == data:
                continue
            changed.append(path.relative_to(ROOT).as_posix())
            if not check_only:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)

    visible = {f"{p['slug']}.html" for p in products()}
    old = sorted(f.name for f in OUT.glob("*.html") if f.name not in visible) if OUT.is_dir() else []
    print(f"Visible products: {count}; files {'to update' if check_only else 'updated'}: {len(changed)}")
    for c in changed[:10]:
        print("  " + c)
    if len(changed) > 10:
        print(f"  ... and {len(changed) - 10} more")
    if old:
        print(f"Kept pages of products no longer visible (old links keep working): {len(old)}")
    if check_only and changed:
        print("p/ is OUT OF DATE - run: python tools/update-share-pages.py")
        sys.exit(1)


if __name__ == "__main__":
    main()
