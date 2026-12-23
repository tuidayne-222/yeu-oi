"""Sudoku: chơi hết đề thật (seed 1861756045), mạng treo lúc nộp rồi Nộp lại, và mở lại bảng đã điền đủ. Chạy: python3 tests/sudoku_test.py"""
import sys; sys.path.insert(0, __import__('os').path.dirname(__file__))
from playwright.sync_api import sync_playwright
from common import OUT, serve, new_page, open_app, MOCK
mock = MOCK.read_text(encoding='utf-8').replace("state: { seed: 12345, r: { p2: { t: 95400, at: NOW - 40 * MIN } } }", "state: { seed: 1861756045, r: {} }")
SOLVE = """() => { const cells=[...document.querySelectorAll('#gSudo button')].map(b=>+b.textContent||0);
  const peers=i=>{const r=Math.floor(i/6),c=i%6,br=r-r%2,bc=c-c%3,o=new Set();for(let k=0;k<6;k++){o.add(r*6+k);o.add(k*6+c);}for(let a=0;a<2;a++)for(let b=0;b<3;b++)o.add((br+a)*6+bc+b);o.delete(i);return[...o];};
  const v=cells.slice(); const one=i=>{ if(i===36) return true; if(v[i]) return one(i+1); for(let d=1;d<=6;d++){ if(peers(i).every(p=>v[p]!==d)){ v[i]=d; if(one(i+1)) return true; v[i]=0; } } return false; }; one(0); return {cells, v}; }"""
ST = """() => ({board: !!document.getElementById('gSudo'), sub: document.getElementById('gSubmit')?.textContent || '', st: document.querySelector('.gst')?.textContent, r: null})"""
def fill(pg, s, upto=None):
    empty = [i for i, x in enumerate(s['cells']) if not x]
    for i in empty[:upto]:
        pg.click(f'[data-sudo="{i}"]'); pg.click(f'[data-pad="{s["v"][i]}"]')
def start(b):
    pg = new_page(b, width=390)
    pg.route("**/vendor/supabase.js", lambda r: r.fulfill(body=mock, content_type="text/javascript"))
    open_app(pg, base, "cung-nhau"); pg.evaluate("location.hash = '#game:g3'"); pg.wait_for_timeout(600)
    return pg
srv, base = serve()
with sync_playwright() as p:
    b = p.chromium.launch()
    # 1) bình thường
    pg = start(b); pg.click('[data-start]'); pg.wait_for_timeout(300); s = pg.evaluate(SOLVE); fill(pg, s); pg.wait_for_timeout(1200)
    print("1 bình thường:", pg.evaluate(ST), pg.errors)
    # 2) mạng treo khi nộp → hết hạn chờ → báo lỗi + nút Nộp lại → mạng ổn → nộp lại được
    pg = start(b); pg.click('[data-start]'); pg.wait_for_timeout(300); s = pg.evaluate(SOLVE)
    pg.evaluate("""() => { const sb = YO.sb; sb._rpc = sb.rpc.bind(sb); sb.rpc = (n, a) => n === 'game_mine' && window.HANG ? new Promise(() => {}) : sb._rpc(n, a); window.HANG = true; }""")
    fill(pg, s); pg.wait_for_timeout(500); print("2a đang nộp:", pg.evaluate(ST))
    pg.wait_for_timeout(15500); print("2b hết hạn chờ:", pg.evaluate(ST), "| có nút Nộp lại:", bool(pg.query_selector('[data-resend]')))
    pg.evaluate("window.HANG = false"); pg.click('[data-resend]'); pg.wait_for_timeout(1500); print("2c nộp lại:", pg.evaluate(ST), pg.errors)
    # 3) bảng đã điền đủ lưu trên máy (giống điện thoại của Đại Ka) → Chơi tiếp → tự nộp
    pg = start(b); pg.click('[data-start]'); pg.wait_for_timeout(300); s = pg.evaluate(SOLVE)
    pg.evaluate("""(v) => { localStorage.setItem('yeu-oi-race-g3', JSON.stringify({ w0: Date.now() - 300000, pen: 0, val: v })); }""", s['v'])
    pg.evaluate("location.hash = '#cung-nhau'"); pg.wait_for_timeout(500); pg.evaluate("location.hash = '#game:g3'"); pg.wait_for_timeout(600)
    print("3a nút:", pg.evaluate("document.querySelector('[data-start]')?.textContent"))
    pg.click('[data-start]'); pg.wait_for_timeout(1500); print("3b sau Chơi tiếp:", pg.evaluate(ST), pg.errors)
srv.shutdown()
