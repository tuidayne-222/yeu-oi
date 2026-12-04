// Yêu ơi – widget đếm ngày yêu cho iPhone (chạy bằng app Scriptable)
// Cách dùng: Scriptable → + → dán toàn bộ code này → đặt tên "Yêu ơi" → thêm widget Scriptable ra màn hình → chọn script "Yêu ơi".
// Hỗ trợ 3 cỡ: nhỏ, vừa, lớn. Ảnh nền, ảnh đại diện, tên, tâm trạng lấy trực tiếp từ app Yêu ơi.
const SB_URL = "__URL__";
const SB_KEY = "__KEY__";
const CODE = "__CODE__";
const APP_URL = "__APP__";
const FALLBACK = __FALLBACK__;

const DEEP = new Color("#c95468"), INK = new Color("#5a2e38"), SOFT = new Color("#9a6b74");
const WHITE = new Color("#ffffff"), CHIP = new Color("#ffffff", 0.86), PET_BG = new Color("#f9e1e1");
const fm = FileManager.local();
const dir = fm.documentsDirectory();
const cachePath = fm.joinPath(dir, "yeuoi-" + CODE + ".json");

/* ---------- dữ liệu ---------- */
async function loadData() {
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
async function loadImg(url) {
  if (!url) return null;
  const p = fm.joinPath(dir, "yeuoi-img-" + url.replace(/[^A-Za-z0-9]/g, "").slice(-60));
  if (fm.fileExists(p)) { try { return fm.readImage(p); } catch (e) {} }
  try { const r = new Request(url); r.timeoutInterval = 12; const i = await r.loadImage(); fm.writeImage(p, i); return i; } catch (e) { return null; }
}
const photoUrl = path => path && /^[0-9a-f-]{36}\/[A-Za-z0-9_.-]+$/.test(path) ? SB_URL + "/storage/v1/object/public/photos/" + path : null;
const petUrl = g => APP_URL + "icons/" + (g === "nu" ? "cat" : "capy") + ".png";

/* ---------- ngày ---------- */
const pad = n => String(n).padStart(2, "0");
const parse = s => { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, m - 1, d); };
const today = () => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); };
function ymd(start) {
  const now = today(); let y = now.getFullYear() - start.getFullYear(), mo = now.getMonth() - start.getMonth(), d = now.getDate() - start.getDate();
  if (d < 0) { mo--; d += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); }
  if (mo < 0) { y--; mo += 12; }
  return now < start ? [0, 0, 0] : [y, mo, d];
}
function nextMilestone(start, days) {
  const list = [];
  [100,200,300,500,700,1000,1500,2000,3000,5000,10000].forEach(n => { if (n > days) list.push({ left: n - days, label: n + " ngày" }); });
  const t = today(); let x = new Date(t.getFullYear(), start.getMonth(), start.getDate()); if (x <= t) x = new Date(t.getFullYear() + 1, start.getMonth(), start.getDate());
  const yrs = x.getFullYear() - start.getFullYear(); if (yrs > 0) list.push({ left: Math.round((x - t) / 864e5), label: yrs + " năm yêu" });
  list.sort((a, b) => a.left - b.left); return list[0];
}

/* ---------- vẽ ---------- */
function background(photo, w, h) {
  const c = new DrawContext(); c.size = new Size(w, h); c.opaque = true; c.respectScreenScale = true;
  c.setFillColor(new Color("#f8d9d9")); c.fillRect(new Rect(0, 0, w, h));
  if (photo) {
    const s = photo.size, k = Math.max(w / s.width, h / s.height), dw = s.width * k, dh = s.height * k;
    c.drawImageInRect(photo, new Rect((w - dw) / 2, (h - dh) / 2, dw, dh));
    c.setFillColor(new Color("#faeaea", 0.38)); c.fillRect(new Rect(0, 0, w, h));
  } else {
    c.setFillColor(new Color("#f5c5c5")); c.fillEllipse(new Rect(w * 0.55, -h * 0.3, w * 0.7, w * 0.7));
    c.setFillColor(new Color("#faeaea")); c.fillEllipse(new Rect(-w * 0.2, h * 0.55, w * 0.6, w * 0.6));
  }
  // vài trái tim nhỏ bay lơ lửng
  [[0.08, 0.82, 10], [0.9, 0.18, 12], [0.78, 0.86, 9], [0.22, 0.12, 8], [0.62, 0.7, 7]].forEach(([x, y, s], i) => {
    heartPath(c, w * x, h * y, s, i % 2 ? new Color("#ffffff", 0.85) : new Color("#e07a8b", 0.7));
  });
  return c.getImage();
}
function heartPath(c, x, y, size, color) {
  const k = size / 24, P = (a, b) => new Point(x + a * k, y + b * k);
  const p = new Path();
  p.move(P(12, 21));
  p.addCurve(P(2.4, 11.8), P(12, 21), P(4.5, 16.4));
  p.addCurve(P(6.7, 4.5), P(0.9, 8.4), P(3, 4.5));
  p.addCurve(P(12, 7.5), P(8.8, 4.5), P(10.3, 5.6));
  p.addCurve(P(17.3, 4.5), P(13.7, 5.6), P(15.2, 4.5));
  p.addCurve(P(21.6, 11.8), P(21, 4.5), P(23.1, 8.4));
  p.addCurve(P(12, 21), P(19.5, 16.4), P(12, 21));
  p.closeSubpath();
  c.addPath(p); c.setFillColor(color); c.fillPath();
}
function heartBadge(days, size, label) {
  const c = new DrawContext(); c.size = new Size(size, size); c.opaque = false; c.respectScreenScale = true;
  heartPath(c, size * 0.04, size * 0.07, size * 0.98, new Color("#c95468", 0.18)); // bóng mờ
  heartPath(c, 0, 0, size, WHITE);
  const txt = days.toLocaleString("vi-VN"), fs = size * (txt.length <= 3 ? 0.27 : txt.length <= 5 ? 0.2 : 0.16);
  c.setTextAlignedCenter();
  c.setFont(Font.heavyRoundedSystemFont(fs)); c.setTextColor(DEEP);
  c.drawTextInRect(txt, new Rect(0, size * 0.34 - fs * 0.15, size, fs * 1.3));
  if (label) { c.setFont(Font.semiboldRoundedSystemFont(size * 0.095)); c.setTextColor(SOFT); c.drawTextInRect(label, new Rect(0, size * 0.34 + fs * 1.05, size, size * 0.14)); }
  return c.getImage();
}

/* ---------- widget parts ---------- */
function text(stack, s, size, color, weight, center) {
  const t = stack.addText(s);
  t.font = weight === "heavy" ? Font.heavyRoundedSystemFont(size) : weight === "bold" ? Font.boldRoundedSystemFont(size) : Font.semiboldRoundedSystemFont(size);
  t.textColor = color; t.lineLimit = 1; t.minimumScaleFactor = 0.5; if (center) t.centerAlignText();
  return t;
}
function chip(stack, s, size, color) {
  const c = stack.addStack(); c.backgroundColor = CHIP; c.cornerRadius = size; c.setPadding(3, 9, 3, 9);
  text(c, s, size, color || INK, "bold"); return c;
}
function avatar(stack, img, isPet, sz) {
  const ring = stack.addStack(); ring.backgroundColor = WHITE; ring.cornerRadius = (sz + 6) / 2; ring.setPadding(3, 3, 3, 3);
  const inner = ring.addStack(); inner.size = new Size(sz, sz); inner.cornerRadius = sz / 2; inner.backgroundColor = PET_BG;
  if (isPet) inner.setPadding(sz * 0.1, sz * 0.08, sz * 0.12, sz * 0.08);
  if (img) { const i = inner.addImage(img); if (isPet) i.applyFittingContentMode(); else i.applyFillingContentMode(); if (!isPet) { i.imageSize = new Size(sz, sz); i.cornerRadius = sz / 2; } }
  return ring;
}
function person(stack, p, img, isPet, sz, nameSize, showMood) {
  const col = stack.addStack(); col.layoutVertically(); col.centerAlignContent();
  const a = col.addStack(); a.addSpacer(); avatar(a, img, isPet, sz); a.addSpacer();
  col.addSpacer(4);
  const n = col.addStack(); n.addSpacer(); text(n, p.name, nameSize, INK, "heavy", true); n.addSpacer();
  if (showMood && p.mood) { col.addSpacer(3); const m = col.addStack(); m.addSpacer(); chip(m, p.mood, nameSize * 0.72); m.addSpacer(); }
  return col;
}

/* ---------- main ---------- */
const fam = config.widgetFamily || "large";
const SIZES = { small: [170, 170], medium: [364, 170], large: [364, 382] };
const [W, H] = SIZES[fam] || SIZES.medium;
const live = await loadData();
// Ảnh nền và ảnh đại diện: ưu tiên dữ liệu mới nhất từ app, nếu chưa có thì dùng ảnh đã gắn lúc sao chép code
const d = live && live.start_date ? {
  ...live,
  bg: live.bg || FALLBACK.bg,
  p1: { ...(FALLBACK.p1 || {}), ...Object.fromEntries(Object.entries(live.p1 || {}).filter(([, v]) => v != null && v !== "")) },
  p2: { ...(FALLBACK.p2 || {}), ...Object.fromEntries(Object.entries(live.p2 || {}).filter(([, v]) => v != null && v !== "")) }
} : live;
const w = new ListWidget();
w.url = APP_URL;
const tm = today(); tm.setDate(tm.getDate() + 1); w.refreshAfterDate = new Date(Math.min(tm.getTime(), Date.now() + 30 * 60 * 1000));

const bgPhoto = await loadImg(photoUrl(d && d.bg));
w.backgroundImage = background(bgPhoto, W, H);

if (!d || !d.start_date) {
  w.setPadding(14, 14, 14, 14);
  text(w, "Yêu ơi", 18, DEEP, "heavy"); w.addSpacer(6);
  text(w, "Mở app để đặt ngày bắt đầu yêu", 13, INK, "bold");
} else {
  const start = parse(d.start_date), days = Math.max(0, Math.round((today() - start) / 864e5));
  const P = s => { const p = d[s] || {}; return { name: p.name || (s === "p1" ? "Anh" : "Em"), gender: p.gender || (s === "p1" ? "nam" : "nu"), mood: p.mood || "", avatar: p.avatar }; };
  const p1 = P("p1"), p2 = P("p2");
  const imgOf = async p => { const ph = await loadImg(photoUrl(p.avatar)); return ph ? [ph, false] : [await loadImg(petUrl(p.gender)), true]; };
  const since = "Yêu nhau từ " + pad(start.getDate()) + "/" + pad(start.getMonth() + 1) + "/" + start.getFullYear();

  if (fam === "small") {
    w.setPadding(8, 8, 10, 8);
    const r = w.addStack(); r.addSpacer(); const h = r.addImage(heartBadge(days, 104, "ngày yêu")); h.imageSize = new Size(104, 104); r.addSpacer();
    w.addSpacer(2);
    const n = w.addStack(); n.addSpacer(); chip(n, p1.name + " ♥ " + p2.name, 11, DEEP); n.addSpacer();
  } else {
    const big = fam === "large";
    const [i1, pet1] = await imgOf(p1), [i2, pet2] = await imgOf(p2);
    const AV = big ? 74 : 52, HS = big ? 128 : 96, NS = big ? 17 : 13;
    w.setPadding(big ? 16 : 10, 12, big ? 16 : 10, 12);
    if (big) { const hd = w.addStack(); hd.centerAlignContent(); const hi = hd.addImage(SFSymbol.named("heart.fill").image); hi.imageSize = new Size(14, 14); hi.tintColor = DEEP; hd.addSpacer(5); text(hd, "Yêu ơi", 15, DEEP, "heavy"); w.addSpacer(); }
    const row = w.addStack(); row.centerAlignContent();
    person(row, p1, i1, pet1, AV, NS, true);
    const hb = row.addImage(heartBadge(days, HS, "ngày yêu")); hb.imageSize = new Size(HS, HS);
    person(row, p2, i2, pet2, AV, NS, true);
    w.addSpacer(big ? 10 : 4);
    if (big) {
      const [y, mo, dd] = ymd(start);
      const cl = w.addStack(); cl.addSpacer();
      [[y, "năm"], [mo, "tháng"], [dd, "ngày"]].forEach(([v, l], i) => {
        if (i) cl.addSpacer(8);
        const b = cl.addStack(); b.layoutVertically(); b.backgroundColor = CHIP; b.cornerRadius = 14; b.setPadding(6, 14, 6, 14);
        const t1 = b.addStack(); t1.addSpacer(); text(t1, pad(v), 22, DEEP, "heavy"); t1.addSpacer();
        const t2 = b.addStack(); t2.addSpacer(); text(t2, l, 11, SOFT, "bold"); t2.addSpacer();
      });
      cl.addSpacer();
      w.addSpacer(10);
    }
    const ft = w.addStack(); ft.addSpacer(); chip(ft, since, big ? 13 : 11, DEEP); ft.addSpacer();
    if (big) {
      const m = nextMilestone(start, days);
      if (m) { w.addSpacer(6); const ms = w.addStack(); ms.addSpacer(); chip(ms, "Còn " + m.left + " ngày đến " + m.label, 12, INK); ms.addSpacer(); }
      w.addSpacer();
    }
  }
}

if (config.runsInWidget) Script.setWidget(w);
else if (fam === "small") await w.presentSmall();
else if (fam === "medium") await w.presentMedium();
else await w.presentLarge();
Script.complete();
