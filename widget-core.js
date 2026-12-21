// YEUOI_CORE – phần giao diện widget Yêu ơi, được loader trong Scriptable tự tải về mỗi lần chạy.
// Biến CFG do loader truyền vào: { url, key, code, app, fallback }.
const SB_URL = CFG.url, SB_KEY = CFG.key, CODE = CFG.code, APP_URL = CFG.app, FALLBACK = CFG.fallback || {};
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
const PRESETS = ["snake", "dragon", "capy", "cat", "bunny", "bear", "dog", "chick"];
const RASTER = ["snake", "dragon"]; // ảnh vẽ tay full khung -> cắt tròn như ảnh thật
const petKey = (g, av) => { const k = typeof av === "string" && av.startsWith("preset:") ? av.slice(7) : null; return PRESETS.includes(k) ? k : g === "nu" ? "dragon" : "snake"; };
const petUrl = (g, av) => APP_URL + "icons/" + petKey(g, av) + ".png";
// Rắn/rồng: 8 khung cắt từ video, mỗi lần widget làm mới đổi 1 khung (iOS không cho widget chạy video)
const FRAMES = 8, FRAME_MS = 15 * 60 * 1000, frameNo = Math.floor(Date.now() / FRAME_MS) % FRAMES;
const animUrl = (g, av) => RASTER.includes(petKey(g, av)) ? APP_URL + "icons/w/" + petKey(g, av) + "-" + frameNo + ".jpg" : null;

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

/* ---------- ngày đặc biệt & nhắc nhở ---------- */
const FIXED = [[2,14,"Lễ Tình nhân"],[3,8,"Quốc tế Phụ nữ 8/3"],[3,14,"Valentine Trắng"],[10,20,"Phụ nữ Việt Nam 20/10"],[12,24,"Đêm Giáng sinh"],[1,1,"Năm mới"]];
function nextYearly(m, dd, t) { let x = new Date(t.getFullYear(), m - 1, dd); if (x < t) x = new Date(t.getFullYear() + 1, m - 1, dd); return x; }
const okDate = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ""));
function specialDays(d, start, names) {
  const t = today(), out = [];
  FIXED.forEach(([m, dd, l]) => out.push({ d: nextYearly(m, dd, t), l, remind: 7 }));
  ["p1", "p2"].forEach(s => { const b = d[s] && d[s].birthday; if (okDate(b)) { const bd = parse(b); out.push({ d: nextYearly(bd.getMonth() + 1, bd.getDate(), t), l: "Sinh nhật " + names[s], remind: 7 }); } });
  const days = Math.round((t - start) / 864e5);
  const ax = nextYearly(start.getMonth() + 1, start.getDate(), t), an = ax.getFullYear() - start.getFullYear();
  if (an > 0) out.push({ d: ax, l: "Kỷ niệm " + an + " năm yêu", remind: 7 });
  const n2 = [100,200,300,500,700,1000,1500,2000,3000,5000,10000].find(n => n >= days);
  if (n2 != null) out.push({ d: new Date(start.getTime() + n2 * 864e5), l: n2 + " ngày yêu", remind: 7 });
  (Array.isArray(d.special) ? d.special : []).forEach(sd => {
    if (!okDate(sd.date)) return;
    const dd = parse(sd.date), x = sd.yearly ? nextYearly(dd.getMonth() + 1, dd.getDate(), t) : dd;
    if (x >= t) out.push({ d: x, l: String(sd.title || "Ngày đặc biệt"), remind: +sd.remind || 0, custom: true });
  });
  return out.map(o => ({ ...o, left: Math.round((o.d - t) / 864e5) })).sort((a, b) => a.left - b.left || (b.custom ? 1 : 0) - (a.custom ? 1 : 0));
}
const whenText = o => o.left === 0 ? "Hôm nay" : o.left === 1 ? "Ngày mai" : "Còn " + o.left + " ngày";
const whenShort = o => o.left === 0 ? "Hôm nay" : o.left === 1 ? "Mai" : o.left + " ngày";
function reminderChip(stack, o, size, maxW, short) {
  const lim = maxW ? 12 : 99, lbl = o.l.length > lim ? o.l.slice(0, lim - 1).trim() + "…" : o.l;
  const c = stack.addStack(); c.backgroundColor = o.left === 0 ? new Color("#e07a8b") : CHIP; c.cornerRadius = size; c.setPadding(3, 8, 3, 10); c.centerAlignContent();
  let sym = null; try { sym = SFSymbol.named(o.left === 0 ? "party.popper.fill" : "gift.fill"); } catch (e) {}
  if (!sym) sym = SFSymbol.named("heart.fill");
  const ic = c.addImage(sym.image); ic.imageSize = new Size(size + 1, size + 1); ic.tintColor = o.left === 0 ? WHITE : new Color("#e07a8b");
  c.addSpacer(4);
  text(c, (short ? whenShort(o) : whenText(o)) + " · " + lbl, size, o.left === 0 ? WHITE : INK, "bold");
  return c;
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
  // trái tim bay: mỗi lần làm mới đổi vị trí, tim nhỏ dần và nhạt dần khi bay lên như đang trôi
  const seed = Math.floor(Date.now() / 9e5); let s = seed % 2147483647 || 7;
  const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  const cols = ["#ffffff", "#ffffff", "#ffffff", "#e07a8b", "#f58fa3", "#ff6f91"];
  // chỉ rải tim nhỏ quanh hai bên (gần ảnh đại diện), chừa trống phần giữa cho trái tim đếm ngày
  const n = Math.round(h / 9);
  for (let i = 0; i < n; i++) {
    const side = i % 2, x = side ? w * (0.74 + rnd() * 0.24) : w * (0.02 + rnd() * 0.24), y = rnd() * h, up = 1 - y / h;
    const size = (7 + rnd() * 7) * (1 - up * 0.35);
    const a = (0.55 + rnd() * 0.4) * (1 - up * 0.4);
    const col = cols[Math.floor(rnd() * cols.length)];
    heartPath(c, x - size / 2 + 0.8, y - size / 2 + 1.2, size, new Color("#c95468", a * 0.22));
    heartPath(c, x - size / 2, y - size / 2, size, new Color(col, a));
    if (rnd() < 0.35) { const d = 2 + rnd() * 2; c.setFillColor(new Color("#ffffff", Math.min(1, a + 0.2))); c.fillEllipse(new Rect(x + size * 0.55, y - size * 0.8, d, d)); }
  }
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
const HEART_SEG = [[[12,21],[4.5,16.4],[2.4,11.8]],[[0.9,8.4],[3,4.5],[6.7,4.5]],[[8.8,4.5],[10.3,5.6],[12,7.5]],[[13.7,5.6],[15.2,4.5],[17.3,4.5]],[[21,4.5],[23.1,8.4],[21.6,11.8]],[[19.5,16.4],[12,21],[12,21]]];
function heartPoints(x, y, size, n) {
  // lấy n điểm đều trên đường viền trái tim (để vẽ viền chấm bi kiểu đường khâu)
  const k = size / 24, pts = []; let p0 = [12, 21];
  const raw = [];
  HEART_SEG.forEach(([c1, c2, p3]) => { for (let i = 0; i < 40; i++) { const t = i / 40, u = 1 - t;
    raw.push([u*u*u*p0[0] + 3*u*u*t*c1[0] + 3*u*t*t*c2[0] + t*t*t*p3[0], u*u*u*p0[1] + 3*u*u*t*c1[1] + 3*u*t*t*c2[1] + t*t*t*p3[1]]); } p0 = p3; });
  let total = 0; const len = [0];
  for (let i = 1; i < raw.length; i++) { total += Math.hypot(raw[i][0] - raw[i-1][0], raw[i][1] - raw[i-1][1]); len.push(total); }
  for (let j = 0, i = 0; j < n; j++) { const target = total * j / n; while (len[i + 1] < target) i++; pts.push(new Point(x + raw[i][0] * k, y + raw[i][1] * k)); }
  return pts;
}
function bow(c, cx, cy, s, ang) {
  // nơ ruy băng: 2 cánh xoè rộng, nút thắt nhỏ, 2 dải dài uốn lượn
  const co = Math.cos(ang), si = Math.sin(ang);
  const P = (x, y) => new Point(cx + (x * co - y * si) * s, cy + (x * si + y * co) * s);
  const path = pts => { const p = new Path(); p.move(P(...pts[0]));
    for (let i = 1; i < pts.length; i++) { const q = pts[i]; if (q.length === 6) p.addCurve(P(q[4], q[5]), P(q[0], q[1]), P(q[2], q[3])); else p.addLine(P(q[0], q[1])); }
    return p; };
  const fill = (pts, col) => { const p = path(pts); p.closeSubpath(); c.addPath(p); c.setFillColor(col); c.fillPath(); };
  const stroke = (pts, col, wd) => { c.addPath(path(pts)); c.setStrokeColor(col); c.setLineWidth(wd * s); c.strokePath(); };
  const EDGE = new Color("#d94f72"), MAIN = new Color("#f27fa0"), MID = new Color("#e96a8e"), SHINE = new Color("#ffd3df");
  const mir = pts => pts.map(q => q.map((v, i) => i % 2 ? v : -v));
  // dải ruy băng: vẽ nét dày rồi nét sáng mảnh phía trên
  const tailL = [[-0.08, 0.12], [-0.25, 0.5, -0.58, 0.72, -0.52, 1.08], [-0.46, 1.4, -0.72, 1.5, -0.8, 1.78]];
  const tailR = [[0.08, 0.12], [0.22, 0.52, 0.52, 0.8, 0.46, 1.14], [0.4, 1.46, 0.62, 1.58, 0.7, 1.84]];
  // dải ruy băng: dựng hình theo đường giữa, bề rộng thay đổi như ruy băng bị xoắn, cuối cắt chữ V
  const bez = (p0, q) => { const out = []; for (let i = 0; i <= 24; i++) { const t = i / 24, u = 1 - t;
      out.push([u*u*u*p0[0] + 3*u*u*t*q[0] + 3*u*t*t*q[2] + t*t*t*q[4], u*u*u*p0[1] + 3*u*u*t*q[1] + 3*u*t*t*q[3] + t*t*t*q[5]]); } return out; };
  const ribbon = (t, phase) => {
    let pts = bez(t[0], t[1]); pts = pts.concat(bez(t[1].slice(4), t[2]).slice(1));
    const L = [], R = [], n = pts.length;
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      const f = i / (n - 1), wd = (0.07 + 0.1 * f) * (0.45 + 0.55 * Math.abs(Math.cos(f * 3.4 + phase)));
      L.push([p[0] - dy / l * wd, p[1] + dx / l * wd]); R.push([p[0] + dy / l * wd, p[1] - dx / l * wd]);
    });
    const end = pts[n - 1], prev = pts[n - 3], ux = end[0] - prev[0], uy = end[1] - prev[1], ul = Math.hypot(ux, uy) || 1;
    const notch = [end[0] - ux / ul * 0.12, end[1] - uy / ul * 0.12];
    const poly = L.concat([notch]).concat(R.reverse());
    const p = new Path(); p.move(P(...poly[0])); poly.slice(1).forEach(q => p.addLine(P(...q))); p.closeSubpath();
    c.addPath(p); c.setFillColor(MAIN); c.fillPath();
    c.addPath(p); c.setStrokeColor(EDGE); c.setLineWidth(0.035 * s); c.strokePath();
    const sh = new Path(); sh.move(P(...pts[2])); pts.slice(3, n - 4).forEach(q => sh.addLine(P(q[0] + 0.02, q[1]))); c.addPath(sh); c.setStrokeColor(SHINE); c.setLineWidth(0.035 * s); c.strokePath();
  };
  ribbon(tailL, 0.4); ribbon(tailR, 1.3);
  // cánh nơ (viền đậm phía sau rồi thân)
  const wingL = [[-0.1, -0.06], [-0.45, -0.72, -1.2, -0.92, -1.32, -0.5], [-1.38, -0.22, -1.22, 0.02, -1.3, 0.3], [-0.9, 0.36, -0.45, 0.16, -0.1, 0.08]];
  const grow = (pts, k) => pts.map(q => q.map((v, i) => v * k));
  fill(grow(wingL, 1.06), EDGE); fill(grow(mir(wingL), 1.06), EDGE);
  fill(wingL, MAIN); fill(mir(wingL), MAIN);
  // nếp gấp bên trong cánh
  const foldL = [[-0.14, -0.02], [-0.5, -0.42, -0.98, -0.5, -1.1, -0.22], [-0.85, -0.12, -0.45, 0.02, -0.14, 0.05]];
  fill(foldL, MID); fill(mir(foldL), MID);
  // vệt sáng trên mép cánh
  const shineL = [[-0.3, -0.42], [-0.6, -0.68, -0.95, -0.72, -1.12, -0.55]];
  stroke(shineL, SHINE, 0.07); stroke(mir(shineL), SHINE, 0.07);
  // nút thắt
  const k = [[-0.17, -0.2], [0.17, -0.2], [0.24, -0.2, 0.24, 0.2, 0.17, 0.2], [-0.17, 0.2], [-0.24, 0.2, -0.24, -0.2, -0.17, -0.2]];
  fill(grow(k, 1.2), EDGE); fill(k, MAIN);
  stroke([[-0.08, -0.12], [0.06, -0.12]], SHINE, 0.05);
}
function heartBadge(days, size, label) {
  const c = new DrawContext(); c.size = new Size(size, size); c.opaque = false; c.respectScreenScale = true;
  const hs = size * 0.9, ox = (size - hs) / 2, oy = (size - hs) / 2 + size * 0.015;
  // quầng sáng
  [[0.1, 0.14], [0.05, 0.2]].forEach(([g, al]) => { const s2 = hs * (1 + g); heartPath(c, (size - s2) / 2, oy - (s2 - hs) * 0.55, s2, new Color("#ff8fab", al)); });
  heartPath(c, ox + hs * 0.015, oy + hs * 0.04, hs, new Color("#c95468", 0.28));          // bóng đổ
  heartPath(c, ox, oy, hs, WHITE);                                                          // trái tim trắng
  c.setFillColor(new Color("#ffffff", 0.95)); c.fillEllipse(new Rect(ox + hs * 0.2, oy + hs * 0.25, hs * 0.07, hs * 0.07));
  heartPath(c, ox + hs * 0.8, oy - hs * 0.04, hs * 0.16, new Color("#f2b134"));
  // chữ: căn giữa theo khối nhìn thấy (chữ số + nhãn), tâm khối ở khoảng 47% chiều cao tim
  const txt = days.toLocaleString("vi-VN"), fs = hs * (txt.length <= 3 ? 0.25 : txt.length <= 5 ? 0.2 : 0.15), ls = hs * 0.088;
  const digitsTop = oy + hs * 0.54 - (fs * 0.7 + hs * 0.035 + ls * 0.75) / 2;
  c.setTextAlignedCenter();
  c.setFont(Font.heavyRoundedSystemFont(fs)); c.setTextColor(DEEP);
  c.drawTextInRect(txt, new Rect(0, digitsTop - fs * 0.25, size, fs * 1.3));
  if (label) {
    c.setFont(Font.boldRoundedSystemFont(ls)); c.setTextColor(SOFT);
    c.drawTextInRect(label, new Rect(0, digitsTop + fs * 0.7 + hs * 0.035 - ls * 0.3, size, ls * 1.4));
  }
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
const MOOD_SF = { "đang yêu": "heart.fill", "đang nhớ": "drop.fill", "đang đói": "fork.knife", "muốn ôm": "hands.sparkles.fill", "muốn hôn": "mouth.fill",
  "vui vẻ": "face.smiling.fill", "buồn ngủ": "moon.zzz.fill", "đang dỗi": "cloud.bolt.fill", "hơi buồn": "cloud.rain.fill", "bận rộn": "briefcase.fill",
  "không khỏe": "thermometer.medium", "phấn khích": "sparkles" };
const moodLabel = t => String(t || "").replace(/^[^\p{L}\p{N}]+/u, "").trim();
function moodChip(stack, mood, size) {
  // chưa đặt tâm trạng: giữ chỗ trong suốt (không hiện gì) để hai bên vẫn thẳng hàng
  const c = stack.addStack(); c.cornerRadius = size; c.setPadding(3, 6, 3, 8); c.centerAlignContent();
  if (!mood) {
    c.backgroundColor = new Color("#ffffff", 0);
    const ic = c.addImage(SFSymbol.named("heart.fill").image); ic.imageSize = new Size(size + 1, size + 1); ic.tintColor = new Color("#ffffff", 0);
    const t = c.addText(" "); t.font = Font.boldRoundedSystemFont(size); return c;
  }
  c.backgroundColor = CHIP;
  const label = moodLabel(mood);
  let sym = null; try { sym = SFSymbol.named(MOOD_SF[label.toLowerCase()] || "heart.fill"); } catch (e) {}
  if (!sym) sym = SFSymbol.named("heart.fill");
  const ic = c.addImage(sym.image); ic.imageSize = new Size(size + 1, size + 1); ic.tintColor = new Color("#e07a8b");
  c.addSpacer(3);
  const t = text(c, label, size, INK, "bold"); t.minimumScaleFactor = 0.7;
  return c;
}
function person(stack, p, img, isPet, sz, nameSize, colW) {
  const col = stack.addStack(); col.layoutVertically(); col.size = new Size(colW, 0);
  const a = col.addStack(); a.addSpacer(); avatar(a, img, isPet, sz); a.addSpacer();
  col.addSpacer(5);
  const n = col.addStack(); n.addSpacer(); text(n, p.name, nameSize, INK, "heavy", true); n.addSpacer();
  col.addSpacer(4);
  const m = col.addStack(); m.addSpacer();
  moodChip(m, p.mood, Math.round(nameSize * 0.82));
  m.addSpacer();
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
  // máy chủ có trả trường nào thì dùng đúng giá trị đó (kể cả rỗng, vd. đã về ảnh nền mặc định); không có mới dùng dự phòng
  bg: "bg" in live ? live.bg : FALLBACK.bg,
  p1: { ...(FALLBACK.p1 || {}), ...Object.fromEntries(Object.entries(live.p1 || {}).filter(([k, v]) => k === "avatar" || (v != null && v !== ""))) },
  p2: { ...(FALLBACK.p2 || {}), ...Object.fromEntries(Object.entries(live.p2 || {}).filter(([k, v]) => k === "avatar" || (v != null && v !== ""))) }
} : live;
const w = new ListWidget();
w.url = CFG.link ? APP_URL + "?link=" + encodeURIComponent(CFG.link) : APP_URL;   // bấm widget: Safari tự vào đúng hồ sơ
const tm = today(); tm.setDate(tm.getDate() + 1); w.refreshAfterDate = new Date(Math.min(tm.getTime(), Date.now() + FRAME_MS));

const bgPhoto = await loadImg(photoUrl(d && d.bg));
w.backgroundImage = background(bgPhoto, W, H);

if (!d || !d.start_date) {
  w.setPadding(14, 14, 14, 14);
  text(w, "Yêu ơi", 18, DEEP, "heavy"); w.addSpacer(6);
  text(w, "Mở app để đặt ngày bắt đầu yêu", 13, INK, "bold");
} else {
  const start = parse(d.start_date), days = Math.max(0, Math.round((today() - start) / 864e5));
  const P = s => { const p = d[s] || {}; return { name: p.name || (s === "p1" ? "Anh" : "Em"), gender: p.gender || (s === "p1" ? "nam" : "nu"), mood: p.mood || "", avatar: p.avatar }; };
  // người kia bên trái, mình bên phải (theo máy đã sao chép code)
  const ME = CFG.me === "p1" || CFG.me === "p2" ? CFG.me : null;
  const [p1, p2] = ME ? [P(ME === "p1" ? "p2" : "p1"), P(ME)] : [P("p1"), P("p2")];
  const names = { p1: P("p1").name, p2: P("p2").name };
  const upcoming = specialDays(d, start, names), due = upcoming.filter(o => o.left <= o.remind);
  const imgOf = async p => { const ph = await loadImg(photoUrl(p.avatar)); if (ph) return [ph, false]; const an = await loadImg(animUrl(p.gender, p.avatar)); return an ? [an, false] : [await loadImg(petUrl(p.gender, p.avatar)), !RASTER.includes(petKey(p.gender, p.avatar))]; };

  if (fam === "small") {
    w.setPadding(4, 6, 10, 6);
    const HSs = due.length ? 118 : 128;
    const r = w.addStack(); r.addSpacer(); const h = r.addImage(heartBadge(days, HSs, "ngày yêu")); h.imageSize = new Size(HSs, HSs); r.addSpacer();
    const n = w.addStack(); n.addSpacer();
    if (due.length) reminderChip(n, due[0], 11, 150, true); else chip(n, p1.name + " ♥ " + p2.name, 12, DEEP);
    n.addSpacer();
  } else {
    const big = fam === "large";
    const [i1, pet1] = await imgOf(p1), [i2, pet2] = await imgOf(p2);
    const AV = big ? 76 : (due.length ? 54 : 58), HS = big ? 136 : 122, NS = big ? 18 : (due.length ? 15 : 16), CW = big ? 98 : (due.length ? 92 : 98);
    w.setPadding(big ? 14 : 6, 6, big ? 14 : 6, 6);
    if (big) { const hd = w.addStack(); hd.centerAlignContent(); const hi = hd.addImage(SFSymbol.named("heart.fill").image); hi.imageSize = new Size(15, 15); hi.tintColor = DEEP; hd.addSpacer(5); text(hd, "Yêu ơi", 16, DEEP, "heavy"); w.addSpacer(); }
    else w.addSpacer();
    const row = w.addStack(); row.centerAlignContent();
    person(row, p1, i1, pet1, AV, NS, CW);
    row.addSpacer();
    if (!big && due.length) {
      // cỡ vừa: tim nhỏ lại một chút, nhắc nhở nằm ngay dưới tim
      const mid = row.addStack(); mid.layoutVertically(); mid.centerAlignContent();
      const hr = mid.addStack(); hr.addSpacer(); const hb = hr.addImage(heartBadge(days, 104, "ngày yêu")); hb.imageSize = new Size(104, 104); hr.addSpacer();
      mid.addSpacer(2);
      const rc = mid.addStack(); rc.addSpacer(); reminderChip(rc, due[0], 10.5, 132, true); rc.addSpacer();
      mid.size = new Size(132, 0);
    } else {
      const hb = row.addImage(heartBadge(days, HS, "ngày yêu")); hb.imageSize = new Size(HS, HS);
    }
    row.addSpacer();
    person(row, p2, i2, pet2, AV, NS, CW);
    w.addSpacer();
    if (big) {
      const [y, mo, dd] = ymd(start);
      const cl = w.addStack(); cl.addSpacer();
      [[y, "năm"], [mo, "tháng"], [dd, "ngày"]].forEach(([v, l], i) => {
        if (i) cl.addSpacer(10);
        const b = cl.addStack(); b.layoutVertically(); b.backgroundColor = CHIP; b.cornerRadius = 16; b.setPadding(7, 16, 7, 16);
        const t1 = b.addStack(); t1.addSpacer(); text(t1, pad(v), 24, DEEP, "heavy"); t1.addSpacer();
        const t2 = b.addStack(); t2.addSpacer(); text(t2, l, 12, SOFT, "bold"); t2.addSpacer();
      });
      cl.addSpacer();
      // cỡ lớn: tối đa 2 nhắc nhở; chưa đến hạn nhắc thì hiện ngày đặc biệt gần nhất
      const show = due.length ? due.slice(0, 2) : upcoming.slice(0, 1);
      show.forEach(o => { w.addSpacer(8); const rs = w.addStack(); rs.addSpacer(); if (due.length) reminderChip(rs, o, 13); else chip(rs, whenText(o) + " đến " + o.l, 13, DEEP); rs.addSpacer(); });
      w.addSpacer();
    }
  }
}

return w;
