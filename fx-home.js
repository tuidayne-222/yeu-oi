/* Yêu ơi – Nhà mình: "Nhớ quá", nhớ nhau cùng lúc, chuông hoạt động, Khoảnh khắc (ảnh + chữ).
   Nạp TRƯỚC app.js; app.js cấp ngữ cảnh qua window.YO (sb, couple, me, nameOf, toast…). */
(() => {
'use strict';
const Y = (window.YO = window.YO || { mods: [] });
const $ = id => document.getElementById(id);
const KINDS_POP = ['miss', 'mood', 'moment', 'errand', 'wish', 'game'];
let acts = [], moms = [], missBusy = 0, momFile = null, momUrl = '', replyTo = null;
const other = () => Y.other;
const mine = r => r.slot === Y.me;
const key = k => 'yeu-' + k + '-' + Y.couple.id;

/* ---------- giao diện (CSS + HTML) ---------- */
document.head.insertAdjacentHTML('beforeend', `<style>
.misscard{display:flex;gap:12px;align-items:center;background:linear-gradient(135deg,#fff,#fde4ea);border-radius:26px;padding:14px;margin-bottom:14px;box-shadow:0 6px 20px #e07a8b26;border:2px solid #fff;position:relative}
.misscard .mav{width:64px;height:64px;flex:none;border-radius:50%;overflow:hidden;background:var(--p2);border:3px solid #fff;box-shadow:0 3px 8px #c9546833}
.misscard .mav img,.misscard .mav svg{width:100%;height:100%;object-fit:cover;display:block}
.misscard b{display:block;font-family:"Baloo 2",sans-serif;font-size:20px;line-height:1.15}.misscard .acts{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap}
.misscard .acts button{min-height:40px;padding:0 16px}.misscard .x2{position:absolute;top:8px;right:8px;width:30px;height:30px;min-height:0;padding:0;border-radius:50%;background:#fff;color:var(--soft);box-shadow:none;font-size:14px}
.tiles{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px}
.tile{position:relative;display:flex;flex-direction:column;justify-content:space-between;min-height:150px;border-radius:24px;padding:14px;color:var(--ink);text-decoration:none;background:var(--white);box-shadow:0 6px 18px #e07a8b1f;overflow:hidden;border:2px solid #fff;text-align:left;font-weight:400;cursor:pointer}
button.tile{box-shadow:0 6px 18px #e07a8b1f}button.tile:active{transform:scale(.98);box-shadow:0 4px 12px #e07a8b1f}
.tile h4{margin:0;font-family:"Baloo 2",sans-serif;font-size:19px;line-height:1.15;color:inherit}.tile .meta{display:block;line-height:1.3}
.tile .big2{font-family:"Baloo 2",sans-serif;font-size:38px;font-weight:800;line-height:1;color:var(--deeper)}.tile .big2 small{font-size:16px;margin-left:4px}
.tile .tag2{position:absolute;top:12px;right:12px;font-size:12px;font-weight:700;border-radius:99px;padding:2px 10px;background:#fff;color:var(--deeper)}
.tile.miss{background:linear-gradient(160deg,#fff,#fbd3dc);align-items:center;text-align:center;justify-content:center;gap:6px}
.tile.miss .hb2{width:64px;height:64px;border-radius:50%;background:var(--deep);display:grid;place-items:center;box-shadow:0 5px 0 var(--deeper),0 0 0 6px #fff9}
.tile.miss .hb2 svg{width:32px;height:32px;fill:#fff}.tile.miss.pulse .hb2{animation:pulse .6s}
@keyframes pulse{40%{transform:scale(1.18)}}
.tile.photo{padding:0;background:#f5c5c5}.tile.photo img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.tile.photo .chip3{position:absolute;left:10px;bottom:10px;right:10px;background:#fffe;border-radius:99px;padding:3px 10px;font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tile.photo.empty{background:linear-gradient(160deg,#fff,#f9e1e1);align-items:center;justify-content:center;text-align:center;padding:14px}
.tile .ico{width:40px;height:40px;border-radius:14px;background:#fff;display:grid;place-items:center;box-shadow:0 2px 0 #0000000d}
.tile .ico svg{width:24px;height:24px;fill:none;stroke:var(--deeper);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.tile.day{background:linear-gradient(160deg,#fff,#e9e1fb)}.tile.day .big2{color:#7a55c4}
/* cùng lúc */
#togDlg{border:0;padding:0;width:100vw;height:100vh;max-width:100vw;max-height:100vh;margin:0;background:transparent}
#togDlg::backdrop{background:#2a1838}
.tog{position:relative;width:100%;height:100%;overflow:hidden;background:linear-gradient(180deg,#2b2152 0%,#5b3b7a 45%,#c9708e 85%,#f3a7b6 100%);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:calc(30px + env(safe-area-inset-top)) 22px calc(30px + env(safe-area-inset-bottom));text-align:center}
.tog .st2{position:absolute;border-radius:50%;background:#fff;animation:tw 2.4s infinite}
@keyframes tw{50%{opacity:.25}}
.tog .moon{position:absolute;top:calc(40px + env(safe-area-inset-top));right:34px;width:54px;height:54px}
.tog .ff{position:absolute;width:6px;height:6px;border-radius:50%;background:#ffe27a;box-shadow:0 0 10px 3px #ffe27a99;animation:ff 5s ease-in-out infinite}
@keyframes ff{50%{transform:translate(14px,-22px);opacity:.4}}
.tog .duo2{display:flex;align-items:flex-end;justify-content:center;gap:0;margin:10px 0 6px}
.tog .duo2 img,.tog .duo2 svg{width:min(38vw,170px);height:min(38vw,170px);object-fit:contain;filter:drop-shadow(0 8px 14px #0005)}
.tog .duo2 .h3{width:44px;height:44px;fill:#ff8fa8;align-self:center;margin:0 -10px;animation:beat 1.2s infinite;filter:drop-shadow(0 0 12px #ff8fa8)}
.tog h2{color:#fff;font-size:30px;margin:8px 0}.tog p{margin:0 0 22px;opacity:.92;max-width:340px}
.tog .gbtn{display:inline-flex;align-items:center;gap:8px;min-height:52px;padding:0 24px;border-radius:99px;background:#ffe27a;color:#5a2e38;font-weight:700;box-shadow:0 5px 0 #d6a93a;cursor:pointer;margin:0}
.tog .gbtn svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2}
.tog .later{background:none;box-shadow:none;color:#fff;text-decoration:underline;margin-top:10px}
.tog .xx{position:absolute;top:calc(14px + env(safe-area-inset-top));left:14px;width:40px;height:40px;padding:0;min-height:0;border-radius:50%;background:#fff3;box-shadow:none;font-size:18px}
/* chuông */
.actl{list-style:none;margin:0;padding:0}.actl li{display:flex;gap:10px;align-items:center;padding:10px 0;border-bottom:1px dashed var(--p4)}
.actl li.new{background:linear-gradient(90deg,#fde4ea,transparent);border-radius:12px}
.actl .av3{width:40px;height:40px;border-radius:50%;overflow:hidden;flex:none;background:var(--p2)}.actl .av3 img,.actl .av3 svg{width:100%;height:100%;object-fit:cover}
.actl b{display:block;font-size:15px;line-height:1.3}.actl a{color:inherit;text-decoration:none;display:flex;gap:10px;align-items:center;flex:1;min-width:0}
/* khoảnh khắc */
.mombtns{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.bigbtn{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:96px;border-radius:22px;background:var(--deep);color:#fff;font-weight:700;cursor:pointer;margin:0;box-shadow:0 4px 0 var(--deeper)}
.bigbtn.soft{background:var(--p1);color:var(--deeper);box-shadow:0 4px 0 var(--p4)}
.bigbtn svg{width:30px;height:30px;fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
#momForm img{width:100%;max-height:60vh;object-fit:contain;border-radius:20px;background:var(--p1);display:block;margin-bottom:10px}
#momForm .acts{display:flex;gap:10px;margin-top:10px}#momForm .acts button{flex:1}
.rbar{display:flex;align-items:center;gap:10px;background:var(--p1);border-radius:16px;padding:8px 10px;margin-bottom:10px;font-size:14px;font-weight:600}
.rbar img{width:42px;height:42px;border-radius:10px;object-fit:cover}.rbar button{margin-left:auto}
.mom{padding:12px}.mom .mhd{display:flex;align-items:center;gap:10px;margin-bottom:10px}
.mom .mhd .av3{width:40px;height:40px;border-radius:50%;overflow:hidden;flex:none;background:var(--p2)}.mom .mhd .av3 img,.mom .mhd .av3 svg{width:100%;height:100%;object-fit:cover}
.mom .mhd b{display:block;line-height:1.2}.mom .mhd .x{margin-left:auto}
.mom .mph{display:block;width:100%;padding:0;border-radius:20px;overflow:hidden;background:var(--p2);min-height:0;box-shadow:none}
.mom .mph img{width:100%;max-height:70vh;object-fit:cover;display:block}
.mom p{margin:10px 4px 0;font-size:17px;white-space:pre-wrap;overflow-wrap:anywhere}
.mom .rto{display:inline-flex;align-items:center;gap:8px;font-size:13px;color:var(--soft);background:var(--p1);border-radius:99px;padding:3px 12px 3px 3px;margin-bottom:8px}
.mom .rto img{width:28px;height:28px;border-radius:50%;object-fit:cover}
.mom .macts{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;align-items:center}
.hbtn svg{width:18px;height:18px;fill:currentColor;vertical-align:-3px;margin-right:4px}.hbtn.on{background:var(--deep);color:#fff;border-color:var(--deep)}
.likedby{display:inline-flex;align-items:center;gap:6px;font-size:14px;font-weight:600;color:var(--deeper)}.likedby svg{width:18px;height:18px;fill:var(--deep)}
.backl{display:inline-flex;align-items:center;gap:4px;color:var(--deeper);font-weight:700;text-decoration:none;min-height:40px;margin-bottom:4px}
.backl svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
</style>`);

const CAM = '<svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
const PIC = '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="15" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/></svg>';
const HRT = '<svg viewBox="0 0 24 24"><use href="#hrt"/></svg>';
document.querySelector('main').insertAdjacentHTML('beforeend', `
<section class="page" id="p-khoanh-khac">
  <h2>Khoảnh khắc</h2>
  <div class="card">
    <div id="momReply"></div>
    <div class="mombtns" id="momBtns">
      <label class="bigbtn">${CAM}Chụp ảnh<input type="file" accept="image/*" capture="environment" id="momCam" class="fx"></label>
      <label class="bigbtn soft">${PIC}Chọn ảnh<input type="file" accept="image/*" id="momPick" class="fx"></label>
    </div>
    <form id="momForm" hidden><img id="momPrev" alt="Ảnh sắp gửi"><input id="momCap" maxlength="200" placeholder="Viết vài chữ cho người ấy…">
      <div class="acts"><button type="button" class="soft" id="momCancel">Bỏ</button><button type="submit" id="momSend">Gửi</button></div></form>
  </div>
  <div id="momFeed"></div>
</section>`);
document.body.insertAdjacentHTML('beforeend', `
<dialog id="togDlg"><div class="tog" id="togBox"></div></dialog>
<dialog class="dlg" id="bellDlg"><button type="button" class="dlgx" id="bellX" aria-label="Đóng">✕</button><h2>Hoạt động</h2><ul class="actl" id="actList"></ul></dialog>`);

/* ---------- hoạt động ---------- */
const kindText = a => {
  const n = Y.nameOf(a.slot), you = mine(a);
  switch (a.kind) {
    case 'miss': return you ? 'Bạn đã gửi "Nhớ quá"' : n + ' đang nhớ bạn';
    case 'mood': return (you ? 'Bạn' : n) + ' gửi tâm trạng: ' + Y.moodHtml(a.text).replace(/<[^>]+>/g, '');
    case 'moment': return (you ? 'Bạn' : n) + ' gửi một khoảnh khắc';
    case 'errand': return (you ? 'Bạn nhờ ' + Y.nameOf(other()) : n + ' nhờ bạn') + ' mua: ' + a.text;
    case 'wish': return (you ? 'Bạn' : n) + ' thêm điều muốn làm: ' + a.text;
    case 'game': return (you ? 'Bạn mời ' + Y.nameOf(other()) : n + ' mời bạn') + ' chơi ' + a.text;
  }
  return '';
};
const actLink = a => ({ miss: '#dem-ngay', mood: '#dem-ngay', moment: '#khoanh-khac', errand: '#nho-mua', wish: '#muon-lam', game: a.ref ? '#game:' + a.ref : '#cung-nhau' })[a.kind] || '#dem-ngay';
const feed = () => acts.filter(a => KINDS_POP.includes(a.kind));

async function loadActs() {
  if (!Y.couple) return;
  const { data, error } = await Y.sb.from('activity').select('id,slot,kind,text,ref,at').eq('couple_id', Y.couple.id).order('at', { ascending: false }).limit(80);
  if (error || !data) return;
  acts = data; renderHome(); badges(); popNew(); checkTogether();
}
function badges() {
  if (!Y.couple || !Y.me) return;
  const seen = +(Y.ls.get(key('bell')) || 0), n = feed().filter(a => !mine(a) && a.at > seen).length;
  $('bellBadge').hidden = !n; $('bellBadge').textContent = n > 9 ? '9+' : n;
  const ms = +(Y.ls.get(key('mom')) || 0), nm = location.hash === '#khoanh-khac' ? 0 : moms.filter(m => !mine(m) && m.at > ms).length;
  $('badgeMom').hidden = !nm; $('badgeMom').textContent = nm > 9 ? '9+' : nm;
}
function popNew() {
  if (!Y.couple || !Y.me) return;
  const k = key('pop'); let last = +(Y.ls.get(k) || 0);
  if (!last) { last = Date.now() - 6 * 36e5; Y.ls.set(k, String(last)); }
  const fresh = feed().filter(a => !mine(a) && a.at > last);
  if (!fresh.length || document.hidden) return;
  const a = fresh[0]; Y.ls.set(k, String(a.at));
  if (a.kind === 'game' && location.hash === '#game:' + a.ref) return;
  const n = Y.nameOf(a.slot), base = { key: 'act' + a.id, at: a.at, slot: a.slot };
  const go = h => () => { location.hash = h; };
  if (a.kind === 'miss') Y.popup({ ...base, title: n + ' đang nhớ bạn', text: a.text === 'back' ? 'Nhớ lại bạn nè ♥' : '', acts: [{ label: 'Đã thấy', soft: true, fn: () => seenMiss(a) }, { label: 'Nhớ lại', fn: () => sendMiss(true) }] });
  else if (a.kind === 'mood') Y.popup({ ...base, title: n + ' vừa gửi tâm trạng', text: a.text, acts: [{ label: 'Xem', fn: go('dem-ngay') }] });
  else if (a.kind === 'moment') { const m = moms.find(x => x.id === a.ref); Y.popup({ ...base, title: n + ' gửi một khoảnh khắc', text: m ? m.caption : '', img: m ? Y.imgUrl(m.photo) : '', acts: [{ label: 'Thả tim', soft: true, fn: () => m && heart(m.id, true) }, { label: 'Trả lời bằng ảnh', fn: () => { location.hash = 'khoanh-khac'; if (m) setReply(m.id); } }] }); }
  else if (a.kind === 'errand') Y.popup({ ...base, title: n + ' nhờ bạn mua', text: a.text, acts: [{ label: 'Xem', fn: go('nho-mua') }] });
  else if (a.kind === 'wish') Y.popup({ ...base, title: n + ' thêm một điều muốn làm', text: a.text, acts: [{ label: 'Xem', fn: go('muon-lam') }] });
  else if (a.kind === 'game') Y.popup({ ...base, title: n + ' mời bạn chơi ' + a.text, text: '', acts: [{ label: 'Để sau', soft: true }, { label: 'Vào ván', fn: go('game:' + a.ref) }] });
}
function openBell() {
  const seen = +(Y.ls.get(key('bell')) || 0), list = feed().slice(0, 40);
  $('actList').innerHTML = list.length ? list.map(a => `<li class="${!mine(a) && a.at > seen ? 'new' : ''}"><a href="${actLink(a)}" data-closebell="1"><span class="av3">${Y.avHtml(a.slot, true)}</span><span><b>${Y.esc(kindText(a))}</b><span class="meta">${Y.esc(Y.ago(a.at))}</span></span></a></li>`).join('') : '<li class="meta">Chưa có hoạt động nào.</li>';
  const mx = Math.max(0, ...feed().map(a => +a.at || 0)); if (mx) Y.ls.set(key('bell'), String(mx));
  badges(); Y.dialog('bellDlg');
}
$('bellBtn').addEventListener('click', openBell);
$('bellX').addEventListener('click', () => $('bellDlg').close());
$('actList').addEventListener('click', e => { if (e.target.closest('[data-closebell]')) $('bellDlg').close(); });

/* ---------- Nhớ quá ---------- */
const lastOf = (slot, kind = 'miss') => acts.find(a => a.slot === slot && a.kind === kind);
async function sendMiss(back) {
  if (Date.now() - missBusy < 8000) { Y.toast('Vừa gửi rồi, đợi chút nhé'); return; }
  missBusy = Date.now();
  const t = document.querySelector('.tile.miss'); if (t) { t.classList.remove('pulse'); void t.offsetWidth; t.classList.add('pulse'); }
  try { navigator.vibrate && navigator.vibrate(40); } catch (e) {}
  const r = await Y.logAct('miss', back ? 'back' : '');
  if (!r) { missBusy = 0; Y.toast('Chưa gửi được, thử lại nhé'); return; }
  acts.unshift({ id: r.id, slot: Y.me, kind: 'miss', text: back ? 'back' : '', ref: null, at: r.at });
  Y.toast(back ? 'Đã gửi lại cho ' + Y.nameOf(other()) : 'Đã báo ' + Y.nameOf(other()) + ' là bạn đang nhớ');
  if (Y.earn) Y.earn(1, 'miss:' + Y.todayStr());
  renderHome(); checkTogether();
}
async function seenMiss(a) {
  if (!a) return; Y.ls.set(key('missx'), a.id);
  const r = await Y.logAct('seen', '', a.id); if (r) acts.unshift({ id: r.id, slot: Y.me, kind: 'seen', text: '', ref: a.id, at: r.at });
  renderHome();
}
function missCard() {
  const m = lastOf(other()); if (!m || Date.now() - m.at > 24 * 36e5) return '';
  const dismissed = Y.ls.get(key('missx')) === m.id || acts.some(a => a.kind === 'seen' && a.slot === Y.me && a.ref === m.id);
  if (dismissed) return '';
  const mineAfter = acts.find(a => a.kind === 'miss' && mine(a) && a.at > m.at);
  const n = Y.esc(Y.nameOf(other()));
  return `<div class="misscard"><div class="mav">${Y.avHtml(other(), true)}</div><div style="flex:1;min-width:0"><b>${n} đang nhớ bạn</b><span class="meta">${Y.esc(Y.ago(m.at))}</span>
    <div class="acts">${mineAfter ? `<span class="sent"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>Đã gửi lại cho ${n}</span>` : `<button type="button" data-miss="back">Nhớ lại</button><button type="button" class="soft" data-missseen="${Y.esc(m.id)}">Đã thấy</button>`}</div></div>
    ${mineAfter ? `<button type="button" class="x2" data-missseen="${Y.esc(m.id)}" aria-label="Ẩn">✕</button>` : ''}</div>`;
}
function missTile() {
  const m = lastOf(Y.me), n = Y.esc(Y.nameOf(other()));
  let sub = 'Chạm để báo ' + n + ' là bạn đang nhớ';
  if (m && Date.now() - m.at < 24 * 36e5) { const seen = acts.some(a => a.kind === 'seen' && a.ref === m.id && !mine(a)); sub = 'Đã gửi ' + Y.esc(Y.ago(m.at)) + ' · ' + (seen ? n + ' đã thấy' : 'chưa xem'); }
  return `<button type="button" class="tile miss" data-miss="1"><span class="hb2">${HRT}</span><h4>Nhớ quá</h4><span class="meta">${sub}</span></button>`;
}

/* ---------- Nhớ nhau cùng lúc ---------- */
function checkTogether() {
  if (!Y.couple || !Y.me) return;
  const a = lastOf(Y.me), b = lastOf(other()); if (!a || !b) return;
  const gap = Math.abs(a.at - b.at), k = key('tog');
  if (gap > 60000 || Date.now() - Math.max(a.at, b.at) > 10 * 60000) return;
  const pair = [a.id, b.id].sort().join('|'); if (Y.ls.get(k) === pair) return;
  Y.ls.set(k, pair); showTogether(Math.max(1, Math.round(gap / 1000)));
}
function showTogether(sec) {
  let stars = ''; for (let i = 0; i < 26; i++) { const s = 1 + (i * 7) % 3; stars += `<i class="st2" style="left:${(i * 37) % 100}%;top:${(i * 23) % 55}%;width:${s}px;height:${s}px;animation-delay:${-(i % 7) * .4}s"></i>`; }
  let ff = ''; for (let i = 0; i < 9; i++) ff += `<i class="ff" style="left:${8 + (i * 29) % 84}%;top:${55 + (i * 17) % 35}%;animation-delay:${-i * .7}s"></i>`;
  const [l, r] = [other(), Y.me], n = Y.esc(Y.nameOf(other()));
  $('togBox').innerHTML = `${stars}${ff}<svg class="moon" viewBox="0 0 54 54"><path d="M38 6a22 22 0 1 0 10 30A18 18 0 0 1 38 6z" fill="#ffe9a8"/></svg>
    <button type="button" class="xx" id="togX" aria-label="Đóng">✕</button>
    <div class="duo2">${Y.art(Y.pet(l))}<svg class="h3" viewBox="0 0 24 24"><use href="#hrt"/></svg>${Y.art(Y.pet(r))}</div>
    <h2>Hai bạn vừa nhớ nhau cùng lúc!</h2><p>Bạn và ${n} cùng chạm "Nhớ quá", cách nhau ${sec} giây.</p>
    <label class="gbtn" for="momCam">${CAM}Gửi ${n} một tấm ảnh</label><button type="button" class="later" id="togLater">Để sau</button>`;
  Y.dialog('togDlg');
  try { navigator.vibrate && navigator.vibrate([80, 60, 80, 60, 120]); } catch (e) {}
}
document.addEventListener('click', e => {
  if (e.target.closest('#togX,#togLater')) $('togDlg').close();
  if (e.target.closest('#togDlg label[for=momCam]')) setTimeout(() => $('togDlg').close(), 300);
});

/* ---------- Khoảnh khắc ---------- */
async function loadMoms() {
  if (!Y.couple) return;
  const { data, error } = await Y.sb.from('moments').select('id,slot,photo,caption,reply_to,liked,at').eq('couple_id', Y.couple.id).order('at', { ascending: false }).limit(60);
  if (error || !data) return;
  moms = data; renderMoms(); renderHome(); badges(); popNew();
}
function setReply(id) {
  replyTo = id || null; const m = moms.find(x => x.id === replyTo);
  $('momReply').innerHTML = m ? `<div class="rbar"><img src="${Y.esc(Y.imgUrl(m.photo))}" alt=""><span>Trả lời ảnh của ${Y.esc(Y.nameOf(m.slot))}</span><button type="button" class="x" id="momUnreply">Bỏ</button></div>` : '';
  if (m) setTimeout(() => $('momBtns').scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
}
function pickPhoto(f) {
  if (!f) return; momFile = f; if (momUrl) URL.revokeObjectURL(momUrl); momUrl = URL.createObjectURL(f);
  $('momPrev').src = momUrl; $('momForm').hidden = false; $('momBtns').hidden = true; $('momCap').value = '';
  $('momSend').textContent = 'Gửi cho ' + Y.nameOf(other());
  if (location.hash !== '#khoanh-khac') location.hash = 'khoanh-khac';
}
function resetCompose() { momFile = null; if (momUrl) URL.revokeObjectURL(momUrl); momUrl = ''; $('momForm').hidden = true; $('momBtns').hidden = false; setReply(null); }
['momCam', 'momPick'].forEach(id => $(id).addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; pickPhoto(f); }));
$('momCancel').addEventListener('click', resetCompose);
$('momForm').addEventListener('submit', async e => {
  e.preventDefault(); if (!momFile) return;
  $('momSend').disabled = true; $('momSend').textContent = 'Đang gửi…';
  try {
    const photo = await Y.upImg(momFile, 1600);
    const row = { couple_id: Y.couple.id, slot: Y.me, photo, caption: $('momCap').value.trim().slice(0, 200), reply_to: replyTo, at: Date.now() };
    const { data, error } = await Y.sb.from('moments').insert(row).select('id').single();
    if (error) { Y.dropImg(photo); throw error; }
    moms.unshift({ ...row, id: data.id, liked: false });
    Y.logAct('moment', row.caption, data.id); if (Y.earn) Y.earn(3, 'moment:' + data.id);
    resetCompose(); renderMoms(); renderHome(); Y.toast('Đã gửi cho ' + Y.nameOf(other()));
  } catch (err) { Y.fail(err); }
  $('momSend').disabled = false; $('momSend').textContent = 'Gửi cho ' + Y.nameOf(other());
});
async function heart(id, on) {
  const m = moms.find(x => x.id === id); if (!m) return;
  m.liked = on; renderMoms();
  const { error } = await Y.sb.from('moments').update({ liked: on }).eq('id', id);
  if (error) { m.liked = !on; renderMoms(); Y.fail(error); } else if (on) Y.toast('Đã thả tim');
}
function renderMoms() {
  const el = $('momFeed'); if (!el || !Y.couple) return;
  el.innerHTML = moms.length ? moms.map(m => {
    const own = mine(m), r = m.reply_to && moms.find(x => x.id === m.reply_to);
    return `<article class="card mom"><div class="mhd"><span class="av3">${Y.avHtml(m.slot, true)}</span><div><b>${Y.esc(own ? 'Bạn' : Y.nameOf(m.slot))}</b><span class="meta">${Y.esc(Y.ago(m.at))}</span></div>${own ? `<button type="button" class="x" data-delmom="${Y.esc(m.id)}">Xoá</button>` : ''}</div>
      ${r ? `<div class="rto"><img src="${Y.esc(Y.imgUrl(r.photo))}" alt="">Trả lời ảnh của ${Y.esc(mine(r) ? 'bạn' : Y.nameOf(r.slot))}</div>` : ''}
      <button type="button" class="mph" data-momlb="${Y.esc(m.id)}"><img src="${Y.esc(Y.imgUrl(m.photo))}" alt="Khoảnh khắc" loading="lazy"></button>
      ${m.caption ? `<p>${Y.esc(m.caption)}</p>` : ''}
      <div class="macts">${own ? (m.liked ? `<span class="likedby">${HRT}${Y.esc(Y.nameOf(other()))} đã thả tim</span>` : '') :
        `<button type="button" class="chip hbtn${m.liked ? ' on' : ''}" data-heart="${Y.esc(m.id)}">${HRT}${m.liked ? 'Đã thả tim' : 'Thả tim'}</button><button type="button" class="chip" data-replymom="${Y.esc(m.id)}">${CAM.replace('<svg', '<svg class="mi" style="width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2"')}Trả lời bằng ảnh</button>`}</div></article>`;
  }).join('') : `<div class="emptybox">${Y.art('dragon')}Chưa có khoảnh khắc nào. Chụp một tấm gửi người ấy nhé!</div>`;
}

/* ---------- ô trên trang Nhà mình ---------- */
function momTile() {
  const m = moms[0];
  if (!m) return `<a class="tile photo empty" href="#khoanh-khac"><span class="ico">${CAM}</span><h4>Khoảnh khắc</h4><span class="meta">Gửi tấm ảnh đầu tiên</span></a>`;
  return `<a class="tile photo" href="#khoanh-khac"><img src="${Y.esc(Y.imgUrl(m.photo))}" alt=""><span class="chip3">${Y.esc(mine(m) ? 'Bạn' : Y.nameOf(m.slot))} · ${Y.esc(Y.ago(m.at))}</span></a>`;
}
function dayTile() {
  const o = (Y.specials || [])[0]; if (!o) return '';
  return `<a class="tile day" href="#dem-ngay" data-goto="sp"><h4>${Y.esc(o.l)}</h4><div class="big2">${o.left === 0 ? 'Hôm nay' : o.left + '<small>ngày</small>'}</div><span class="meta">${Y.esc(Y.pad(o.d.getDate()) + '/' + Y.pad(o.d.getMonth() + 1))}</span></a>`;
}
function renderHome() {
  const el = $('homeTop'); if (!el || !Y.couple || !Y.me) return;
  const tiles = [[10, missTile()], [20, momTile()], [30, dayTile()]];
  (Y.mods || []).forEach(m => { if (m.tile) { try { const t = m.tile(); if (t) (Array.isArray(t[0]) ? t : [t]).forEach(x => tiles.push(x)); } catch (e) { console.error(e); } } });
  el.innerHTML = missCard() + `<div class="tiles">${tiles.sort((a, b) => a[0] - b[0]).map(t => t[1]).join('')}</div>`;
}
Y.renderHome = renderHome;

document.addEventListener('click', e => {
  const t = e.target.closest('[data-miss],[data-missseen],[data-heart],[data-replymom],[data-delmom],[data-momlb],#momUnreply,[data-goto]'); if (!t) return;
  if (t.dataset.goto === 'sp') { setTimeout(() => $('sp').scrollIntoView({ behavior: 'smooth', block: 'center' }), 50); return; }
  if (t.dataset.miss) { sendMiss(t.dataset.miss === 'back'); return; }
  if (t.dataset.missseen) { seenMiss(acts.find(a => a.id === t.dataset.missseen)); return; }
  if (t.dataset.heart) { const m = moms.find(x => x.id === t.dataset.heart); heart(t.dataset.heart, !(m && m.liked)); return; }
  if (t.dataset.replymom) { setReply(t.dataset.replymom); return; }
  if (t.id === 'momUnreply') { setReply(null); return; }
  if (t.dataset.momlb) { const m = moms.find(x => x.id === t.dataset.momlb); if (m) Y.openLb([m.photo]); return; }
  if (t.dataset.delmom) {
    if (t.dataset.sure !== '1') { t.dataset.sure = '1'; t.textContent = 'Bấm lần nữa'; setTimeout(() => { t.dataset.sure = ''; t.textContent = 'Xoá'; }, 4000); return; }
    const m = moms.find(x => x.id === t.dataset.delmom); if (!m) return; t.disabled = true;
    Y.sb.from('moments').delete().eq('id', m.id).then(({ error }) => {
      if (error) { t.disabled = false; Y.fail(error); return; }
      moms = moms.filter(x => x.id !== m.id); renderMoms(); renderHome(); Y.dropImg(m.photo); Y.toast('Đã xoá khoảnh khắc');
    });
  }
});

Y.mods.push({
  pages: ['khoanh-khac'],
  tables: { activity: () => loadActs(), moments: () => loadMoms() },
  load: () => Promise.all([loadActs(), loadMoms()]),
  render: () => { renderHome(); renderMoms(); badges(); },
  route: p => {
    if (p === 'khoanh-khac') { const mx = Math.max(0, ...moms.map(m => +m.at || 0)); if (mx) Y.ls.set(key('mom'), String(mx)); badges(); }
    if (p === 'dem-ngay') renderHome();
  },
  acted: () => {},
  reset: () => { acts = []; moms = []; resetCompose(); }
});
// làm mới "x phút trước" mỗi phút
setInterval(() => { if (Y.couple && Y.me && !document.hidden && location.hash.replace('#', '') in { '': 1, 'dem-ngay': 1 }) renderHome(); }, 60000);
})();
