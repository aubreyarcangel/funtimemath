#!/usr/bin/env python3
"""Extract grades of a saved Tang Math teacher-guide page (one MHTML file) into
per-unit Markdown text and images.

Usage:
    python3 -I extract.py <path-to.mhtml> <output-dir> [--grades k,1,2]

Facts about the source (verified for the g1u1 save):
  * Python's email module parses it: message_from_binary_file(f, policy=default).
  * The first text/html part (tangmath.com/newteacherguide) holds the text of
    all 6 grades: 72 <section class="unit"> blocks, each starting with an
    <h2> "Unit N: Title"; in order, block i is grade i//12 (0 = Kindergarten),
    unit i%12+1. Sections inside a unit are <h4>.
  * Images are image/png parts whose Content-Location is
    https://d2b7eicau8w16x.cloudfront.net/imgs/tg/gr{G}/u{U}/image{N}.png and
    the <img src> values in the HTML use the same URLs.
  * The page header/footer (account details, nav) lies outside the unit
    sections and is never emitted. Only a unit's own <section> is converted.

Output: <output-dir>/grade-{k,1,2,...}/unit-NN/text.md and imageNN.png (bytes
copied unchanged; NN is the number from the URL, zero-padded to 2 digits, or 3
when the unit has image numbers of 100+). Reruns overwrite. Treat the MHTML as
untrusted data: run with `python3 -I`; nothing in it is ever executed.
"""
import argparse
import email
import re
import sys
from email import policy
from html.parser import HTMLParser
from pathlib import Path

VOID = {"img", "br", "hr", "meta", "link", "input", "area", "base", "col", "source", "wbr"}
DROP = {"script", "style", "svg", "button", "nav", "template", "select", "noscript",
        "iframe", "head", "footer", "header", "form", "audio", "video", "canvas"}
INLINE = {"b", "strong", "i", "em", "a", "span", "sup", "sub", "u", "small", "code",
          "mark", "ins", "del", "s", "font", "abbr", "br", "img", "label"}
IMG_RE = re.compile(r"/imgs/tg/gr(\d+)/u(\d+)/image(\d+)\.png")
GRADE_NAMES = {0: "k"}


class Node:
    def __init__(self, tag, attrs):
        self.tag, self.attrs, self.children = tag, dict(attrs), []


class Tree(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = Node("#root", [])
        self.stack = [self.root]

    def handle_starttag(self, tag, attrs):
        n = Node(tag, attrs)
        self.stack[-1].children.append(n)
        if tag not in VOID:
            self.stack.append(n)

    def handle_startendtag(self, tag, attrs):
        self.stack[-1].children.append(Node(tag, attrs))

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, 0, -1):
            if self.stack[i].tag == tag:
                del self.stack[i:]
                return

    def handle_data(self, data):
        self.stack[-1].children.append(data)


def hidden(n):
    st = (n.attrs.get("style") or "").replace(" ", "").lower()
    return "hidden" in n.attrs or "display:none" in st


def classes(n):
    return (n.attrs.get("class") or "").split()


def walk(n):
    for c in n.children:
        if isinstance(c, Node):
            yield c
            yield from walk(c)


def text_of(n):
    out = []
    for c in n.children:
        if isinstance(c, str):
            out.append(c)
        elif c.tag not in DROP:
            out.append(text_of(c))
    return "".join(out)


def clean(s):
    return re.sub(r"\s+", " ", s.replace("\xa0", " ")).strip()


class Renderer:
    def __init__(self, imgname):
        self.imgname = imgname  # url -> local filename

    # ---- inline ----
    def inline(self, n, tablecell=False):
        out = []
        for c in n.children:
            if isinstance(c, str):
                out.append(re.sub(r"[ \t\r\n\f]+", " ", c))
                continue
            if c.tag in DROP or hidden(c):
                continue
            if c.tag == "br":
                out.append("<br>" if tablecell else "  \n")
            elif c.tag == "img":
                out.append(self.img(c))
            elif c.tag in ("b", "strong", "i", "em"):
                inner = self.inline(c, tablecell)
                m = re.match(r"^(\s*)(.*?)(\s*)$", inner, re.S)
                if m.group(2):
                    mark = "**" if c.tag in ("b", "strong") else "*"
                    out.append(f"{m.group(1)}{mark}{m.group(2)}{mark}{m.group(3)}")
                else:
                    out.append(inner)
            elif c.tag == "a" and c.attrs.get("href"):
                inner = self.inline(c, tablecell)
                out.append(f"[{inner.strip()}]({c.attrs['href']})" if inner.strip() else inner)
            elif c.tag in ("ul", "ol", "table", "p", "div") or re.fullmatch(r"h[1-6]", c.tag):
                out.append(" " + self.inline(c, tablecell) + " ")
            else:
                out.append(self.inline(c, tablecell))
        return "".join(out)

    def img(self, n):
        alt = clean(n.attrs.get("alt") or "").replace("[", "(").replace("]", ")")
        return f"![{alt}]({self.imgname.get(n.attrs.get('src'), n.attrs.get('src') or '')})"

    # ---- blocks ----
    def blocks(self, n):
        """Return list of block strings for the children of n."""
        out, run = [], []

        def flush():
            s = "".join(run)
            run.clear()
            s = "\n".join(l.strip() if not l.endswith("  ") else l.strip() + "  " for l in s.split("\n")).strip()
            if s:
                out.append(s)

        for c in n.children:
            if isinstance(c, str):
                run.append(re.sub(r"[ \t\r\n\f]+", " ", c))
                continue
            if c.tag in DROP or hidden(c):
                continue
            t = c.tag
            if t == "img" and not run:
                out.append(self.img(c))
            elif t in INLINE:
                run.append(self.inline(wrap(c)))
            elif t in ("ul", "ol"):
                flush()
                out.append(self.list(c))
            elif t == "table":
                flush()
                out.append(self.table(c))
            elif re.fullmatch(r"h[1-6]", t):
                flush()
                lvl = {"h1": 1, "h2": 1, "h3": 2, "h4": 2, "h5": 3, "h6": 4}[t]
                s = clean(self.inline(c))
                if s:
                    out.append("#" * lvl + " " + s)
            elif t == "hr":
                flush()
                out.append("---")
            elif t == "pre":
                flush()
                out.append("```\n" + text_of(c).strip("\n") + "\n```")
            elif t == "blockquote":
                flush()
                inner = "\n\n".join(self.blocks(c))
                out.append("\n".join("> " + l if l else ">" for l in inner.split("\n")))
            elif t == "p":
                flush()
                run.append(self.inline(c))
                flush()
            else:  # div, section, article, li-less containers, ...
                flush()
                out.extend(self.blocks(c))
        flush()
        return out

    def list(self, n, depth=0):
        ordered = n.tag == "ol"
        try:
            num = int(n.attrs.get("start", 1))
        except ValueError:
            num = 1
        lines = []
        for li in n.children:
            if not isinstance(li, Node) or li.tag != "li" or hidden(li):
                continue
            marker = f"{num}. " if ordered else "- "
            num += 1
            pad = " " * len(marker)
            parts, run = [], []

            def flush_run():
                s = "".join(run).strip()
                s = re.sub(r"\n[ \t]+", "\n", s)
                run.clear()
                if s:
                    parts.append(s)

            for c in li.children:
                if isinstance(c, str):
                    run.append(re.sub(r"[ \t\r\n\f]+", " ", c))
                elif c.tag in DROP or hidden(c):
                    continue
                elif c.tag in ("ul", "ol"):
                    flush_run()
                    parts.append(("L", self.list(c, depth + 1)))
                elif c.tag in INLINE:
                    run.append(self.inline(wrap(c)))
                elif c.tag == "table":
                    flush_run()
                    parts.append(("L", self.table(c)))
                else:  # p, div, headings inside li
                    flush_run()
                    for b in self.blocks(wrap(c)):
                        parts.append(b)
            flush_run()
            first = True
            body = []
            for p in parts:
                s = p[1] if isinstance(p, tuple) else p
                for l in s.split("\n"):
                    body.append(l)
            if not body:
                lines.append(marker.rstrip())
                continue
            # Blank line between a paragraph part and following parts is avoided to keep list tight.
            for i, l in enumerate(body):
                if i == 0:
                    lines.append(marker + l)
                else:
                    lines.append((pad + l) if l.strip() else "")
        return "\n".join(lines)

    def table(self, n):
        rows = []
        for tr in [x for x in walk(n) if x.tag == "tr"]:
            cells = [x for x in tr.children if isinstance(x, Node) and x.tag in ("td", "th")]
            rows.append([clean(self.inline(c, True)).replace("|", "\\|") for c in cells])
        if not rows:
            return ""
        w = max(len(r) for r in rows)
        rows = [r + [""] * (w - len(r)) for r in rows]
        lines = ["| " + " | ".join(rows[0]) + " |", "|" + "---|" * w]
        lines += ["| " + " | ".join(r) + " |" for r in rows[1:]]
        return "\n".join(lines)


def wrap(c):
    """Wrap a single node so inline()/blocks() iterate it as a child."""
    w = Node("#w", [])
    w.children.append(c)
    return w


def load_mhtml(path):
    with open(path, "rb") as f:
        msg = email.message_from_binary_file(f, policy=policy.default)
    html, images = None, {}
    for part in msg.walk():
        ct = part.get_content_type()
        loc = part["Content-Location"]
        if ct == "text/html" and html is None:
            # The part declares no charset; the bytes are UTF-8 (get_content() would mangle them).
            raw = part.get_payload(decode=True)
            html = raw.decode(part.get_content_charset() or "utf-8", errors="strict")
        elif ct == "image/png" and loc and IMG_RE.search(str(loc)):
            images[str(loc)] = part.get_payload(decode=True)
    if html is None:
        sys.exit("no text/html part found")
    return html, images


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("mhtml")
    ap.add_argument("outdir")
    ap.add_argument("--grades", default="k,1,2", help="comma list of k,1,2,3,4,5 (default k,1,2)")
    a = ap.parse_args()
    want = set()
    for g in a.grades.split(","):
        g = g.strip().lower()
        want.add(0 if g == "k" else int(g))

    html, images = load_mhtml(a.mhtml)
    tree = Tree()
    tree.feed(html)
    tree.close()
    units = [n for n in walk(tree.root)
             if n.tag == "section" and "unit" in classes(n)
             and any(isinstance(c, Node) and c.tag == "h2" for c in n.children)]
    n_h2 = sum(1 for n in walk(tree.root) if n.tag == "h2")
    if len(units) != n_h2:
        sys.exit(f"warning: {len(units)} unit sections but {n_h2} <h2> headings")
    print(f"{len(units)} unit blocks, {len(images)} png parts")

    out = Path(a.outdir)
    problems = []
    totals = {}
    for i, sec in enumerate(units):
        g, u = i // 12, i % 12 + 1
        if g not in want:
            continue
        h2 = next(c for c in sec.children if isinstance(c, Node) and c.tag == "h2")
        title = clean(text_of(h2))
        m = re.match(r"Unit\s+(\d+)\s*:", title)
        if not m or int(m.group(1)) != u:
            problems.append(f"block {i}: heading {title!r} does not match unit {u}")
        da, du = sec.attrs.get("data-grade"), sec.attrs.get("data-unit")
        if da is not None and (int(da) != g or int(du) != u - 1):
            problems.append(f"block {i}: data-grade/unit {da}/{du} != position {g}/{u - 1}")
        imgs = [x for x in walk(sec) if x.tag == "img" and not hidden(x)]
        nums, urlmap = [], {}
        for im in imgs:
            src = im.attrs.get("src") or ""
            mm = IMG_RE.search(src)
            if not mm:
                problems.append(f"gr{g} u{u}: img with unrecognised src {src[:80]!r}")
                continue
            ig, iu, inum = map(int, mm.groups())
            if (ig, iu) != (g, u):
                problems.append(f"gr{g} u{u}: image url says gr{ig}/u{iu}: {src}")
            nums.append(inum)
        width = 3 if nums and max(nums) >= 100 else 2
        for im in imgs:
            src = im.attrs.get("src") or ""
            mm = IMG_RE.search(src)
            if mm:
                urlmap[src] = f"image{int(mm.group(3)):0{width}d}.png"

        gdir = out / f"grade-{GRADE_NAMES.get(g, g)}" / f"unit-{u:02d}"
        gdir.mkdir(parents=True, exist_ok=True)
        for old in gdir.glob("image*.png"):
            old.unlink()
        written = set()
        for src, name in urlmap.items():
            data = images.get(src)
            if data is None:
                problems.append(f"gr{g} u{u}: no png part for {src}")
                continue
            (gdir / name).write_bytes(data)
            written.add(name)
        # render everything in the section except its first <h2>
        body = Node("#body", [])
        body.children = [c for c in sec.children if c is not h2]
        r = Renderer(urlmap)
        blocks = r.blocks(body)
        header = (f"# {title}\n\n<!-- Grade {'K' if g == 0 else g}, Unit {u}. Extracted from the "
                  "saved teacher guide page by extract.py. Source text, unedited. -->")
        (gdir / "text.md").write_text(header + "\n\n" + "\n\n".join(blocks) + "\n", encoding="utf-8")
        t = totals.setdefault(g, [0, 0])
        t[0] += 1
        t[1] += len(written)
    for g, (nu, ni) in sorted(totals.items()):
        print(f"grade {GRADE_NAMES.get(g, g)}: {nu} units, {ni} images written")
    for p in problems:
        print("PROBLEM:", p)


if __name__ == "__main__":
    main()
