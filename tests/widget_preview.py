"""Xem trước widget iPhone (Scriptable) ở 3 cỡ: nhỏ 158×158, vừa 338×158, lớn 338×354.

Chạy:  python3 tests/widget_preview.py
Ảnh:   tests/out/widget.png  (bản dựng trên trình duyệt, chỉ gần giống iPhone thật)

Sửa dữ liệu mẫu ở LIVE / CFG bên dưới để thử: tâm trạng, nhắc ngày đặc biệt, tên dài, có/không ảnh nền...
"""
import base64
import json
from datetime import date, timedelta
from playwright.sync_api import sync_playwright
from common import ROOT, TESTS, OUT

core = (ROOT / "widget-core.js").read_text()
shim = (TESTS / "scriptable-shim.js").read_text()


def b64(p):
    return "data:image/png;base64," + base64.b64encode(p.read_bytes()).decode()


# Ảnh mà widget tải về: tên file → dữ liệu. Ảnh nền mẫu dùng tạm icon của app.
icons = ROOT / "icons"
IMAGES = {f.name: b64(f) for f in icons.glob("*.png")}
IMAGES["bg.jpg"] = b64(icons / "icon-512.png")
IMAGES.update({f.name: "data:image/jpeg;base64," + base64.b64encode(f.read_bytes()).decode() for f in (icons / "w").glob("*.jpg")})  # khung rắn/rồng từ video

soon = (date.today() + timedelta(days=2)).isoformat()
CFG = {  # giống CFG trong code widget Đại Ka dán vào Scriptable (dữ liệu mẫu)
    "url": "https://x.supabase.co", "key": "k", "code": "ABC123", "app": "https://a/yeu-oi/", "me": "p2",
    "fallback": {"bg": "c/bg.jpg", "start_date": "2024-02-14",
                 "p1": {"name": "Em Test", "gender": "nu"}, "p2": {"name": "Anh Test", "gender": "nam"}},
}
LIVE = {  # dữ liệu sống (RPC widget_info)
    "bg": "c/bg.jpg", "start_date": "2024-02-14",
    "special": [{"title": "Kỷ niệm chuyến đi đầu tiên", "date": soon, "yearly": True, "remind": 3}],
    "p1": {"name": "Em Test", "gender": "nu", "mood": "Muốn ôm"},
    "p2": {"name": "Anh Test", "gender": "nam"},
}

HTML = f"""<html><body style="margin:0;background:#e8d5c4;padding:20px;font-family:system-ui">
<script>{shim}
window.LIVE={json.dumps(LIVE)};const IM={json.dumps(IMAGES)};window.IMGMAP=u=>IM[u.split('?')[0].split('/').pop()]||'';
(async()=>{{for(const [fam,W,H] of [['small',158,158],['medium',338,158],['large',338,354]]){{
  window.config={{widgetFamily:fam}};const CFG={json.dumps(CFG)};
  const w=await (new Function('CFG','return (async()=>{{'+{json.dumps(core)}+'}})()'))(CFG);
  Object.assign(w.el.style,{{width:W+'px',height:H+'px',borderRadius:'22px',margin:'10px',overflow:'hidden',boxSizing:'border-box'}});
  document.body.appendChild(w.el)}}
  document.title='done'}})().catch(e=>document.title='ERR '+e);
</script></body></html>"""

if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    with sync_playwright() as p:
        pg = p.chromium.launch().new_page(viewport={"width": 400, "height": 800}, device_scale_factor=2)
        pg.set_content(HTML)
        pg.wait_for_function("document.title!=''", timeout=15000)
        title = pg.title()
        pg.screenshot(path=str(OUT / "widget.png"), full_page=True)
    print("PASS – ảnh: tests/out/widget.png" if title == "done" else "FAIL – " + title)
