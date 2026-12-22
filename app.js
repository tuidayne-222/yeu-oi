/* Yêu ơi – app đếm ngày yêu cho 2 người, đồng bộ qua Supabase */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
const ds = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const todayStr = () => ds(new Date());
const parse = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
const fmt = s => { const d = parse(s); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear(); };
const okDate = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
const okPath = p => /^[0-9a-f-]{36}\/[A-Za-z0-9_.-]{1,80}$/.test(String(p || ''));
const DAY = 864e5;
const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }, del: k => { try { localStorage.removeItem(k); } catch (e) {} } };

const MOODS = [['tuyet','Tuyệt vời'],['vui','Vui vẻ'],['binh','Bình yên'],['yeu','Đang yêu'],['nho','Đang nhớ'],['om','Muốn ôm'],['hon','Muốn hôn'],['hype','Phấn khích'],['met','Mệt'],['ngu','Buồn ngủ'],['doi','Đang đói'],['ban','Bận rộn'],['buon','Hơi buồn'],['lo','Lo lắng'],['buc','Bực bội'],['gian','Đang dỗi'],['benh','Không khỏe']];
// màu thẻ lớn khi chọn tâm trạng (nền, chữ)
const MOOD_COL = { tuyet:['#ffe9a8','#8a5a00'], vui:['#ffd9c2','#9a4a1f'], binh:['#d6f0dc','#2f6b45'], yeu:['#f9c6d2','#a8344f'], nho:['#dfe3ff','#3d4a99'], om:['#fbd3e6','#9c2f68'], hon:['#ffc9d6','#a32d4f'], hype:['#fff0b3','#8a6200'], met:['#e6dcff','#5b3f9e'], ngu:['#e4e8f5','#4a5577'], doi:['#ffe3c4','#8f4d12'], ban:['#e3eef7','#2f5877'], buon:['#d9e8f7','#2f5577'], lo:['#d4f2ec','#22695c'], buc:['#ffcfb8','#a33a12'], gian:['#f7d0d8','#9c2f45'], benh:['#e2efe0','#47663f'], khac:['#f9e1e1','#c95468'] };
const moodLabel = t => String(t || '').replace(/^[^\p{L}\p{N}]+/u, '').trim();
const moodKey = t => { const l = moodLabel(t).toLowerCase(); const m = MOODS.find(([, x]) => l === x.toLowerCase()); return m ? m[0] : 'khac'; };
const moodHtml = t => `<svg class="mi" viewBox="0 0 24 24"><use href="#md-${moodKey(t)}"/></svg>${esc(moodLabel(t))}`;
function fitText(el, max, min) { if (!el) return; el.style.fontSize = max + 'px'; let s = max; while (s > min && el.scrollWidth > el.clientWidth + 1) { s -= 0.5; el.style.fontSize = s + 'px'; } }
function fitHero() { ['n1', 'n2'].forEach(id => fitText($(id), 20, 9)); ['m1', 'm2'].forEach(id => fitText($(id), 13, 8)); document.querySelectorAll('.mbox b').forEach(el => fitText(el, 16, 10)); }
addEventListener('resize', () => { if (couple) fitHero(); });
const FIXED = [[2,14,'Lễ Tình nhân','Hẹn hò và tặng quà nhé'],[3,8,'Quốc tế Phụ nữ 8/3','Chuẩn bị hoa và quà nhé'],[3,14,'Valentine Trắng','Đáp lễ quà Valentine'],[10,20,'Phụ nữ Việt Nam 20/10','Chuẩn bị hoa và quà nhé'],[12,24,'Đêm Giáng sinh','Lên kế hoạch đi chơi'],[1,1,'Năm mới','Cùng đón năm mới']];
const PRESETS = {'Ăn gì hôm nay':['Phở','Bún chả','Lẩu','Cơm tấm','Pizza','Sushi','Bánh mì','Gà rán'],'Ai rửa bát':['Anh','Em','Oẳn tù tì','Cùng rửa'],'Đi đâu chơi':['Xem phim','Cà phê','Công viên','Trung tâm thương mại','Ở nhà nấu ăn','Đi dạo'],'Phạt gì':['Massage 10 phút','Mua trà sữa','Hát một bài','Ôm 1 phút','Rửa bát','Kể chuyện cười']};
const SLOTS = ['p1', 'p2'];

let sb = null, uid = null, couple = null, me = null;
let prof = {}, mems = [], notes = [], moods = [], wheel = null, sdays = [];
let busy = false;

/* ---------- toast / sync ---------- */
let tt;
function toast(t) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('on'), 2800); }
function setSync(on, t) { $('dot').className = 'dot' + (on ? ' on' : ''); $('syncTxt').textContent = t; }
function errText(e) {
  const m = String(e?.message || e || '');
  if (/fetch|network|Failed/i.test(m) && !navigator.onLine) return 'Đang offline, kết nối mạng rồi thử lại nhé';
  if (/Anonymous sign-ins are disabled/i.test(m)) return 'Supabase chưa bật "Allow anonymous sign-ins"';
  if (/row-level security|permission/i.test(m)) return 'Bạn không có quyền làm việc này';
  return m.length < 120 && m ? m : 'Có lỗi, thử lại nhé';
}
const fail = e => { console.error(e); toast(errText(e)); };
// "3 giờ trước"
function ago(at) {
  const d = Math.max(0, Date.now() - (+at || 0)) / 1000;
  if (d < 45) return 'vừa xong'; if (d < 3600) return Math.round(d / 60) + ' phút trước';
  if (d < 86400) return Math.round(d / 3600) + ' giờ trước'; if (d < 86400 * 30) return Math.round(d / 86400) + ' ngày trước';
  const t = new Date(+at); return pad(t.getDate()) + '/' + pad(t.getMonth() + 1) + '/' + t.getFullYear();
}
// Các tính năng thêm (fx-*.js) đăng ký vào YO.mods trước khi app.js chạy
const YO = window.YO = window.YO || { mods: [] };
const MODS = () => YO.mods || [];
let fxReady = null; // null: chưa biết, false: Supabase chưa có bảng mới (setup.sql), true: dùng được
const runMods = (k, ...a) => MODS().forEach(m => { try { if (m[k]) m[k](...a); } catch (e) { console.error(e); } });

/* ---------- names / pets ---------- */
const heroOrder = () => me ? [me === 'p1' ? 'p2' : 'p1', me] : SLOTS;
const nameOf = s => prof[s]?.name || (s === 'p1' ? 'Anh' : 'Em');
const genderOf = s => { const g = prof[s]?.gender; return g === 'nam' || g === 'nu' ? g : (s === 'p1' ? 'nam' : 'nu'); };
const AV_PRESETS = [['snake','Rắn'],['dragon','Rồng'],['capy','Capybara'],['cat','Mèo'],['bunny','Thỏ'],['bear','Gấu'],['dog','Cún'],['chick','Gà con']];
const presetOf = s => { const v = prof[s]?.avatar; const k = typeof v === 'string' && v.startsWith('preset:') ? v.slice(7) : null; return AV_PRESETS.some(p => p[0] === k) ? k : null; };
const pet = s => presetOf(s) || (genderOf(s) === 'nam' ? 'snake' : 'dragon');
const RASTER = ['snake', 'dragon'];
// round = ảnh có nền cắt tròn (avatar); còn lại dùng bản đã tách nền
const art = (k, cls = '', round = false) => RASTER.includes(k) ? `<img class="art ${round ? 'rd' : 'cut'} ${cls}" src="icons/${k}${round ? '' : '-cut'}.png" alt="">` : `<svg class="${cls}" viewBox="0 0 120 110"><use href="#${k}"/></svg>`;
const petSvg = (s, cls = '') => art(pet(s), cls, cls === 'mas');
const imgUrl = p => okPath(p) ? sb.storage.from('photos').getPublicUrl(p).data.publicUrl : '';
const avHtml = (s, mini = false) => { const u = imgUrl(prof[s]?.avatar); return u ? `<img src="${esc(u)}" alt="${esc(nameOf(s))}">` + (mini ? '' : petSvg(s, 'pet')) : petSvg(s, 'mas'); };

/* ---------- screens / routing ---------- */
const PAGES = ['dem-ngay', 'ky-niem', 'loi-nhan', 'vong-quay', 'ca-nhan', ...MODS().flatMap(m => m.pages || [])];
const TAB_OF = Object.assign({ 'vong-quay': 'cung-nhau' }, ...MODS().map(m => m.parent || {}));
// Thông báo nhẹ trên các trang của tính năng thêm khi Supabase chưa có bảng mới
MODS().flatMap(m => m.pages || []).forEach(x => {
  const el = $('p-' + x); if (!el) return;
  el.classList.add('fxpage');
  const box = '<div class="card fxwait"><h3>Sắp có rồi nè</h3><p>Phần này đang được chuẩn bị, mở lại app sau một lúc là dùng được.</p></div>';
  const b = el.querySelector(':scope > .backl, :scope > h2');
  if (b) b.insertAdjacentHTML('afterend', box); else el.insertAdjacentHTML('afterbegin', box);
});
const hashPage = () => { const h = location.hash.slice(1).split(':')[0]; return PAGES.includes(h) ? h : 'dem-ngay'; };
const hashArg = () => location.hash.slice(1).split(':').slice(1).join(':');
function screen(name) {
  document.body.dataset.screen = name;
  ['p-setup', 'p-join', 'p-load'].forEach(id => $(id).classList.toggle('on', id === 'p-' + name));
  if (name === 'app') route(); else PAGES.forEach(x => $('p-' + x).classList.remove('on'));
}
function route() {
  if (document.body.dataset.screen !== 'app') return;
  const p = hashPage(), tab = TAB_OF[p] || p;
  PAGES.forEach(x => $('p-' + x).classList.toggle('on', x === p));
  document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.p === tab));
  $('meBtn').classList.toggle('on', p === 'ca-nhan');
  if (p === 'vong-quay') drawWheel();
  if (fxReady !== false) runMods('route', p, hashArg());
}
addEventListener('hashchange', () => { route(); scrollTo(0, 0); });

/* ---------- floating hearts ---------- */
(() => {
  const cols = ['#fff', '#fff', '#f5c5c5', '#e07a8b', '#ffffffcc']; let h = '';
  for (let i = 0; i < 14; i++) {
    const s = 10 + ((i * 7) % 16), l = (i * 37) % 100, d = 6 + ((i * 13) % 7), dl = -((i * 1.7) % 9);
    h += `<svg viewBox="0 0 24 24" style="left:${l}%;width:${s}px;height:${s}px;fill:${cols[i % 5]};animation-duration:${d}s;animation-delay:${dl}s"><use href="#hrt"/></svg>`;
  }
  $('float').innerHTML = h;
})();

/* ---------- counter ---------- */
function tick() {
  const st = couple?.start_date;
  if (!okDate(st)) { $('days').textContent = '0'; $('clock').innerHTML = ''; return; }
  const s = parse(st), now = new Date(), days = Math.max(0, Math.floor((now - s) / DAY));
  const txt = days.toLocaleString('vi-VN'); $('days').textContent = txt;
  $('days').style.fontSize = txt.length <= 3 ? '' : txt.length <= 5 ? 'clamp(24px,7vw,32px)' : 'clamp(20px,5.6vw,26px)';
  let y = now.getFullYear() - s.getFullYear(), mo = now.getMonth() - s.getMonth(), d = now.getDate() - s.getDate();
  if (d < 0) { mo--; d += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); }
  if (mo < 0) { y--; mo += 12; }
  if (now < s) y = mo = d = 0;
  $('clock').innerHTML = [[y,'năm'],[mo,'tháng'],[d,'ngày'],[now.getHours(),'giờ'],[now.getMinutes(),'phút'],[now.getSeconds(),'giây']].map(([v, l]) => `<div><b>${pad(v)}</b><i>${l}</i></div>`).join('');
}
// iOS có thể dừng video khi app vào nền hoặc khi chưa tương tác: gọi play() lại
const playHero = () => document.querySelectorAll('#p-dem-ngay video.mas').forEach(v => { const p = v.play(); if (p && p.catch) p.catch(() => {}); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) playHero(); });
['touchstart', 'click'].forEach(ev => document.addEventListener(ev, playHero, { once: true, passive: true }));
function renderHero() {
  heroOrder().forEach((s, i) => {
    const el = $('av' + (i + 1)), wear = YO.wearHtml ? YO.wearHtml(s, 'hero') : '', k = pet(s);
    // Rắn/rồng (chưa có ảnh đại diện): chạy clip lặp; giữ nguyên video đang chạy khi vẽ lại để không bị khựng
    if (!imgUrl(prof[s]?.avatar) && RASTER.includes(k)) {
      const v = el.querySelector('video.mas');
      if (v && v.dataset.k === k) { [...el.children].forEach(c => c !== v && c.remove()); el.insertAdjacentHTML('beforeend', wear); }
      else { el.innerHTML = `<video class="mas" data-k="${k}" src="icons/v/${k}.mp4" poster="icons/v/${k}.jpg" autoplay muted loop playsinline preload="auto" disablepictureinpicture></video>` + wear; playHero(); }
    } else el.innerHTML = avHtml(s) + wear;
    $('n' + (i + 1)).textContent = nameOf(s);
  });
  fitHero();
  $('sinceBtn').textContent = okDate(couple?.start_date) ? 'Yêu nhau từ ' + fmt(couple.start_date) : 'Bấm để đặt ngày bắt đầu yêu';
  const bg = imgUrl(couple?.bg);
  $('heroBg').style.backgroundImage = bg ? `url("${bg.replace(/"/g, '%22')}")` : '';
  $('bgReset').hidden = !bg;
  $('meBtn').innerHTML = me ? avHtml(me, true) : '';
}

/* ---------- special days ---------- */
function nextYearly(m, d, t) { let x = new Date(t.getFullYear(), m - 1, d); if (x < t) x = new Date(t.getFullYear() + 1, m - 1, d); return x; }
const REMIND_OPTS = [[0, 'Đúng ngày'], [1, 'Trước 1 ngày'], [3, 'Trước 3 ngày'], [7, 'Trước 1 tuần'], [14, 'Trước 2 tuần'], [30, 'Trước 1 tháng']];
function specials() {
  const t = parse(todayStr()), out = [];
  FIXED.forEach(([m, d, l, h]) => out.push({ d: nextYearly(m, d, t), l, h, remind: 7 }));
  SLOTS.forEach(s => { const b = prof[s]?.birthday; if (okDate(b)) { const bd = parse(b), x = nextYearly(bd.getMonth() + 1, bd.getDate(), t); out.push({ d: x, l: 'Sinh nhật ' + nameOf(s), h: 'Tròn ' + (x.getFullYear() - bd.getFullYear()) + ' tuổi', remind: 7 }); } });
  if (okDate(couple?.start_date)) {
    const s = parse(couple.start_date), days = Math.round((t - s) / DAY);
    const x = nextYearly(s.getMonth() + 1, s.getDate(), t), n = x.getFullYear() - s.getFullYear();
    if (n > 0) out.push({ d: x, l: 'Kỷ niệm ' + n + ' năm yêu', h: 'Ngày của hai đứa mình', remind: 7 });
    const n2 = [100,200,300,500,700,1000,1500,2000,3000,5000,10000].find(n => n >= days);
    if (n2 != null) out.push({ d: new Date(s.getTime() + n2 * DAY), l: n2 + ' ngày yêu', h: 'Một cột mốc đẹp', remind: 7 });
  }
  sdays.forEach(sd => {
    if (!okDate(sd.date)) return;
    const dd = parse(sd.date), x = sd.yearly ? nextYearly(dd.getMonth() + 1, dd.getDate(), t) : dd;
    if (x < t) return;
    const yrs = x.getFullYear() - dd.getFullYear();
    out.push({ d: x, l: sd.title, h: sd.yearly ? (yrs > 0 ? 'Tròn ' + yrs + ' năm · hằng năm' : 'Lặp lại hằng năm') : 'Một lần', remind: +sd.remind || 0, custom: sd.id });
  });
  return out.map(o => ({ ...o, left: Math.round((o.d - t) / DAY) })).sort((a, b) => a.left - b.left);
}
const remindText = o => o.left === 0 ? 'Hôm nay' : o.left === 1 ? 'Ngày mai' : 'còn ' + o.left + ' ngày';
function renderSpecial() {
  const list = specials();
  const due = o => o.left <= o.remind;
  $('sp').innerHTML = list.slice(0, 8).map(o => `<li class="${due(o) ? 'soon' : ''}"><div class="d"><b>${pad(o.d.getDate())}</b><i>Th${o.d.getMonth() + 1}</i></div><div class="t"><strong>${o.custom ? '<svg class="mine" viewBox="0 0 24 24"><use href="#hrt"/></svg>' : ''}${esc(o.l)}</strong><span class="meta">${esc(o.h)}</span></div><span class="left">${remindText(o)}</span></li>`).join('');
  $('alerts').innerHTML = list.filter(due).slice(0, 2).map(o => `<div class="alert"><b>${o.left ? o.left + ' ngày' : 'Hôm nay'}</b><div><strong>${esc(o.l)}</strong><br><span>${esc(o.h)}</span></div></div>`).join('');
  const mine = [...sdays].sort((x, y) => String(x.date).slice(5).localeCompare(String(y.date).slice(5)));
  $('sdMine').innerHTML = mine.length ? '<h3 style="margin-top:14px">Ngày hai bạn đã tạo</h3>' + mine.map(sd => `<div class="sdrow"><div><strong>${esc(sd.title)}</strong><span class="meta">${okDate(sd.date) ? (sd.yearly ? esc(fmt(sd.date).slice(0, 5)) + ' hằng năm' : esc(fmt(sd.date))) : ''} · ${esc((REMIND_OPTS.find(r => r[0] === +sd.remind) || [0, 'Đúng ngày'])[1].toLowerCase())}</span></div><button type="button" class="x" data-delsd="${esc(sd.id)}">Xoá</button></div>`).join('') : '';
}
$('sdRemind').innerHTML = REMIND_OPTS.map(([v, l]) => `<option value="${v}"${v === 3 ? ' selected' : ''}>${l}</option>`).join('');
$('sdForm').addEventListener('submit', async e => {
  e.preventDefault();
  const row = { couple_id: couple.id, title: $('sdTitle').value.trim().slice(0, 60), date: $('sdDate').value, yearly: $('sdYearly').checked, remind: +$('sdRemind').value, slot: me, at: Date.now() };
  if (!row.title || !okDate(row.date)) { toast('Nhập tên ngày và chọn ngày nhé'); return; }
  if (!row.yearly && row.date < todayStr()) { toast('Ngày một lần phải từ hôm nay trở đi'); return; }
  $('sdSave').disabled = true;
  const { error } = await sb.from('special_days').insert(row);
  $('sdSave').disabled = false;
  if (error) { fail(error); return; }
  $('sdTitle').value = ''; $('sdDate').value = ''; $('sdAdd').open = false; toast('Đã thêm ngày đặc biệt'); loadDays();
});

/* ---------- moods ---------- */
const moodOf = (s, date) => moods.find(m => m.slot === s && m.date === date);
function renderMood() {
  const t = todayStr();
  heroOrder().forEach((s, i) => { const m = moodOf(s, t), el = $('m' + (i + 1)); el.innerHTML = m ? moodHtml(m.mood) : ''; el.style.visibility = m ? '' : 'hidden'; });
  fitHero();
  $('moodNow').innerHTML = heroOrder().map(s => { const m = moodOf(s, t), c = MOOD_COL[m ? moodKey(m.mood) : 'khac']; return `<div class="mbox"${m ? ` style="background:${c[0]}"` : ''}>${petSvg(s)}<div><span>${esc(nameOf(s))}${s === me ? ' (bạn)' : ''}</span><b${m ? ` style="color:${c[1]}"` : ''}>${m ? moodHtml(m.mood) : 'Chưa đặt'}</b>${m ? `<small class="meta">${esc(ago(m.at))}</small>` : ''}</div></div>`; }).join('');
  const cur = me && moodOf(me, t);
  $('moodAsk').textContent = 'Hôm nay ' + nameOf(me) + ' thế nào?';
  $('moodSent').innerHTML = cur ? `<span class="sent"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>Đã gửi cho ${esc(nameOf(me === 'p1' ? 'p2' : 'p1'))}</span>` : '';
  $('moodOpen').textContent = cur ? 'Đổi tâm trạng' : 'Chọn tâm trạng';
  if ($('moodDlg').open) renderMoodSheet();
  const dates = []; for (let i = 1; i <= 6; i++) { const d = new Date(); d.setDate(d.getDate() - i); dates.push(ds(d)); }
  const rows = dates.filter(d => SLOTS.some(s => moodOf(s, d)));
  $('moodHist').innerHTML = rows.length ? `<tr><th>Mấy ngày qua</th><th>${esc(nameOf('p1'))}</th><th>${esc(nameOf('p2'))}</th></tr>` + rows.map(d => `<tr><td class="meta">${esc(fmt(d).slice(0, 5))}</td>${SLOTS.map(s => { const m = moodOf(s, d); return `<td>${m ? '<span style="display:inline-flex;align-items:center;gap:4px">' + moodHtml(m.mood).replace('class="mi"', 'class="mi" style="width:18px;height:18px"') + '</span>' : '—'}</td>`; }).join('')}</tr>`).join('') : '';
}
async function saveMood(v) {
  v = String(v).trim().slice(0, 40); if (!v) return false; const date = todayStr();
  const row = { couple_id: couple.id, slot: me, date, mood: v, at: Date.now() };
  moods = [row, ...moods.filter(m => !(m.slot === me && m.date === date))]; renderMood(); renderHeroMood();
  const { error } = await sb.from('moods').upsert(row, { onConflict: 'couple_id,slot,date' });
  if (error) { fail(error); loadMoods(); return false; }
  logAct('mood', v);
  toast('Đã gửi cho ' + nameOf(me === 'p1' ? 'p2' : 'p1'));
  return true;
}
function renderHeroMood() { renderMood(); }
// Sheet "Hôm nay thế nào?": thẻ màu lớn xem trước, chọn rồi gửi cho người kia
let moodPick = null;
const dayLabel = () => { const d = new Date(); return ['Chủ nhật','Thứ hai','Thứ ba','Thứ tư','Thứ năm','Thứ sáu','Thứ bảy'][d.getDay()] + ', ' + d.getDate() + ' tháng ' + (d.getMonth() + 1); };
function renderMoodSheet() {
  const v = moodPick || (moodOf(me, todayStr()) || {}).mood || MOODS[0][1], k = moodKey(v), c = MOOD_COL[k];
  $('moodBig').style.background = c[0]; $('moodBig').style.color = c[1];
  $('moodBig').innerHTML = `<svg viewBox="0 0 24 24"><use href="#md-${k}"/></svg><div><small>${esc(dayLabel())}</small><b>${esc(moodLabel(v))}</b></div>`;
  $('moodChips').innerHTML = MOODS.map(([mk, l]) => `<button type="button" class="chip${moodLabel(v) === l ? ' on' : ''}" data-mood="${esc(l)}"><svg class="mi" viewBox="0 0 24 24"><use href="#md-${mk}"/></svg>${esc(l)}</button>`).join('');
  $('moodGo').textContent = 'Gửi cho ' + nameOf(me === 'p1' ? 'p2' : 'p1');
}
function openMood() { moodPick = null; $('moodTxt').value = ''; renderMoodSheet(); try { $('moodDlg').showModal(); } catch (x) { $('moodDlg').setAttribute('open', ''); } }
$('moodOpen').addEventListener('click', openMood);
$('moodX').addEventListener('click', () => $('moodDlg').close());
$('moodTxt').addEventListener('input', () => { const v = $('moodTxt').value.trim(); if (v) { moodPick = v; renderMoodSheet(); } });
$('moodForm').addEventListener('submit', async e => {
  e.preventDefault();
  const v = moodPick || (moodOf(me, todayStr()) || {}).mood || MOODS[0][1];
  $('moodGo').disabled = true; const ok = await saveMood(v); $('moodGo').disabled = false;
  if (ok) $('moodDlg').close();
});

/* ---------- hoạt động (nhớ, tâm trạng, khoảnh khắc…): ghi + báo cho người kia ---------- */
async function logAct(kind, text, ref) {
  if (fxReady === false) return null;
  try {
    const { data, error } = await sb.from('activity').insert({ couple_id: couple.id, slot: me, kind, text: String(text || '').slice(0, 200), ref: ref || null, at: Date.now() }).select('id,at').single();
    if (error) { console.warn(error); return null; }
    if (kind !== 'seen') { try { sb.functions.invoke('notify', { body: { activity_id: data.id } }).catch(() => {}); } catch (e) {} }
    runMods('acted', kind, data);
    return data;
  } catch (e) { console.warn(e); return null; }
}

/* ---------- images ---------- */
async function shrink(file, max) {
  try {
    const bm = await createImageBitmap(file), k = Math.min(1, max / Math.max(bm.width, bm.height));
    const c = document.createElement('canvas'); c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k);
    c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
    return await new Promise(r => c.toBlob(b => r(b), 'image/jpeg', .86));
  } catch (e) { return null; }
}
const rid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
async function upImg(file, max) {
  let blob = await shrink(file, max), type = 'image/jpeg';
  if (!blob) { if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) throw new Error('Định dạng ảnh chưa hỗ trợ, dùng JPG/PNG nhé'); blob = file; type = file.type; }
  if (blob.size > 10 * 1024 * 1024) throw new Error('Ảnh quá lớn (tối đa 10 MB)');
  const path = couple.id + '/' + rid() + (type === 'image/png' ? '.png' : type === 'image/webp' ? '.webp' : type === 'image/gif' ? '.gif' : '.jpg');
  const { error } = await sb.storage.from('photos').upload(path, blob, { contentType: type, cacheControl: '31536000', upsert: false });
  if (error) throw error;
  return path;
}
async function dropImg(p) { if (okPath(p)) { try { await sb.storage.from('photos').remove([p]); } catch (e) {} } }

$('bgReset').addEventListener('click', async () => {
  const b = $('bgReset');
  if (!b.classList.contains('sure')) { b.classList.add('sure'); b.querySelector('span').textContent = 'Bấm lần nữa'; setTimeout(() => { b.classList.remove('sure'); b.querySelector('span').textContent = 'Mặc định'; }, 4000); return; }
  b.classList.remove('sure'); b.querySelector('span').textContent = 'Mặc định';
  const old = couple.bg;
  const { error } = await sb.from('couples').update({ bg: null }).eq('id', couple.id);
  if (error) { fail(error); return; }
  couple.bg = null; renderHero(); toast('Đã về ảnh nền mặc định'); dropImg(old);
});
$('bgIn').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  toast('Đang tải ảnh nền…');
  try { const p = await upImg(f, 1600), old = couple.bg; const { error } = await sb.from('couples').update({ bg: p }).eq('id', couple.id); if (error) throw error; couple.bg = p; renderHero(); toast('Đã đổi ảnh nền'); dropImg(old); } catch (err) { fail(err); }
});
document.addEventListener('change', async e => {
  if (!e.target.matches('[data-avin]')) return;
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  toast('Đang tải ảnh đại diện…');
  try { const p = await upImg(f, 600), old = prof[me]?.avatar; const { error } = await sb.from('members').update({ avatar: p, updated_at: new Date().toISOString() }).eq('couple_id', couple.id).eq('slot', me); if (error) throw error; prof[me] = { ...prof[me], avatar: p }; renderAll(); toast('Đã đổi ảnh đại diện'); dropImg(old); } catch (err) { fail(err); }
});

/* ---------- memories ---------- */
let picked = [];
function renderPick() {
  $('pick').innerHTML = picked.map((p, i) => `<div class="th"><img src="${p.url}" alt=""><button type="button" data-unpick="${i}" aria-label="Bỏ ảnh">×</button></div>`).join('') + (picked.length < 5 ? `<label class="file">+<small>${picked.length}/5</small><input type="file" accept="image/*" multiple id="fileIn" class="fx"></label>` : '');
}
document.addEventListener('change', e => {
  if (e.target.id !== 'fileIn') return;
  const all = [...e.target.files], files = all.slice(0, 5 - picked.length);
  files.forEach(f => picked.push({ file: f, url: URL.createObjectURL(f) }));
  if (all.length > files.length) toast('Chỉ lấy tối đa 5 ảnh');
  renderPick();
});
$('memForm').addEventListener('submit', async e => {
  e.preventDefault();
  const row = { couple_id: couple.id, date: $('mDate').value, title: $('mTitle').value.trim(), note: $('mNote').value.trim(), photos: [], slot: me, at: Date.now() };
  if (!okDate(row.date) || !row.title) return;
  $('memBtn').disabled = true;
  try {
    for (let i = 0; i < picked.length; i++) { $('memMsg').textContent = 'Đang tải ảnh ' + (i + 1) + '/' + picked.length + '…'; row.photos.push(await upImg(picked[i].file, 1600)); }
    $('memMsg').textContent = 'Đang lưu…';
    const { error } = await sb.from('memories').insert(row); if (error) throw error;
    picked.forEach(p => URL.revokeObjectURL(p.url)); picked = []; renderPick();
    $('mTitle').value = ''; $('mNote').value = ''; toast('Đã lưu kỷ niệm'); loadMems();
  } catch (err) { fail(err); }
  $('memMsg').textContent = ''; $('memBtn').disabled = false;
});
function renderMem() {
  const list = [...mems].sort((a, b) => String(b.date).localeCompare(String(a.date)) || b.at - a.at);
  $('tl').innerHTML = list.length ? list.map(m => {
    const ph = (Array.isArray(m.photos) ? m.photos : []).filter(okPath).slice(0, 5);
    return `<article class="card mem"><span class="date"><svg><use href="#hrt"/></svg>${okDate(m.date) ? esc(fmt(m.date)) : ''}</span><button class="x" type="button" data-delmem="${esc(m.id)}">Xoá</button><strong>${esc(m.title)}</strong>${m.note ? `<p>${esc(m.note)}</p>` : ''}${ph.length ? `<div class="ph n${ph.length}">${ph.map((p, i) => `<button type="button" data-lb="${esc(m.id)}" data-i="${i}"><img src="${esc(imgUrl(p))}" alt="Ảnh kỷ niệm" loading="lazy"></button>`).join('')}</div>` : ''}${SLOTS.includes(m.slot) ? `<div class="meta" style="margin-top:8px">Lưu bởi ${esc(nameOf(m.slot))}</div>` : ''}</article>`;
  }).join('') : `<div class="emptybox">${art('snake')}Chưa có kỷ niệm nào. Thêm kỷ niệm đầu tiên nhé!</div>`;
}
let lbList = [], lbI = 0;
const showLb = () => { $('lbImg').src = imgUrl(lbList[lbI]); $('lbCount').textContent = (lbI + 1) + ' / ' + lbList.length; $('lb').classList.toggle('one', lbList.length < 2); };
const lbGo = d => { if (lbList.length < 2) return; lbI = (lbI + d + lbList.length) % lbList.length; showLb(); };
let lbX = null;
$('lbStage').addEventListener('touchstart', e => { lbX = e.touches[0].clientX; }, { passive: true });
$('lbStage').addEventListener('touchend', e => { if (lbX == null) return; const dx = e.changedTouches[0].clientX - lbX; lbX = null; if (Math.abs(dx) > 50) lbGo(dx < 0 ? 1 : -1); });
$('lbStage').addEventListener('click', e => { if (e.target.id === 'lbStage') $('lb').close(); });
document.addEventListener('keydown', e => { if (!$('lb').open) return; if (e.key === 'ArrowLeft') lbGo(-1); if (e.key === 'ArrowRight') lbGo(1); });
$('lbPrev').addEventListener('click', () => lbGo(-1));
$('lbNext').addEventListener('click', () => lbGo(1));
$('lbClose').addEventListener('click', () => $('lb').close());

/* ---------- notes ---------- */
/* ---------- thông báo đẩy (Web Push) ---------- */
const b64u = s => { const p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent);
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
async function pushState() {
  if (!pushSupported()) return isIOS && !standalone() ? 'need-install' : 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  try { const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription(); return sub && Notification.permission === 'granted' ? 'on' : 'off'; } catch (e) { return 'off'; }
}
async function renderPushCard() {
  const el = $('pushCard'); if (!el) return;
  const st = await pushState();
  const msg = { on: 'Đã bật. Tin nhắn mới của người ấy sẽ hiện trên màn hình khoá điện thoại này.',
    off: 'Bật để nhận tin nhắn của người ấy ngay cả khi đã tắt app.',
    denied: 'Bạn đã chặn thông báo. Vào Cài đặt → Thông báo → Yêu ơi để bật lại.',
    'need-install': 'Trên iPhone, hãy thêm Yêu ơi vào màn hình chính (Safari → Chia sẻ → Thêm vào MH chính), mở app từ icon rồi bật tại đây.',
    unsupported: 'Trình duyệt này chưa hỗ trợ thông báo đẩy.' }[st];
  el.innerHTML = '<h3>Thông báo trên điện thoại</h3><p class="hint" style="margin:0 0 10px">' + msg + '</p>' + (st === 'off' ? '<button type="button" id="pushOn">Bật thông báo</button>' : st === 'on' ? '<button type="button" class="soft" id="pushTest">Gửi thử cho mình</button>' : '');
}
async function enablePush() {
  try {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') { toast('Chưa được cấp quyền thông báo'); renderPushCard(); return; }
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      const { data: k, error: ke } = await sb.functions.invoke('notify', { body: { action: 'key' } });
      if (ke || !k || !k.publicKey) throw new Error('Máy chủ thông báo chưa sẵn sàng');
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(k.publicKey) });
    }
    const j = sub.toJSON();
    const { error } = await sb.from('push_subs').upsert({ endpoint: j.endpoint, couple_id: couple.id, slot: me, p256dh: j.keys.p256dh, auth: j.keys.auth }, { onConflict: 'endpoint' });
    if (error) throw error;
    toast('Đã bật thông báo'); renderPushCard();
  } catch (e) { fail(e); }
}
function notifyPartner(noteId) { try { if (noteId) sb.functions.invoke('notify', { body: { note_id: noteId } }).catch(() => {}); } catch (e) {} }
document.addEventListener('click', e => {
  if (e.target.id === 'pushOn') enablePush();
  if (e.target.id === 'pushTest') navigator.serviceWorker.ready.then(r => r.showNotification('Yêu ơi', { body: 'Thông báo đang hoạt động ♥', icon: 'icons/icon-192.png' })).catch(() => toast('Không gửi thử được'));
});

/* ---------- tin nhắn mới: bật lên màn hình người kia ---------- */
const seenKey = () => 'yeu-seen-' + couple.id;
const lastSeen = () => +(ls.get(seenKey()) || 0);
const markSeen = () => { const mx = Math.max(0, ...notes.filter(n => n.slot !== me).map(n => +n.at || 0)); if (mx > lastSeen()) ls.set(seenKey(), String(mx)); updateBadge(); hidePop(); };
const unread = () => notes.filter(n => n.slot && n.slot !== me && (+n.at || 0) > lastSeen());
function updateBadge() { const n = location.hash === '#loi-nhan' ? 0 : unread().length; $('badge').hidden = !n; $('badge').textContent = n > 9 ? '9+' : n; }
let popShown = 0, popT, popActs = [];
// o = { key, slot, title, text, img, acts:[{label, soft, fn}] }
function popup(o) {
  if (!o || o.key === popShown) return; popShown = o.key;
  const t = new Date(+o.at || Date.now());
  $('popAv').innerHTML = avHtml(o.slot, true);
  $('popName').textContent = o.title;
  $('popTime').textContent = pad(t.getHours()) + ':' + pad(t.getMinutes()) + ' · ' + pad(t.getDate()) + '/' + pad(t.getMonth() + 1);
  $('popText').textContent = o.text || ''; $('popText').hidden = !o.text;
  $('popImg').hidden = !o.img; if (o.img) $('popImg').src = o.img;
  popActs = o.acts || [];
  $('popActs').innerHTML = popActs.map((a, i) => `<button type="button" class="mini${a.soft ? ' soft' : ''}" data-popact="${i}">${esc(a.label)}</button>`).join('');
  $('pop').classList.add('on');
  try { navigator.vibrate && navigator.vibrate([60, 40, 60]); } catch (e) {}
  clearTimeout(popT); popT = setTimeout(hidePop, 15000);
}
$('popActs').addEventListener('click', e => { const b = e.target.closest('[data-popact]'); if (!b) return; const a = popActs[+b.dataset.popact]; hidePop(); if (a && a.fn) a.fn(); });
function showPop(n) {
  if (!n) return;
  popup({ key: 'note' + n.at, at: n.at, slot: n.slot, title: nameOf(n.slot) + ' nhắn cho bạn', text: n.text, acts: [
    { label: 'Thả tim', soft: true, fn: heartNote },
    { label: 'Trả lời', fn: () => { location.hash = 'loi-nhan'; setTimeout(() => $('nText').focus(), 300); } }] });
}
function hidePop() { $('pop').classList.remove('on'); }
function checkNewNotes() {
  updateBadge();
  if (location.hash === '#loi-nhan' && !document.hidden) { markSeen(); return; }
  const u = unread(); if (u.length) showPop(u.sort((a, b) => b.at - a.at)[0]);
}
$('popX').addEventListener('click', () => { hidePop(); });
async function heartNote() {
  const { data, error } = await sb.from('notes').insert({ couple_id: couple.id, text: '♥ Thả tim cho tin nhắn của ' + nameOf(me === 'p1' ? 'p2' : 'p1'), slot: me, at: Date.now() }).select('id').single();
  if (error) fail(error); else { toast('Đã thả tim'); markSeen(); loadNotes(); notifyPartner(data && data.id); }
}
addEventListener('hashchange', () => { if (couple && location.hash === '#loi-nhan') { markSeen(); renderPushCard(); } else if (couple) updateBadge(); });

function renderNotes() {
  const list = [...notes].sort((a, b) => b.at - a.at);
  $('notes').innerHTML = list.length ? list.map(n => {
    const t = new Date(+n.at || 0), s = SLOTS.includes(n.slot) ? n.slot : null, mine = s === me;
    return `<div class="note${mine ? ' me' : ''}">${s ? petSvg(s) : ''}<div class="bub"><p>${esc(n.text)}</p><span class="meta">${esc(s ? nameOf(s) : '')} · ${pad(t.getHours())}:${pad(t.getMinutes())} ${pad(t.getDate())}/${pad(t.getMonth() + 1)}</span> <button class="x" type="button" data-delnote="${esc(n.id)}">Xoá</button></div></div>`;
  }).join('') : `<div class="emptybox">${art('dragon')}Chưa có lời nhắn nào.</div>`;
}
$('noteForm').addEventListener('submit', async e => {
  e.preventDefault(); const text = $('nText').value.trim(); if (!text) return;
  const { data, error } = await sb.from('notes').insert({ couple_id: couple.id, text: text.slice(0, 300), slot: me, at: Date.now() }).select('id').single();
  if (error) fail(error); else { $('nText').value = ''; toast('Đã gửi'); loadNotes(); notifyPartner(data && data.id); }
});

/* ---------- wheel ---------- */
const COLS = ['#f5c5c5','#faeaea','#e07a8b','#f8d9d9','#f9e1e1','#f0a5b2'];
let rot = 0, spinning = false, shownSpin = 0;
const items = () => { const a = Array.isArray(wheel?.items) ? wheel.items.map(x => String(x).slice(0, 30)).filter(Boolean).slice(0, 12) : []; return a.length >= 2 ? a : PRESETS['Ăn gì hôm nay']; };
function drawWheel() {
  const it = items(), n = it.length, seg = 360 / n, R = 188; let h = `<circle cx="200" cy="200" r="196" fill="#fff"/>`;
  it.forEach((t, i) => {
    const a0 = (i * seg - 90) * Math.PI / 180, a1 = ((i + 1) * seg - 90) * Math.PI / 180, mid = (i + .5) * seg - 90;
    let c = COLS[i % COLS.length]; if (i === n - 1 && n % COLS.length === 1) c = COLS[3];
    h += `<path d="M200 200 L${200 + R * Math.cos(a0)} ${200 + R * Math.sin(a0)} A${R} ${R} 0 ${seg > 180 ? 1 : 0} 1 ${200 + R * Math.cos(a1)} ${200 + R * Math.sin(a1)}Z" fill="${c}" stroke="#fff" stroke-width="3"/>`;
    const lab = t.length > 14 ? t.slice(0, 13) + '…' : t;
    h += `<text transform="rotate(${mid} 200 200)" x="${200 + R - 16}" y="205" text-anchor="end" font-size="${n > 8 ? 13 : 15}" font-weight="700" fill="${c === '#e07a8b' ? '#fff' : '#5a2e38'}" font-family="Be Vietnam Pro,sans-serif">${esc(lab)}</text>`;
  });
  for (let i = 0; i < n; i++) { const a = ((i * seg) - 90) * Math.PI / 180; h += `<circle cx="${200 + 192 * Math.cos(a)}" cy="${200 + 192 * Math.sin(a)}" r="4" fill="#e07a8b"/>`; }
  $('wheelG').innerHTML = h; $('wTitle').textContent = wheel?.title || 'Vòng quay';
}
function spinTo(idx, n) {
  const seg = 360 / n, target = 360 - (idx + .5) * seg + (Math.random() - .5) * seg * .6;
  rot = rot - (rot % 360) + 360 * 6 + target; spinning = true; $('spinBtn').disabled = true;
  $('wheelG').style.transform = `rotate(${rot}deg)`;
  return new Promise(r => setTimeout(() => { spinning = false; $('spinBtn').disabled = false; r(); }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 50 : 4300));
}
function showRes() {
  const l = wheel?.last; if (!l) { $('wRes').textContent = ''; $('wBy').textContent = ''; return; }
  const t = new Date(+l.at || 0); $('wRes').textContent = String(l.result || '');
  $('wBy').textContent = (SLOTS.includes(l.slot) ? nameOf(l.slot) + ' quay lúc ' : 'Lúc ') + pad(t.getHours()) + ':' + pad(t.getMinutes()) + ' ' + pad(t.getDate()) + '/' + pad(t.getMonth() + 1);
}
$('spinBtn').addEventListener('click', async () => {
  if (spinning) return; const it = items(), idx = Math.floor(Math.random() * it.length), at = Date.now();
  shownSpin = at; $('wRes').textContent = '…'; $('wBy').textContent = '';
  await spinTo(idx, it.length);
  const last = { result: it[idx], idx, n: it.length, slot: me, at };
  wheel = { ...(wheel || {}), last }; showRes();
  const { error } = await sb.from('wheel').upsert({ couple_id: couple.id, last, updated_at: new Date().toISOString() }, { onConflict: 'couple_id' });
  if (error) fail(error);
});
$('presets').innerHTML = Object.keys(PRESETS).map(k => `<button type="button" class="chip" data-preset="${esc(k)}">${esc(k)}</button>`).join('');
const fillWheelForm = () => { $('wName').value = wheel?.title || ''; $('wItems').value = items().join('\n'); };
$('wSave').addEventListener('click', async () => {
  const it = $('wItems').value.split('\n').map(s => s.trim().slice(0, 30)).filter(Boolean);
  if (it.length < 2 || it.length > 12) { $('wMsg').textContent = 'Cần từ 2 đến 12 lựa chọn.'; return; }
  $('wMsg').textContent = '';
  const row = { couple_id: couple.id, title: $('wName').value.trim().slice(0, 40) || 'Vòng quay', items: it, updated_at: new Date().toISOString() };
  const { error } = await sb.from('wheel').upsert(row, { onConflict: 'couple_id' });
  if (error) fail(error); else { wheel = { ...(wheel || {}), ...row }; drawWheel(); toast('Đã lưu vòng quay'); $('wSet').open = false; }
});

/* ---------- widget (Scriptable) ---------- */
let widgetTpl = '', linkToken = '';
async function loadLinkToken() { try { const { data } = await sb.rpc('my_link_token'); if (data) linkToken = data; } catch (e) {} }
fetch('widget-loader.js').then(r => r.ok ? r.text() : '').then(t => { widgetTpl = t; }).catch(() => {});
function widgetScript() {
  if (!widgetTpl || !couple?.code) return '';
  const { url, key } = getCfg();
  const pp = s => ({ name: prof[s]?.name || '', gender: genderOf(s), avatar: okPath(prof[s]?.avatar) || presetOf(s) ? prof[s].avatar : null });
  const fb = { start_date: couple.start_date || null, bg: okPath(couple.bg) ? couple.bg : null, p1: pp('p1'), p2: pp('p2') };
  const cfg = { url, key, code: couple.code, app: location.origin + location.pathname.replace(/[^/]*$/, ''), fallback: fb, me, link: linkToken || '' };
  return widgetTpl.replace('__CFG__', JSON.stringify(cfg, null, 2));
}
function widgetCard() {
  return `<div class="card"><h3>Widget màn hình iPhone</h3>
    <ol class="steps">
      <li>Cài app miễn phí <b>Scriptable</b> trên App Store.</li>
      <li>Bấm <b>Sao chép code widget</b> bên dưới. Chỉ cần dán một lần, sau này widget tự cập nhật.</li>
      <li>Mở Scriptable → nút <b>+</b> → dán code → bấm tên ở trên cùng, đổi thành <b>Yêu ơi</b> → <b>Done</b>.</li>
      <li>Ra màn hình chính, giữ một chỗ trống → <b>Sửa → Thêm tiện ích</b> → chọn <b>Scriptable</b> (cỡ nhỏ, vừa hoặc lớn) → <b>Thêm</b>.</li>
      <li>Giữ widget → <b>Sửa tiện ích</b> → Script: chọn <b>Yêu ơi</b>.</li>
    </ol>
    <button type="button" id="copyWidget">Sao chép code widget</button>
    <textarea id="widgetCode" rows="4" readonly hidden style="margin-top:10px;font-size:12px"></textarea></div>`;
}

/* ---------- profile ---------- */
let profDirty = false;
const ageOf = b => { if (!okDate(b)) return ''; const bd = parse(b), t = new Date(); let a = t.getFullYear() - bd.getFullYear(); if (t < new Date(t.getFullYear(), bd.getMonth(), bd.getDate())) a--; return a + ' tuổi · sinh ' + fmt(b); };
function renderProf() {
  $('welcome').textContent = 'Chào ' + nameOf(me) + '! Bạn chỉ sửa được hồ sơ của mình. Mọi thay đổi người ấy thấy ngay.';
  if (profDirty && document.activeElement && document.activeElement.closest('[data-prof]')) return;
  const p = prof[me] || {}, b = okDate(p.birthday) ? p.birthday : '', g = genderOf(me), o = me === 'p1' ? 'p2' : 'p1', po = prof[o];
  const partner = po
    ? `<div class="card pc ro"><div class="av">${avHtml(o)}</div><h3>${esc(nameOf(o))}</h3><div class="hint">${esc(ageOf(po.birthday) || 'Người ấy chưa nhập ngày sinh')}</div><div class="hint">Chỉ người ấy mới sửa được hồ sơ này</div></div>`
    : `<div class="card pc"><svg viewBox="0 0 120 110" style="width:90px;height:82px"><use href="#${g === 'nam' ? 'cat' : 'capy'}"/></svg><h3>Chờ người ấy kết nối</h3><p class="hint">Gửi mã này cho người ấy. Người ấy mở app, chọn "Nhập mã của người ấy".</p><div class="code">${esc(couple.code)}</div><button type="button" class="soft" data-copy="${esc(couple.code)}">Sao chép mã</button></div>`;
  $('prof').innerHTML = `<div class="card pc me"><div class="av">${avHtml(me)}</div>
      <h3>${esc(nameOf(me))} <span class="tag">Bạn</span></h3><div class="hint" style="margin-bottom:10px">${esc(ageOf(b))}</div>
      <div class="acts"><label class="lbl">Tải ảnh của bạn<input type="file" accept="image/*" data-avin class="fx"></label></div>
      <div class="hint">Hoặc chọn avatar có sẵn</div>
      <div class="presetrow">${AV_PRESETS.map(([k, l]) => `<button type="button" data-preset-av="${k}" class="${pet(me) === k && !imgUrl(prof[me]?.avatar) ? 'on' : ''}" aria-label="${l}" title="${l}">${art(k, '', true)}</button>`).join('')}</div>
      <form data-prof="1">
        <label>Tên<input name="name" maxlength="30" required value="${esc(p.name || '')}"></label>
        <label>Ngày tháng năm sinh<input type="date" name="birthday" max="${todayStr()}" value="${esc(b)}"></label>
        <label>Giới tính<div class="seg"><button type="button" class="chip${g === 'nam' ? ' on' : ''}" data-g="nam">Nam</button><button type="button" class="chip${g === 'nu' ? ' on' : ''}" data-g="nu">Nữ</button></div></label>
        <input type="hidden" name="gender" value="${g}">
        <button type="submit">Lưu hồ sơ</button></form></div>
    ${partner}
    <div class="card"><h3>Mã cặp đôi & khôi phục</h3>
      <p class="hint">Mã cặp đôi: <b>${esc(couple.code)}</b>. Nếu đổi máy hoặc xoá app, dùng mã cặp đôi và <b>mã khôi phục</b> của bạn để lấy lại hồ sơ. Đừng gửi mã khôi phục cho ai.</p>
      <button type="button" class="soft" id="showKey">Xem mã khôi phục của tôi</button> <b id="keyOut" class="code sm"></b></div>
    ${widgetCard()}`;
  profDirty = false;
}
document.addEventListener('input', e => { if (e.target.closest('[data-prof]')) profDirty = true; });
document.addEventListener('submit', async e => {
  const f = e.target.closest('[data-prof]'); if (!f) return; e.preventDefault();
  const el = f.elements, name = el.name.value.trim().slice(0, 30), birthday = el.birthday.value, gender = el.gender.value === 'nu' ? 'nu' : 'nam';
  if (!name) return; profDirty = false;
  const row = { name, birthday: okDate(birthday) ? birthday : null, gender, updated_at: new Date().toISOString() };
  const { error } = await sb.from('members').update(row).eq('couple_id', couple.id).eq('slot', me);
  if (error) fail(error); else { prof[me] = { ...prof[me], ...row }; renderAll(); toast('Đã lưu hồ sơ'); }
});

/* ---------- start date ---------- */
function openDate() { $('fStart').max = todayStr(); $('fStart').value = okDate(couple?.start_date) ? couple.start_date : ''; $('startMsg').textContent = ''; try { $('dateDlg').showModal(); } catch (x) { $('dateDlg').setAttribute('open', ''); } }
$('calBtn').addEventListener('click', openDate); $('sinceBtn').addEventListener('click', openDate);
$('dateCancel').addEventListener('click', () => $('dateDlg').close());
$('dateForm').addEventListener('submit', async e => {
  e.preventDefault(); const v = $('fStart').value;
  if (!okDate(v) || v > todayStr()) { $('startMsg').textContent = 'Chọn một ngày không ở tương lai nhé.'; return; }
  const { error } = await sb.from('couples').update({ start_date: v }).eq('id', couple.id);
  if (error) { $('startMsg').textContent = errText(error); return; }
  couple.start_date = v; $('dateDlg').close(); renderAll(); toast('Đã lưu ngày bắt đầu yêu');
});

/* ---------- clicks ---------- */
document.addEventListener('click', async e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.mood) { moodPick = t.dataset.mood; $('moodTxt').value = ''; renderMoodSheet(); return; }
  if (t.dataset.g) { const f = t.closest('form'); f.elements.gender.value = t.dataset.g; f.querySelectorAll('[data-g]').forEach(b => b.classList.toggle('on', b === t)); profDirty = true; return; }
  if (t.dataset.unpick) { const i = +t.dataset.unpick; URL.revokeObjectURL(picked[i].url); picked.splice(i, 1); renderPick(); return; }
  if (t.dataset.preset) { const k = t.dataset.preset; $('wName').value = k; $('wItems').value = PRESETS[k].join('\n'); return; }
  if (t.dataset.copy) { try { await navigator.clipboard.writeText(t.dataset.copy); toast('Đã sao chép mã'); } catch (x) { toast('Mã: ' + t.dataset.copy); } return; }
  if (t.dataset.presetAv) {
    const v = 'preset:' + t.dataset.presetAv, old = prof[me]?.avatar;
    const { error } = await sb.from('members').update({ avatar: v, updated_at: new Date().toISOString() }).eq('couple_id', couple.id).eq('slot', me);
    if (error) { fail(error); return; }
    prof[me] = { ...prof[me], avatar: v }; renderAll(); toast('Đã đổi avatar'); dropImg(old); return;
  }
  if (t.id === 'copyWidget') {
    if (!linkToken) { loadLinkToken(); toast('Đang chuẩn bị mã liên kết, bấm lại sau giây lát'); return; }
    const code = widgetScript(); if (!code) { toast('Đang tải mẫu widget, thử lại sau giây lát'); return; }
    try { await navigator.clipboard.writeText(code); toast('Đã sao chép code widget'); }
    catch (x) { const ta = $('widgetCode'); ta.hidden = false; ta.value = code; ta.focus(); ta.select(); toast('Hãy bấm giữ ô code → Chọn tất cả → Sao chép'); }
    return;
  }
  if (t.id === 'showKey') { const { data, error } = await sb.rpc('my_recovery'); if (error) fail(error); else $('keyOut').textContent = data || ''; return; }
  if (t.dataset.lb) { const m = mems.find(x => x.id === t.dataset.lb); lbList = (m?.photos || []).filter(okPath); lbI = +t.dataset.i; if (lbList.length) { showLb(); try { $('lb').showModal(); } catch (x) {} } return; }
  if (t.dataset.delsd) {
    if (t.dataset.sure !== '1') { t.dataset.sure = '1'; t.textContent = 'Bấm lần nữa'; setTimeout(() => { t.dataset.sure = ''; t.textContent = 'Xoá'; }, 4000); return; }
    t.disabled = true; const { error } = await sb.from('special_days').delete().eq('id', t.dataset.delsd);
    if (error) { t.disabled = false; fail(error); } else { sdays = sdays.filter(x => x.id !== t.dataset.delsd); renderSpecial(); toast('Đã xoá ngày đặc biệt'); } return;
  }
  if (t.dataset.delnote) { t.disabled = true; const { error } = await sb.from('notes').delete().eq('id', t.dataset.delnote); if (error) { t.disabled = false; fail(error); } else { notes = notes.filter(n => n.id !== t.dataset.delnote); renderNotes(); } return; }
  if (t.dataset.delmem) {
    const m = mems.find(x => x.id === t.dataset.delmem); if (!m) return;
    if (t.dataset.sure !== '1') { t.dataset.sure = '1'; t.textContent = 'Bấm lần nữa để xoá'; setTimeout(() => { t.dataset.sure = ''; t.textContent = 'Xoá'; }, 4000); return; }
    t.disabled = true; const { error } = await sb.from('memories').delete().eq('id', m.id);
    if (error) { t.disabled = false; fail(error); return; }
    mems = mems.filter(x => x.id !== m.id); renderMem(); toast('Đã xoá kỷ niệm');
    (m.photos || []).forEach(dropImg);
  }
});

function renderAll() { if (!couple) return; tick(); renderHero(); renderSpecial(); renderMood(); renderMem(); renderNotes(); renderProf(); showRes(); runMods('render'); }

/* ---------- data loading ---------- */
async function loadCouple() { const { data, error } = await sb.from('couples').select('id,code,start_date,bg').eq('id', couple.id).single(); if (!error && data) { couple = data; renderAll(); } }
async function loadMembers() {
  const { data, error } = await sb.from('members').select('slot,user_id,name,birthday,gender,avatar').eq('couple_id', couple.id);
  if (error) return; prof = {}; data.forEach(r => { prof[r.slot] = r; });
  const mine = data.find(r => r.user_id === uid);
  if (mine) me = mine.slot;
  else { const { data: m } = await sb.rpc('my_membership'); if (!m || m.couple_id !== couple.id) { leaveLocal('Máy này đã không còn kết nối với cặp đôi'); return; } me = m.slot; }
  renderAll(); drawWheel();
}
async function loadMoods() { const { data } = await sb.from('moods').select('slot,date,mood,at').eq('couple_id', couple.id).order('at', { ascending: false }).limit(40); if (data) { moods = data; renderMood(); } }
async function loadMems() { const { data } = await sb.from('memories').select('id,date,title,note,photos,slot,at').eq('couple_id', couple.id).order('date', { ascending: false }).limit(500); if (data) { mems = data; renderMem(); } }
async function loadNotes() { const { data } = await sb.from('notes').select('id,text,slot,at').eq('couple_id', couple.id).order('at', { ascending: false }).limit(100); if (data) { notes = data; renderNotes(); checkNewNotes(); } }
async function loadWheel(animate) {
  const { data } = await sb.from('wheel').select('title,items,last').eq('couple_id', couple.id).maybeSingle();
  const prevItems = items().join('|'); const l = data?.last;
  wheel = data || null; drawWheel();
  if (document.activeElement !== $('wItems') && document.activeElement !== $('wName')) fillWheelForm();
  if (animate && l && l.at !== shownSpin && !spinning && l.slot !== me && Number.isInteger(l.idx) && l.n === items().length && prevItems === items().join('|')) {
    shownSpin = l.at; $('wRes').textContent = '…'; $('wBy').textContent = ''; await spinTo(l.idx, l.n);
  }
  if (!spinning) showRes();
}
async function loadDays() { const { data } = await sb.from('special_days').select('id,title,date,yearly,remind,slot,at').eq('couple_id', couple.id).limit(200); if (data) { sdays = data; renderSpecial(); } }
/* Các tính năng thêm cần bảng mới (setup.sql). Khi Supabase chưa có bảng thì tạm ẩn, tính năng cũ vẫn chạy bình thường. */
const missingTable = e => !!e && (e.code === 'PGRST205' || e.code === '42P01' || /does not exist|could not find the table/i.test(e.message || ''));
async function checkFx() {
  if (fxReady) return;
  try {
    const { error } = await sb.from('activity').select('id').eq('couple_id', couple.id).limit(1);
    if (!error) fxReady = true; else if (missingTable(error)) fxReady = false;
  } catch (e) { console.warn(e); }
  document.body.classList.toggle('fxoff', fxReady === false);
}
async function loadMods() {
  const was = fxReady;
  await checkFx();
  if (fxReady === false) return;
  if (was === false && fxReady) route();
  await Promise.all(MODS().filter(m => m.load).map(m => m.load().catch(e => console.warn(e))));
  if (fxReady && chan && !chanX) subscribeX();
}
async function loadAll() { await Promise.all([loadCouple(), loadMembers(), loadMoods(), loadMems(), loadNotes(), loadWheel(false), loadDays(), loadMods()]); }

let chan = null;
function subscribe() {
  if (chan) sb.removeChannel(chan);
  subscribeX();
  const on = (table, fn) => chan.on('postgres_changes', { event: '*', schema: 'public', table }, fn);
  chan = sb.channel('yeu-' + couple.id);
  on('couples', () => loadCouple()); on('members', () => loadMembers()); on('moods', () => loadMoods());
  on('memories', () => loadMems()); on('notes', () => loadNotes()); on('wheel', () => loadWheel(true)); on('special_days', () => loadDays());
  chan.subscribe(st => {
    if (st === 'SUBSCRIBED') setSync(true, 'Đã đồng bộ');
    else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' || st === 'CLOSED') setSync(false, navigator.onLine ? 'Đang kết nối lại…' : 'Offline');
  });
}
// Kênh riêng cho bảng của tính năng thêm: nếu kênh này lỗi thì kênh chính vẫn đồng bộ bình thường
let chanX = null;
function subscribeX() {
  if (chanX) sb.removeChannel(chanX);
  chanX = null;
  if (!fxReady || !couple) return;
  chanX = sb.channel('yeu-x-' + couple.id);
  MODS().forEach(m => Object.entries(m.tables || {}).forEach(([t, fn]) => chanX.on('postgres_changes', { event: '*', schema: 'public', table: t }, p => fn(p))));
  chanX.subscribe();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && couple) loadAll(); });
addEventListener('online', () => { if (couple) { loadAll(); subscribe(); } });
addEventListener('offline', () => setSync(false, 'Offline'));

/* ---------- join / create ---------- */
function leaveLocal(msg) { runMods('reset'); couple = null; me = null; if (chan) { sb.removeChannel(chan); chan = null; } if (chanX) { sb.removeChannel(chanX); chanX = null; } fxReady = null; document.body.classList.remove('fxoff'); screen('join'); if (msg) toast(msg); }
async function afterJoin() {
  // Mở từ widget (?link=…): gắn máy/trình duyệt này vào đúng hồ sơ, không phải ghép cặp lại
  const link = new URLSearchParams(location.search).get('link');
  if (link) {
    history.replaceState(null, '', location.pathname + location.hash);
    const r = await sb.rpc('link_device', { p_token: link });
    if (r.error) toast(errText(r.error));
  }
  const { data, error } = await sb.rpc('my_membership');
  if (error) { screen('load'); $('loadMsg').textContent = errText(error); $('retry').hidden = false; return; }
  if (!data) { screen('join'); return; }
  me = data.slot; couple = { id: data.couple_id };
  screen('app'); setSync(false, 'Đang tải…');
  await loadAll(); subscribe();
  if (!okDate(couple.start_date) && me === 'p1') openDate();
  renderPushCard(); loadLinkToken();
}
async function rpc(fn, args, btn) {
  if (busy) return null; busy = true; if (btn) btn.disabled = true;
  const { data, error } = await sb.rpc(fn, args);
  busy = false; if (btn) btn.disabled = false;
  if (error) { fail(error); return null; }
  return data ?? 'ok';
}
$('createForm').addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, name = f.elements.name.value.trim(); if (!name) return;
  const r = await rpc('create_couple', { p_name: name, p_gender: f.elements.gender.value }, f.querySelector('[type=submit]'));
  if (r) { toast('Đã tạo! Gửi mã ' + r + ' cho người ấy'); location.hash = 'ca-nhan'; afterJoin(); }
});
$('joinForm').addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, code = f.elements.code.value.trim(), name = f.elements.name.value.trim(); if (!code || !name) return;
  const r = await rpc('join_couple', { p_code: code, p_name: name, p_gender: f.elements.gender.value }, f.querySelector('[type=submit]'));
  if (r) { toast('Đã kết nối với người ấy'); location.hash = 'dem-ngay'; afterJoin(); }
});
$('recForm').addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target;
  const r = await rpc('rejoin_couple', { p_code: f.elements.code.value.trim(), p_key: f.elements.key.value.trim() }, f.querySelector('[type=submit]'));
  if (r) { toast('Đã khôi phục hồ sơ'); location.hash = 'dem-ngay'; afterJoin(); }
});

/* ---------- ngữ cảnh cho các tính năng thêm (fx-*.js) ---------- */
Object.defineProperties(YO, Object.getOwnPropertyDescriptors({
  get sb() { return sb; }, get couple() { return couple; }, get me() { return me; }, get prof() { return prof; },
  get other() { return me === 'p1' ? 'p2' : 'p1'; }, get specials() { return specials(); }, get moods() { return moods; },
  $, esc, pad, ds, todayStr, fmt, parse, okDate, okPath, toast, fail, errText, ago, nameOf, genderOf, avHtml, petSvg, pet, art, imgUrl,
  upImg, dropImg, rid, ls, popup, hidePop, logAct, moodHtml, moodKey, MOOD_COL, remindText, renderAll, renderHero,
  openLb: list => { lbList = list.filter(okPath); lbI = 0; if (lbList.length) { showLb(); try { $('lb').showModal(); } catch (x) {} } },
  dialog: id => { try { $(id).showModal(); } catch (x) { $(id).setAttribute('open', ''); } }
}));

/* ---------- setup (Supabase URL/key) ---------- */
function getCfg() {
  const c = window.YEU_CONFIG || {};
  return { url: (c.url || ls.get('yeu-url') || '').trim(), key: (c.anonKey || ls.get('yeu-key') || '').trim() };
}
$('setupForm').addEventListener('submit', e => {
  e.preventDefault(); const url = $('sUrl').value.trim().replace(/\/+$/, ''), key = $('sKey').value.trim();
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)) { $('setupMsg').textContent = 'URL có dạng https://xxxx.supabase.co'; return; }
  if (key.length < 30) { $('setupMsg').textContent = 'Anon key chưa đúng'; return; }
  ls.set('yeu-url', url); ls.set('yeu-key', key); start();
});

/* ---------- start ---------- */
$('mDate').max = todayStr(); $('mDate').value = todayStr();
renderPick();
let lastDay = todayStr();
setInterval(() => { if (!couple) return; tick(); if (todayStr() !== lastDay) { lastDay = todayStr(); renderAll(); } }, 1000);

async function start() {
  const { url, key } = getCfg();
  if (!url || !key) { screen('setup'); return; }
  if (!window.supabase?.createClient) { screen('load'); $('loadMsg').textContent = 'Không tải được thư viện. Kiểm tra mạng rồi mở lại app.'; return; }
  screen('load'); $('retry').hidden = true; $('loadMsg').textContent = 'Đang mở…';
  if (!sb) sb = window.supabase.createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'yeu-oi-auth' } });
  let { data: { session } } = await sb.auth.getSession();
  if (!session) {
    const { data, error } = await sb.auth.signInAnonymously();
    if (error) { $('loadMsg').textContent = errText(error); $('retry').hidden = false; return; }
    session = data.session;
  }
  uid = session.user.id;
  await afterJoin();
}
$('retry').addEventListener('click', start);
$('resetCfg').addEventListener('click', () => { ls.del('yeu-url'); ls.del('yeu-key'); location.reload(); });
start();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  // Có bản mới: service worker mới tự kích hoạt, trang tải lại 1 lần để dùng giao diện mới ngay
  let reloaded = false;
  const hadCtrl = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadCtrl && !reloaded) { reloaded = true; location.reload(); } });
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(reg => {
    reg.update().catch(() => {});
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});
}
})();

// chặn zoom: pinch & double-tap (iOS bỏ qua user-scalable)
['gesturestart','gesturechange','gestureend'].forEach(ev=>document.addEventListener(ev,e=>e.preventDefault()));
let lastTouchEnd = 0;
document.addEventListener('touchend',e=>{ const t=Date.now(); if(t-lastTouchEnd<350 && !e.target.closest('input,textarea,select')) e.preventDefault(); lastTouchEnd=t; },{passive:false});
document.addEventListener('touchmove',e=>{ if(e.touches && e.touches.length>1) e.preventDefault(); },{passive:false});
