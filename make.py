#!/usr/bin/env python3
"""tana の出力から、拡張機能が使うデータを extension/ に作る。

python3 make.py <tana の core フォルダ> <作業フォルダ> [<でんしとじょとしょの index.html>]
最後を付けると、そのページに並んでいる本だけでボタンを出す。
"""

import json
import re
import shutil
import sys
from pathlib import Path

OUT = Path(__file__).resolve().parent / "extension"


def isbn13(isbn):
    if len(isbn) != 10:
        return isbn
    body = "978" + isbn[:9]
    return body + str(-sum(int(c) * (3 if i % 2 else 1) for i, c in enumerate(body)) % 10)


def index(cells, books, calls, only=None):
    """books: NCID → [連, その連の何冊目か]、isbns: ISBN → NCID。"""
    places, counts = {}, {}
    for cell in cells:  # 連ごとの SVG は、この順に本を描いている（tana/view.py）
        key = f"{cell['face']}-{cell['section']}"
        for box in cell["books"]:
            n = counts.get(key, 0)
            counts[key] = n + 1
            if only is None or box["id"] in only:
                places.setdefault(box["id"], [key, n])  # 複数冊あれば最初の1冊
    isbns = {}
    for ident, numbers in [(b["id"], b.get("isbns", [])) for b in books] + [
        (c["id"], [c["isbn"]]) for c in calls if c.get("isbn")
    ]:
        if ident in places:
            for number in numbers:
                isbns.setdefault(isbn13(number), ident)
    return {"books": places, "isbns": isbns}


def main(core, work, page=None):
    def lines(name):
        return [json.loads(x) for x in (work / name).read_text().split("\n") if x]

    only = page and set(re.findall(r'"([AB][A-Z]\d{7}[\dX])"', page.read_text()))
    cells = json.loads((work / "fit.json").read_text())
    data = index(cells, lines("books.jsonl"), lines("callnos.jsonl"), only)
    view = OUT / "view"
    if view.exists():
        shutil.rmtree(view)
    shutil.copytree(work / "view", view)
    shutil.copy(core / "sdk/shelf.js", OUT)
    (OUT / "books.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
    print(f"本 {len(data['books'])}冊、ISBN {len(data['isbns'])}件")


if __name__ == "__main__":
    main(*map(Path, sys.argv[1:]))
