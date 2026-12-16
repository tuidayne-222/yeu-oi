"""Phần dùng chung cho các script test của Yêu ơi.

- Chạy app từ thư mục repo bằng một web server nội bộ (localhost).
- Thay Supabase thật bằng tests/mock-supabase.js, nên không đụng dữ liệu thật.
- Nạp đúng font Baloo 2 và Be Vietnam Pro (từ npm @fontsource) để đo căn chỉnh chính xác.
  Thiếu font thì vẫn chạy, nhưng số đo vị trí chữ sẽ lệch so với điện thoại.
"""
import base64
import functools
import http.server
import subprocess
import threading
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]   # thư mục repo yeu-oi
TESTS = ROOT / "tests"
OUT = TESTS / "out"                          # ảnh chụp, đã .gitignore
CACHE = TESTS / ".cache"                     # font, model..., đã .gitignore
SAMPLE = Path(__file__).parent / "sample.jpg"
MOCK = TESTS / "mock-supabase.js"
FONTS_CSS = CACHE / "fonts.css"

FONT_SETS = (("Baloo 2", "baloo-2", (600, 700, 800)),
             ("Be Vietnam Pro", "be-vietnam-pro", (400, 500, 600)))
VI_RANGE = ("U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,"
            "U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB")


def build_fonts():
    """Tạo tests/.cache/fonts.css (font nhúng base64). Trả về đường dẫn, hoặc None nếu không tải được."""
    if FONTS_CSS.exists():
        return FONTS_CSS
    CACHE.mkdir(parents=True, exist_ok=True)
    nm = CACHE / "node_modules" / "@fontsource"
    if not (nm / "baloo-2").exists():
        try:
            subprocess.run(["npm", "i", "--silent", "--prefix", str(CACHE),
                            "@fontsource/baloo-2", "@fontsource/be-vietnam-pro"],
                           check=True, capture_output=True, timeout=180)
        except Exception as e:  # không có mạng / npm
            print("⚠️  Không tải được font (", str(e)[:80], ") – chạy bằng font thay thế.")
            return None
    css = []
    for fam, pkg, weights in FONT_SETS:
        for w in weights:
            for sub in ("latin", "vietnamese"):
                f = nm / pkg / "files" / f"{pkg}-{sub}-{w}-normal.woff2"
                data = base64.b64encode(f.read_bytes()).decode()
                rng = f"unicode-range:{VI_RANGE};" if sub == "vietnamese" else ""
                css.append(f"@font-face{{font-family:'{fam}';font-weight:{w};font-style:normal;"
                           f"font-display:block;src:url(data:font/woff2;base64,{data}) format('woff2');{rng}}}")
    FONTS_CSS.write_text("\n".join(css))
    return FONTS_CSS


class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


def serve(directory=ROOT, port=0):
    """Mở web server cho `directory`. Trả về (server, base_url). Nhớ server.shutdown() khi xong."""
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(_Quiet, directory=str(directory)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f"http://127.0.0.1:{srv.server_address[1]}/"


def new_page(browser, width=390, height=844, scale=2):
    """Trang mới đã gắn Supabase giả + font thật. pg.errors chứa lỗi JS của trang."""
    pg = browser.new_page(viewport={"width": width, "height": height}, device_scale_factor=scale)
    pg.errors = []
    pg.on("pageerror", lambda e: pg.errors.append(str(e)))
    pg.route("**/vendor/supabase.js", lambda r: r.fulfill(path=str(MOCK), content_type="text/javascript"))
    pg.route("**/config.js", lambda r: r.fulfill(
        body="window.YEU_CONFIG={url:'https://x.supabase.co',anonKey:'k'.repeat(40)}", content_type="text/javascript"))
    fonts = build_fonts()
    if fonts:
        pg.route("**/fonts.googleapis.com/**", lambda r: r.fulfill(path=str(fonts), content_type="text/css"))
    else:
        pg.route("**/fonts.googleapis.com/**", lambda r: r.abort())
    pg.route("**/fonts.gstatic.com/**", lambda r: r.abort())
    pg.route("https://x.supabase.co/**", lambda r: r.abort())
    # ảnh trong Storage giả: trả một ảnh mẫu (không phải ảnh thật của ai)
    pg.route("https://x.supabase.co/storage/**", lambda r: r.fulfill(path=str(SAMPLE), content_type="image/jpeg"))
    return pg


def open_app(pg, base, page="dem-ngay"):
    """Mở app ở trang `page` (dem-ngay, ky-niem, loi-nhan, vong-quay, ca-nhan), đóng popup lời nhắn nếu có."""
    pg.goto(base + ("#" + page if page else ""))
    pg.wait_for_timeout(1500)
    pg.evaluate("document.fonts.ready")
    if pg.locator("#popX").is_visible():
        pg.evaluate("document.getElementById('popX').click()")  # popup có thể đang trượt vào, bấm bằng JS cho chắc
        pg.wait_for_timeout(300)
    pg.add_style_tag(content=".big>svg{animation:none!important}")  # tắt tim đập để chụp ổn định
    pg.wait_for_timeout(200)
