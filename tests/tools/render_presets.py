"""Xuất các avatar vẽ bằng SVG trong index.html (<symbol id="capy">…) ra PNG cho widget.

Widget Scriptable không đọc được SVG nên cần icons/<tên>.png (360×330, nền trong suốt).
Chạy sau khi sửa hình SVG:  python3 tests/tools/render_presets.py capy cat bunny bear dog chick
Không truyền tên thì xuất tất cả các symbol avatar còn là SVG.
(Rồng và rắn là ảnh PNG có sẵn, không xuất bằng script này.)
"""
import re
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
html = (ROOT / "index.html").read_text()
sprite = re.search(r'<svg width="0" height="0"[^>]*>.*?</svg>', html, re.S).group(0)
names = sys.argv[1:] or ["capy", "cat", "bunny", "bear", "dog", "chick"]

with sync_playwright() as p:
    pg = p.chromium.launch().new_page(viewport={"width": 360, "height": 330})
    for n in names:
        if f'<symbol id="{n}"' not in sprite:
            print("Bỏ qua (không có symbol):", n)
            continue
        pg.set_content(f'<html><body style="margin:0;background:transparent">{sprite}'
                       f'<svg viewBox="0 0 120 110" width="360" height="330"><use href="#{n}"/></svg></body></html>')
        pg.screenshot(path=str(ROOT / "icons" / f"{n}.png"), omit_background=True)
        print("Đã xuất icons/%s.png" % n)
