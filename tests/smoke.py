"""Test nhanh toàn app với Supabase giả.

Chạy:  python3 tests/smoke.py
Kết quả: bảng PASS/FAIL + ảnh chụp từng trang trong tests/out/ (xem bằng mắt sau khi chạy).

Kiểm tra ở 3 cỡ iPhone (375, 390, 430):
- Trang không có lỗi JS.
- Không có ảnh hỏng (ảnh trong repo không tải được).
- Không bị tràn ngang (cuộn ngang được là lỗi bố cục).
- Rồng/rắn trong ô tâm trạng và lời nhắn là bản tách nền (icons/*-cut.png).
"""
import sys
from playwright.sync_api import sync_playwright
from common import OUT, serve, new_page, open_app

PAGES = ["dem-ngay", "khoanh-khac", "nho-mua", "muon-lam", "cung-nhau", "game:g1", "game:g2", "game:g3", "game:g4", "game:g5", "tu-do", "ky-niem", "loi-nhan", "vong-quay", "ca-nhan"]
WIDTHS = [375, 390, 430]

BROKEN_JS = """() => [...document.images]
  .filter(i => i.src.startsWith(location.origin) && i.complete && i.naturalWidth === 0 && i.offsetParent)
  .map(i => i.getAttribute('src'))"""
OVERFLOW_JS = "() => document.scrollingElement.scrollWidth - innerWidth"


def main():
    OUT.mkdir(exist_ok=True)
    srv, base = serve()
    rows, fails = [], 0
    try:
        with sync_playwright() as p:
            b = p.chromium.launch()
            for w in WIDTHS:
                pg = new_page(b, width=w)
                for page in PAGES:
                    open_app(pg, base, page)
                    shot = OUT / f"{page.replace(':', '-')}-{w}.png"
                    pg.screenshot(path=str(shot), full_page=True)
                    broken = pg.evaluate(BROKEN_JS)
                    over = pg.evaluate(OVERFLOW_JS)
                    probs = []
                    if pg.errors: probs.append("lỗi JS: " + "; ".join(pg.errors[:2]))
                    if broken: probs.append("ảnh hỏng: " + ", ".join(broken))
                    if over > 1: probs.append(f"tràn ngang {over}px")
                    if page == "dem-ngay":
                        srcs = pg.eval_on_selector_all(".mbox>img", "e=>e.map(x=>x.getAttribute('src'))")
                        if srcs and not all(s.endswith("-cut.png") for s in srcs):
                            probs.append("ô tâm trạng không dùng hình tách nền: " + ", ".join(srcs))
                    pg.errors.clear()
                    fails += bool(probs)
                    rows.append((w, page, "FAIL" if probs else "PASS", " | ".join(probs) or "-", shot.name))
                pg.close()
    finally:
        srv.shutdown()
    print(f"{'Cỡ':>4}  {'Trang':<12} {'KQ':<5} Ghi chú  →  ảnh")
    for w, page, kq, note, shot in rows:
        print(f"{w:>4}  {page:<12} {kq:<5} {note}  →  tests/out/{shot}")
    print(f"\nTổng: {len(rows) - fails} PASS, {fails} FAIL")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
