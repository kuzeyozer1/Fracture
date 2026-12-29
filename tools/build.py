#!/usr/bin/env python3
"""Builds the Fracture SMP site into _site/ and checks it.

Every page in src/ starts with a header comment:
    <!--page title="..." desc="..." nav="home"-->
and may have <!--head--> ... <!--/head--> and <!--scripts--> ... <!--/scripts--> parts.
The rest of the page goes into src/_partials/layout.html.

    python3 tools/build.py            build into _site/
    python3 tools/build.py --check    build, then fail if a link, image or #anchor is broken

SITE_URL (for example https://kuzeyozer1.github.io/Fracture-) is used for canonical and
social-preview links. GitHub Actions sets it; locally it can be left empty.
"""
import html
import os
import re
import shutil
import sys
import time
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
OUT = ROOT / "_site"
SITE = re.sub(r"^http://", "https://", os.environ.get("SITE_URL", "").rstrip("/"))  # GitHub serves the site over https
BUILD = time.strftime("%Y%m%d%H%M")

HEADER = re.compile(r"^\s*<!--page(.*?)-->", re.S)
ATTR = re.compile(r'(\w+)="([^"]*)"')


def part(text, name):
    m = re.search(r"<!--%s-->(.*?)<!--/%s-->" % (name, name), text, re.S)
    return (m.group(1).strip(), text[: m.start()] + text[m.end():]) if m else ("", text)


def build():
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir()
    layout = (SRC / "_partials" / "layout.html").read_text(encoding="utf-8")
    pages = sorted(p for p in SRC.glob("*.html"))
    for p in pages:
        text = p.read_text(encoding="utf-8")
        m = HEADER.match(text)
        if not m:
            sys.exit(f"{p.name}: missing <!--page ...--> header")
        meta = dict(ATTR.findall(m.group(1)))
        body = text[m.end():]
        head, body = part(body, "head")
        scripts, body = part(body, "scripts")
        name = "" if p.name == "index.html" else p.name
        out = layout
        for k, v in {
            "title": html.escape(meta.get("title", "Fracture SMP")),
            "desc": html.escape(meta.get("desc", "")),
            "url": f"{SITE}/{name}",
            "site": SITE,
            "build": BUILD,
            "head": head,
            "scripts": scripts,
            "body": body.strip(),
        }.items():
            out = out.replace("{{%s}}" % k, v)
        nav = meta.get("nav", "")
        if nav:
            out = out.replace(f'data-nav="{nav}"', f'data-nav="{nav}" aria-current="page"')
        if meta.get("base") == "root":  # the 404 page is served at any path, so its links must start at the site root
            base = (os.environ.get("BASE_PATH", "/").rstrip("/") + "/")
            out = out.replace("<head>", f'<head>\n<base href="{base}">', 1)
        (OUT / p.name).write_text(out, encoding="utf-8")
    shutil.copytree(ROOT / "assets", OUT / "assets")
    for extra in ("manifest.webmanifest", "robots.txt", "CNAME"):
        if (ROOT / extra).exists():
            shutil.copy(ROOT / extra, OUT / extra)
    (OUT / ".nojekyll").write_text("")
    sitemap = ["<?xml version=\"1.0\" encoding=\"UTF-8\"?>", '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for p in pages:
        if p.name != "404.html":
            sitemap.append(f"  <url><loc>{SITE}/{'' if p.name == 'index.html' else p.name}</loc></url>")
    sitemap.append("</urlset>")
    (OUT / "sitemap.xml").write_text("\n".join(sitemap) + "\n")
    print(f"built {len(pages)} pages into {OUT.relative_to(ROOT)}/")


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.refs, self.ids, self.dupes = [], set(), set()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            if a["id"] in self.ids:
                self.dupes.add(a["id"])
            self.ids.add(a["id"])
        for key in ("href", "src"):
            if a.get(key) and not (tag == "link" and a.get("rel") in ("canonical",)) and not (tag == "base"):
                self.refs.append((tag, a[key]))


def check():
    problems = []
    parsed = {}
    for f in OUT.glob("*.html"):
        lp = Links()
        lp.feed(f.read_text(encoding="utf-8"))
        parsed[f.name] = lp
        for d in lp.dupes:
            problems.append(f"{f.name}: id '{d}' is used twice")
    for name, lp in parsed.items():
        if name == "404.html":
            continue  # its links start at the site root via <base>; they are the same as the other pages'
        for tag, ref in lp.refs:
            if re.match(r"^(https?:|mailto:|data:|javascript:)", ref) or "{{" in ref:
                continue
            path, _, frag = ref.partition("#")
            path = path.split("?")[0]
            target = name if path == "" else ("index.html" if path in ("./", "/") else path)
            if not (OUT / target).exists():
                problems.append(f"{name}: <{tag}> points at missing file '{ref}'")
            elif frag and target.endswith(".html") and frag not in parsed[target].ids:
                problems.append(f"{name}: link '{ref}' has no #{frag} on {target}")
    # images referenced from JavaScript strings ('assets/...png')
    for f in list(OUT.glob("*.html")) + list((OUT / "assets").glob("*.js")):
        for ref in re.findall(r"""['"](assets/[\w./-]+\.(?:png|webp|jpg|svg))['"]""", f.read_text(encoding="utf-8")):
            if not (OUT / ref).exists():
                problems.append(f"{f.name}: script uses missing image '{ref}'")
    if problems:
        print("\n".join("✗ " + p for p in problems))
        sys.exit(f"{len(problems)} problem(s)")
    print(f"✓ checked {len(parsed)} pages: every local link, image and #anchor exists")


if __name__ == "__main__":
    build()
    if "--check" in sys.argv:
        check()
