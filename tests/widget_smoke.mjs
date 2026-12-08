// Kiểm tra logic widget (loader + core) bằng Node, không cần trình duyệt.
// Chạy:  node tests/widget_smoke.mjs
// Loader được ghép CFG giống code Đại Ka dán vào Scriptable, rồi chạy ở 3 cỡ.
// In ra các chữ widget vẽ, ảnh nó tải, và PASS/FAIL cho từng cỡ.
import fs from 'fs';
const root = new URL('..', import.meta.url).pathname;
const loaderT = fs.readFileSync(root + 'widget-loader.js', 'utf8');
const core = fs.readFileSync(root + 'widget-core.js', 'utf8');

const soon = new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10);
const cfg = { me: 'p1', url: 'https://x.supabase.co', key: 'k', code: 'ABC123', app: 'https://a/yeu-oi/', link: 'tok123abc',
  fallback: { start_date: '2024-02-14', bg: 'c/bg.jpg', p1: { name: 'Em Test', gender: 'nu', avatar: 'c/a.jpg' }, p2: { name: 'Anh Test', gender: 'nam' } } };
const live = { bg: null, start_date: '2024-02-14',
  special: [{ title: 'Sinh nhật mẹ', date: soon, yearly: true, remind: 3 }],
  p1: { name: 'Em Test', gender: 'nu', mood: '🥰 Đang yêu' }, p2: { name: 'Anh Test', gender: 'nam' } };
const src = loaderT.replace('__CFG__', JSON.stringify(cfg, null, 2));

const log = [];
const any = new Proxy(function () {}, { get: (t, k) => k === 'then' ? undefined : any, apply: () => any, construct: () => any, set: () => true });
class Stack { addStack() { return new Stack() } addText(t) { log.push(t); return any } addImage() { return any } addSpacer() {} centerAlignContent() {} layoutVertically() {} setPadding() {} }
Object.assign(globalThis, {
  ListWidget: class extends Stack {}, Color: class {}, Size: class {}, Rect: class {}, Point: class {},
  Path: class { move() {} addLine() {} addCurve() {} closeSubpath() {} },
  DrawContext: class { setFillColor() {} fillRect() {} fillEllipse() {} drawImageInRect() {} addPath() {} fillPath() {} strokePath() {} setStrokeColor() {} setLineWidth() {} setTextAlignedCenter() {} setFont() {} setTextColor() {} drawTextInRect(t) { log.push('[vẽ] ' + t) } getImage() { return {} } },
  Font: any, SFSymbol: { named: () => ({ image: {} }) },
  FileManager: { local: () => ({ joinPath: (a, b) => a + b, documentsDirectory: () => '/d/', fileExists: () => false, writeString() {}, readString() {}, writeImage() {}, readImage() {} }) },
  Request: class {
    constructor(u) { this.u = u }
    async loadString() { log.push('[tải] ' + this.u.split('?')[0]); return core }
    async loadJSON() { return live }
    async loadImage() { log.push('[ảnh] ' + this.u.split('/').pop()); return { size: { width: 1000, height: 800 } } }
  }
});

let fails = 0;
for (const fam of ['small', 'medium', 'large']) {
  log.length = 0; let set = null;
  globalThis.config = { widgetFamily: fam, runsInWidget: true };
  globalThis.Script = { setWidget(w) { set = w }, complete() {} };
  let err = null;
  try { await (new Function('return (async()=>{' + src + '})()'))(); } catch (e) { err = e; }
  const ok = !err && !!set && log.some(l => l.includes('widget-core.js'));
  if (!ok) fails++;
  console.log(`${fam.padEnd(6)} ${ok ? 'PASS' : 'FAIL'} ${err ? '– ' + err.message : ''}\n   ${log.join(' · ')}`);
}
process.exit(fails ? 1 : 0);
