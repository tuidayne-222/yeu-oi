// Yêu ơi – widget đếm ngày yêu cho iPhone (chạy bằng app Scriptable)
// Cách dùng: Scriptable → + → dán toàn bộ code này → đặt tên "Yêu ơi" → thêm widget Scriptable ra màn hình → chọn script "Yêu ơi".
const SB_URL = "__URL__";
const SB_KEY = "__KEY__";
const CODE = "__CODE__";
const APP_URL = "__APP__";
const FALLBACK = __FALLBACK__;

const PINK = ["#faeaea", "#f8d9d9", "#f5c5c5"];
const DEEP = new Color("#c95468"), INK = new Color("#5a2e38"), SOFT = new Color("#9a6b74");
const fm = FileManager.local();
const cachePath = fm.joinPath(fm.documentsDirectory(), "yeuoi-" + CODE + ".json");

async function load() {
  try {
    const r = new Request(SB_URL + "/rest/v1/rpc/widget_info");
    r.method = "POST"; r.timeoutInterval = 10;
    r.headers = { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY, "Content-Type": "application/json" };
    r.body = JSON.stringify({ p_code: CODE });
    const d = await r.loadJSON();
    if (d && d.start_date) { fm.writeString(cachePath, JSON.stringify(d)); return d; }
  } catch (e) {}
  if (fm.fileExists(cachePath)) { try { return JSON.parse(fm.readString(cachePath)); } catch (e) {} }
  return FALLBACK;
}
const pad = n => String(n).padStart(2, "0");
const parse = s => { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, m - 1, d); };
function today() { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); }
function nextMilestone(start, days) {
  const list = [];
  [100,200,300,500,700,1000,1500,2000,3000,5000,10000].forEach(n => { if (n > days) list.push({ left: n - days, label: n + " ngày" }); });
  const t = today(); let x = new Date(t.getFullYear(), start.getMonth(), start.getDate()); if (x <= t) x = new Date(t.getFullYear() + 1, start.getMonth(), start.getDate());
  const yrs = x.getFullYear() - start.getFullYear(); if (yrs > 0) list.push({ left: Math.round((x - t) / 864e5), label: yrs + " năm" });
  list.sort((a, b) => a.left - b.left); return list[0];
}
function txt(stack, s, size, color, weight) {
  const t = stack.addText(s); t.font = weight === "bold" ? Font.boldRoundedSystemFont(size) : Font.mediumRoundedSystemFont(size);
  t.textColor = color; t.lineLimit = 1; t.minimumScaleFactor = 0.6; return t;
}
function heart(stack, size, color) { const i = stack.addImage(SFSymbol.named("heart.fill").image); i.imageSize = new Size(size, size); i.tintColor = color; return i; }

const d = await load();
const fam = config.widgetFamily || "medium";
const w = new ListWidget();
const g = new LinearGradient(); g.colors = PINK.map(c => new Color(c)); g.locations = [0, 0.5, 1]; w.backgroundGradient = g;
w.url = APP_URL; w.setPadding(12, 14, 12, 14);
const tm = today(); tm.setDate(tm.getDate() + 1); w.refreshAfterDate = new Date(Math.min(tm.getTime(), Date.now() + 30 * 60 * 1000));

if (!d || !d.start_date) {
  txt(w, "Yêu ơi", 16, DEEP, "bold"); w.addSpacer(4); txt(w, "Mở app để đặt ngày bắt đầu yêu", 12, INK);
} else {
  const start = parse(d.start_date), days = Math.max(0, Math.round((today() - start) / 864e5));
  const n1 = (d.p1 && d.p1.name) || "Anh", n2 = (d.p2 && d.p2.name) || "Em";
  const head = w.addStack(); head.centerAlignContent(); heart(head, 12, DEEP); head.addSpacer(4); txt(head, "Yêu ơi", 12, DEEP, "bold");
  w.addSpacer();
  if (fam === "small") {
    const big = txt(w, days.toLocaleString("vi-VN"), days > 9999 ? 34 : 40, DEEP, "bold"); big.centerAlignText();
    const l = txt(w, "ngày yêu", 13, SOFT); l.centerAlignText();
    w.addSpacer();
    const nm = txt(w, n1 + " ♥ " + n2, 12, INK, "bold"); nm.centerAlignText();
  } else {
    const row = w.addStack(); row.centerAlignContent();
    const left = row.addStack(); left.layoutVertically();
    txt(left, days.toLocaleString("vi-VN"), 44, DEEP, "bold"); txt(left, "ngày yêu nhau", 13, SOFT);
    row.addSpacer();
    const right = row.addStack(); right.layoutVertically();
    const p = (name, mood) => { const s = right.addStack(); s.layoutVertically(); txt(s, name, 13, INK, "bold"); txt(s, mood || "—", 12, SOFT); };
    p(n1, d.p1 && d.p1.mood); right.addSpacer(6); p(n2, d.p2 && d.p2.mood);
    w.addSpacer();
    const m = nextMilestone(start, days);
    const foot = w.addStack(); foot.centerAlignContent();
    txt(foot, "Từ " + pad(start.getDate()) + "/" + pad(start.getMonth() + 1) + "/" + start.getFullYear(), 11, SOFT);
    foot.addSpacer();
    if (m) txt(foot, "Còn " + m.left + " ngày đến " + m.label, 11, DEEP, "bold");
  }
}
if (config.runsInWidget) Script.setWidget(w); else await w.presentMedium();
Script.complete();
