"""Test service worker: cập nhật Yêu ơi KHÔNG được xoá bộ nhớ offline của app khác cùng tên miền.

Bối cảnh: mọi app của Đại Ka nằm chung tuidayne-222.github.io nên dùng chung kho cache.
Bug cũ (đã sửa): cập nhật app này xoá luôn cache của app kia.

Chạy:  python3 tests/sw_isolation.py
Cách làm:
1. Dựng một "tên miền" localhost tạm có 2 app: bản sao yeu-oi và một app khác giả lập (other-app).
2. Cài cả 2 (service worker + cache).
3. Tăng phiên bản cache của Yêu ơi (giống lúc push bản mới) rồi mở lại Yêu ơi.
4. Kiểm tra: cache của other-app còn nguyên, cache cũ của Yêu ơi đã bị thay, cả 2 app vẫn mở được khi mất mạng.
"""
import re
import shutil
import sys
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
from common import ROOT, MOCK, serve

OTHER_INDEX = """<!doctype html><title>Other app</title><h1>Other app</h1>
<script>navigator.serviceWorker.register('sw.js')</script>"""
OTHER_SW = """const CACHE='other-app-v1', MEDIA='other-app-media';
self.addEventListener('install',e=>{e.waitUntil(Promise.all([caches.open(CACHE).then(c=>c.addAll(['./'])),caches.open(MEDIA)]));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>e.respondWith(fetch(e.request).catch(()=>caches.match(e.request,{ignoreSearch:true}))));"""


def bump(sw: Path):
    s = sw.read_text()
    m = re.search(r"'yeu-oi-v(\d+)'", s)
    new = f"'yeu-oi-v{int(m.group(1)) + 1}'"
    sw.write_text(s.replace(m.group(0), new, 1))
    return m.group(0).strip("'"), new.strip("'")


def main():
    tmp = Path(tempfile.mkdtemp(prefix="sw-origin-"))
    app = tmp / "yeu-oi"
    shutil.copytree(ROOT, app, ignore=shutil.ignore_patterns(".git", "tests"))
    # Cho phép đăng ký service worker trên http://localhost và thay Supabase bằng bản giả.
    js = app / "app.js"
    js.write_text(js.read_text().replace("location.protocol === 'https:'", "true"))
    shutil.copy(MOCK, app / "vendor" / "supabase.js")
    (app / "config.js").write_text("window.YEU_CONFIG={url:'https://x.supabase.co',anonKey:'k'.repeat(40)};")
    other = tmp / "other-app"
    other.mkdir()
    (other / "index.html").write_text(OTHER_INDEX)
    (other / "sw.js").write_text(OTHER_SW)

    srv, base = serve(tmp)
    ok = True
    try:
        with sync_playwright() as p:
            b = p.chromium.launch()
            ctx = b.new_context()
            pg = ctx.new_page()
            pg.set_default_timeout(10000)
            pg.route("**/fonts.*/**", lambda r: r.abort())
            pg.route("https://x.supabase.co/**", lambda r: r.abort())
            keys = lambda: sorted(pg.evaluate("caches.keys()"))
            for name in ("other-app", "yeu-oi"):
                pg.goto(base + name + "/")
                pg.evaluate("Promise.race([navigator.serviceWorker.ready, new Promise(r=>setTimeout(r,5000))])")
                pg.wait_for_timeout(1500)
            before = keys()
            print("1. Cài cả 2 app         :", before)
            old, new = bump(app / "sw.js")
            pg.goto(base + "yeu-oi/")
            pg.wait_for_timeout(800)
            try:
                pg.evaluate("navigator.serviceWorker.getRegistration().then(r=>r && r.update())")
            except Exception:
                pass  # app tự tải lại khi có bản mới (controllerchange) – đúng thiết kế
            pg.wait_for_timeout(3500)
            after = keys()
            print(f"2. Cập nhật Yêu ơi {old} → {new}:", after)
            checks = [
                ("Cache của other-app còn nguyên", all(k in after for k in before if k.startswith("other-app-"))),
                ("Yêu ơi đã dùng cache mới", new in after),
                ("Cache cũ của Yêu ơi đã xoá", old not in after),
                ("Cache ảnh yeu-oi-media vẫn giữ", "yeu-oi-media" not in before or "yeu-oi-media" in after),
            ]
            ctx.set_offline(True)
            for name in ("other-app", "yeu-oi"):
                try:
                    pg.goto(base + name + "/")
                    pg.wait_for_timeout(800)
                    checks.append((f"Mất mạng vẫn mở {name}", bool(pg.title())))
                except Exception as e:
                    checks.append((f"Mất mạng vẫn mở {name} ({str(e)[:40]})", False))
            print()
            for label, good in checks:
                ok &= good
                print(("PASS  " if good else "FAIL  ") + label)
    finally:
        srv.shutdown()
        shutil.rmtree(tmp, ignore_errors=True)
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
