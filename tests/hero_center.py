"""Đo vị trí cụm chữ "<số> ngày yêu" trong trái tim ở khu đếm ngày.

Chạy:  python3 tests/hero_center.py            (đo CSS hiện tại)
       python3 tests/hero_center.py ".big div{margin-top:3%!important}"   (thử CSS khác trước khi sửa)

Tỉ lệ = (tâm cụm chữ − đỉnh tim) / chiều cao tim.
0.50 là chính giữa. Bản đã chốt ngày 07/12/2026: ~0.49 (giống trái tim trên widget).
PASS khi tỉ lệ nằm trong 0.44–0.54 ở cả 3 cỡ màn hình.
Cần font Baloo 2 thật (common.build_fonts) thì số đo mới giống trên điện thoại.
"""
import sys
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
from common import OUT, serve, new_page, open_app

LO, HI = 0.44, 0.54


def measure(png):
    a = np.asarray(Image.open(png).convert("RGB")).astype(int)
    white = a.min(axis=2) > 235                      # trái tim màu trắng
    ys = np.where(white.any(axis=1))[0]
    top, bot = ys.min(), ys.max()
    text_rows = []
    for y in range(top, bot):
        wx = np.where(white[y])[0]
        if len(wx) < 4:
            continue
        seg = a[y, wx.min() + 3: wx.max() - 3]
        if (seg[:, 1] < 115).any():                  # chữ màu hồng đậm (kênh G thấp)
            text_rows.append(y)
    t0, t1 = min(text_rows), max(text_rows)
    return ((t0 + t1) / 2 - top) / (bot - top)


def main():
    extra = sys.argv[1] if len(sys.argv) > 1 else ""
    OUT.mkdir(exist_ok=True)
    srv, base = serve()
    ok = True
    try:
        with sync_playwright() as p:
            b = p.chromium.launch()
            for w in (375, 390, 430):
                pg = new_page(b, width=w)
                open_app(pg, base)
                pg.add_style_tag(content=".big{background:#e07a8b!important}#bgReset,#bgLbl{display:none!important}" + extra)
                pg.wait_for_timeout(200)
                png = OUT / f"heart-{w}.png"
                pg.locator(".big").screenshot(path=str(png))
                r = measure(png)
                good = LO <= r <= HI
                ok &= good
                print(f"{w}px: tỉ lệ {r:.3f}  {'PASS' if good else 'FAIL'}  (ảnh: tests/out/{png.name})")
                pg.close()
    finally:
        srv.shutdown()
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
