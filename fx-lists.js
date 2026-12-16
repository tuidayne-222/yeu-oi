/* Yêu ơi – Nhờ mua (danh sách đồ nhờ nhau mua) và 100 điều muốn làm cùng nhau. Nạp TRƯỚC app.js. */
(() => {
'use strict';
const Y = (window.YO = window.YO || { mods: [] });
const $ = id => document.getElementById(id);
let errs = [], wishes = [], eTab = 'open', eCat = 'an', eUrgent = false, eFile = null, eUrl = '';
const CATS = [['an', 'Ăn uống'], ['nha', 'Nhà cửa'], ['canhan', 'Cá nhân'], ['khac', 'Khác']];
const QUICK = ['Sữa tươi', 'Trứng gà', 'Nước giặt', 'Bánh mì', 'Rau xanh', 'Trái cây'];
const WISH_IDEAS = ['Đi biển cùng nhau', 'Ngắm bình minh', 'Nấu một bữa thật ngon', 'Chụp ảnh photobooth', 'Xem phim khuya', 'Trồng một chậu cây', 'Đi phượt một chuyến', 'Học nhảy một bài'];
const catName = k => (CATS.find(c => c[0] === k) || CATS[3])[1];
const BACK = '<a class="backl" href="#dem-ngay"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>Nhà mình</a>';
const BAG = '<svg viewBox="0 0 24 24"><path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>';
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/></svg>';
const CHK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

document.head.insertAdjacentHTML('beforeend', `<style>
.cnt2{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px}
.cnt2 div{background:var(--white);border-radius:22px;padding:12px 14px;box-shadow:0 4px 14px #e07a8b1a}
.cnt2 b{display:block;font-family:"Baloo 2",sans-serif;font-size:32px;line-height:1.1;color:var(--deeper)}.cnt2 span{font-size:14px;font-weight:600;color:var(--soft)}
.cnt2 div.hot{background:var(--deep)}.cnt2 div.hot b,.cnt2 div.hot span{color:#fff}
.seg{display:flex;background:var(--white);border-radius:99px;padding:4px;margin-bottom:12px;box-shadow:0 3px 10px #e07a8b14}
.seg button{flex:1;min-height:40px;background:none;color:var(--soft);box-shadow:none;padding:0 8px}.seg button.on{background:var(--deep);color:#fff}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 12px}.chips .chip{padding:0 14px}.chips .chip.on{background:var(--deep);color:#fff;border-color:var(--deep)}
.erow{display:flex;gap:10px;align-items:center}.erow input{flex:1}
.erow .phb{flex:none;width:48px;height:48px;border-radius:16px;background:var(--p1);display:grid;place-items:center;cursor:pointer;margin:0;color:var(--deeper);border:2px solid var(--p3)}
.erow .phb svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2}.erow .phb img{width:100%;height:100%;object-fit:cover;border-radius:13px}
.tgl{display:flex;align-items:center;gap:8px;font-size:15px;color:var(--ink);font-weight:600;margin:0;cursor:pointer}.tgl input{width:22px;height:22px;min-height:0;accent-color:var(--deeper);margin:0}
.eitem{display:flex;gap:12px;align-items:center;padding:12px;position:relative}
.eitem .eph{width:58px;height:58px;flex:none;border-radius:16px;overflow:hidden;background:var(--p1);display:grid;place-items:center;padding:0;min-height:0;box-shadow:none}
.eitem .eph img{width:100%;height:100%;object-fit:cover}.eitem .eph svg{width:28px;height:28px;fill:none;stroke:var(--deep);stroke-width:2;stroke-linejoin:round}
.eitem .et{flex:1;min-width:0}.eitem .et b{display:block;font-size:17px;line-height:1.3;overflow-wrap:anywhere}.eitem .et .meta{display:block}
.eitem .et i{font-style:normal;font-size:13px;color:var(--ink);display:block;overflow-wrap:anywhere}
.eitem .tag3{display:inline-block;font-size:11.5px;font-weight:700;border-radius:99px;padding:1px 9px;background:var(--p2);color:var(--deeper);margin-right:6px}
.eitem .tag3.urg{background:#ffe0b3;color:#9a5a00}.eitem.done .et b{text-decoration:line-through;opacity:.6}
.eitem .eb{display:flex;flex-direction:column;gap:6px;align-items:flex-end;flex:none}.eitem .eb button{min-height:38px;padding:0 14px;font-size:14px}
.eitem .eb .x{position:static}
.wprog{display:flex;align-items:center;gap:14px}.wprog .ring{width:86px;height:86px;flex:none}
.wprog b{font-family:"Baloo 2",sans-serif;font-size:30px;color:var(--deeper);line-height:1}.wprog .bar{height:10px;border-radius:99px;background:var(--p2);overflow:hidden;margin-top:8px}.wprog .bar i{display:block;height:100%;background:var(--deep);border-radius:99px}
.mile{display:flex;gap:6px;flex-wrap:wrap;margin-top:12px}.mile span{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-size:11px;font-weight:700;background:var(--p1);color:var(--soft)}.mile span.on{background:#ffe27a;color:#7a5500}
.witem{display:flex;gap:10px;align-items:center;padding:10px 0;border-bottom:1px dashed var(--p4)}
.witem .ck{width:36px;height:36px;min-height:0;padding:0;border-radius:50%;flex:none;background:var(--white);border:2.5px solid var(--p4);box-shadow:none;display:grid;place-items:center}
.witem .ck svg{width:20px;height:20px;fill:none;stroke:#fff;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}.witem.done .ck{background:var(--deep);border-color:var(--deep)}
.witem .wt{flex:1;min-width:0}.witem .wt b{display:block;font-weight:500;line-height:1.35;overflow-wrap:anywhere}.witem.done .wt b{color:var(--soft)}
.witem .n{font-family:"Baloo 2",sans-serif;font-weight:700;color:var(--p4);width:26px;text-align:right;flex:none}
.witem .x{position:static;flex:none}
.tile.err{background:linear-gradient(160deg,#fff,#fde8cf)}.tile.err .big2{color:#c46b12}
.tile.wish{background:linear-gradient(160deg,#fff,#d9f1e6)}.tile.wish .big2{color:#2f8a63}.tile.wish .big2 small{color:#5aa985}
</style>`);

document.querySelector('main').insertAdjacentHTML('beforeend', `
<section class="page" id="p-nho-mua">${BACK}
  <h2>Nhờ mua</h2>
  <div class="cnt2" id="eCnt"></div>
  <form class="card" id="eForm">
    <div class="erow"><input id="eTitle" maxlength="80" placeholder="Nhờ mua gì nè?" autocomplete="off">
      <label class="phb" title="Thêm ảnh" aria-label="Thêm ảnh"><span id="ePh"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="15" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/></svg></span><input type="file" accept="image/*" id="eImg" class="fx"></label></div>
    <div class="chips" id="eQuick"></div>
    <input id="eNote" maxlength="120" placeholder="Ghi chú thêm (hãng, số lượng…)" autocomplete="off">
    <div class="chips" id="eCats"></div>
    <div style="display:flex;align-items:center;gap:10px;justify-content:space-between;flex-wrap:wrap">
      <label class="tgl"><input type="checkbox" id="eUrg">Cần gấp</label>
      <button type="submit" id="eGo">Nhờ mua</button></div>
  </form>
  <div class="seg" id="eSeg"><button type="button" data-etab="open" class="on">Đang nhờ</button><button type="button" data-etab="done">Đã mua</button></div>
  <div class="card" style="padding:4px 6px" id="eList"></div>
</section>
<section class="page" id="p-muon-lam">${BACK}
  <h2>100 điều muốn làm cùng nhau</h2>
  <div class="card" id="wProg"></div>
  <form class="card" id="wForm">
    <div class="erow"><input id="wText" maxlength="100" placeholder="Một điều hai đứa muốn làm…" autocomplete="off"><button type="submit" id="wGo">Thêm</button></div>
    <div class="chips" id="wIdeas" style="margin-bottom:0"></div>
  </form>
  <div class="seg" id="wSeg"><button type="button" data-wtab="open" class="on">Chưa làm</button><button type="button" data-wtab="done">Đã làm</button></div>
  <div class="card" style="padding:4px 16px" id="wList"></div>
</section>`);

/* ---------- Nhờ mua ---------- */
async function loadErr() {
  if (!Y.couple) return;
  const { data, error } = await Y.sb.from('errands').select('id,slot,title,note,photo,cat,urgent,done,done_at,at').eq('couple_id', Y.couple.id).order('at', { ascending: false }).limit(200);
  if (!error && data) { errs = data; renderErr(); if (Y.renderHome) Y.renderHome(); }
}
const openErr = () => errs.filter(e => !e.done);
function renderErr() {
  if (!$('eList') || !Y.couple || !Y.me) return;
  const o = Y.other, n = Y.esc(Y.nameOf(o)), forMe = openErr().filter(e => e.slot === o).length, byMe = openErr().filter(e => e.slot === Y.me).length;
  $('eCnt').innerHTML = `<div class="${forMe ? 'hot' : ''}"><b>${forMe}</b><span>${n} nhờ bạn</span></div><div><b>${byMe}</b><span>Bạn nhờ ${n}</span></div>`;
  $('eQuick').innerHTML = QUICK.map(q => `<button type="button" class="chip" data-quick="${Y.esc(q)}">${Y.esc(q)}</button>`).join('');
  $('eCats').innerHTML = CATS.map(([k, l]) => `<button type="button" class="chip${k === eCat ? ' on' : ''}" data-ecat="${k}">${l}</button>`).join('');
  $('eGo').textContent = 'Nhờ ' + Y.nameOf(o) + ' mua';
  document.querySelectorAll('[data-etab]').forEach(b => b.classList.toggle('on', b.dataset.etab === eTab));
  const list = eTab === 'open' ? openErr().sort((a, b) => (b.urgent - a.urgent) || (b.at - a.at)) : errs.filter(e => e.done).sort((a, b) => (b.done_at || 0) - (a.done_at || 0)).slice(0, 60);
  $('eList').innerHTML = list.length ? list.map(e => {
    const own = e.slot === Y.me, who = own ? 'Bạn nhờ ' + Y.nameOf(o) : Y.nameOf(e.slot) + ' nhờ bạn';
    return `<div class="eitem${e.done ? ' done' : ''}">${e.photo ? `<button type="button" class="eph" data-elb="${Y.esc(e.id)}"><img src="${Y.esc(Y.imgUrl(e.photo))}" alt="" loading="lazy"></button>` : `<span class="eph">${BAG}</span>`}
      <div class="et"><b>${Y.esc(e.title)}</b>${e.note ? `<i>${Y.esc(e.note)}</i>` : ''}<span class="meta">${e.urgent && !e.done ? '<span class="tag3 urg">Cần gấp</span>' : ''}<span class="tag3">${catName(e.cat)}</span>${Y.esc(who)} · ${Y.esc(Y.ago(e.done ? e.done_at || e.at : e.at))}</span></div>
      <div class="eb">${e.done ? `<button type="button" class="soft" data-eundo="${Y.esc(e.id)}">Chưa mua</button>` : `<button type="button" data-edone="${Y.esc(e.id)}">${CHK.replace('<svg', '<svg style="width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:3;vertical-align:-3px;margin-right:2px"')}Đã mua</button>`}
      ${own ? `<button type="button" class="x" data-edel="${Y.esc(e.id)}">Xoá</button>` : ''}</div></div>`;
  }).join('') : `<div class="emptybox">${eTab === 'open' ? 'Chưa nhờ gì. Hết sữa, hết trứng thì nhờ ở đây nhé!' : 'Chưa có món nào mua xong.'}</div>`;
}
function setPhoto(f) {
  eFile = f || null; if (eUrl) URL.revokeObjectURL(eUrl); eUrl = f ? URL.createObjectURL(f) : '';
  $('ePh').innerHTML = eUrl ? `<img src="${eUrl}" alt="Ảnh món đồ">` : '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="15" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/></svg>';
}
$('eImg').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) setPhoto(f); });
$('eForm').addEventListener('submit', async e => {
  e.preventDefault(); const title = $('eTitle').value.trim().slice(0, 80);
  if (!title) { $('eTitle').focus(); return; }
  $('eGo').disabled = true;
  try {
    const photo = eFile ? await Y.upImg(eFile, 1200) : null;
    const row = { couple_id: Y.couple.id, slot: Y.me, title, note: $('eNote').value.trim().slice(0, 120), photo, cat: eCat, urgent: $('eUrg').checked, done: false, at: Date.now() };
    const { data, error } = await Y.sb.from('errands').insert(row).select('id').single();
    if (error) { if (photo) Y.dropImg(photo); throw error; }
    errs.unshift({ ...row, id: data.id, done_at: null });
    Y.logAct('errand', title, data.id);
    $('eTitle').value = ''; $('eNote').value = ''; $('eUrg').checked = false; setPhoto(null); eTab = 'open';
    renderErr(); if (Y.renderHome) Y.renderHome(); Y.toast('Đã gửi: ' + title);
  } catch (err) { Y.fail(err); }
  $('eGo').disabled = false;
});
async function setDone(id, done) {
  const e = errs.find(x => x.id === id); if (!e) return;
  const old = { done: e.done, done_at: e.done_at }; e.done = done; e.done_at = done ? Date.now() : null; renderErr();
  const { error } = await Y.sb.from('errands').update({ done, done_at: e.done_at }).eq('id', id);
  if (error) { Object.assign(e, old); renderErr(); Y.fail(error); return; }
  if (done) Y.toast('Đã mua: ' + e.title);
  if (Y.renderHome) Y.renderHome();
}

/* ---------- 100 điều muốn làm ---------- */
let wTab = 'open';
async function loadWish() {
  if (!Y.couple) return;
  const { data, error } = await Y.sb.from('wishes').select('id,slot,text,done,done_at,at').eq('couple_id', Y.couple.id).order('at', { ascending: true }).limit(300);
  if (!error && data) { wishes = data; renderWish(); if (Y.renderHome) Y.renderHome(); }
}
function renderWish() {
  if (!$('wList') || !Y.couple || !Y.me) return;
  const done = wishes.filter(w => w.done).length, total = Math.max(100, wishes.length), pct = Math.min(100, done / total * 100);
  const C = 2 * Math.PI * 36;
  let mile = ''; for (let m = 10; m <= 100; m += 10) mile += `<span class="${done >= m ? 'on' : ''}">${m}</span>`;
  $('wProg').innerHTML = `<div class="wprog"><svg class="ring" viewBox="0 0 86 86"><circle cx="43" cy="43" r="36" fill="none" stroke="#f9e1e1" stroke-width="10"/><circle cx="43" cy="43" r="36" fill="none" stroke="#e07a8b" stroke-width="10" stroke-linecap="round" stroke-dasharray="${(C * pct / 100).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 43 43)"/><text x="43" y="49" text-anchor="middle" font-family="Baloo 2,sans-serif" font-size="19" font-weight="800" fill="#c95468">${Math.round(pct)}%</text></svg>
    <div style="flex:1;min-width:0"><b>${done}<span style="font-size:18px;color:var(--soft)"> / ${total}</span></b><div class="meta">điều đã làm cùng nhau · còn ${wishes.length - done} điều đang chờ</div></div></div><div class="mile">${mile}</div>`;
  const used = new Set(wishes.map(w => w.text.toLowerCase()));
  $('wIdeas').innerHTML = WISH_IDEAS.filter(t => !used.has(t.toLowerCase())).slice(0, 4).map(t => `<button type="button" class="chip" data-widea="${Y.esc(t)}">${Y.esc(t)}</button>`).join('');
  document.querySelectorAll('[data-wtab]').forEach(b => b.classList.toggle('on', b.dataset.wtab === wTab));
  const idx = new Map(wishes.map((w, i) => [w.id, i + 1]));
  const list = wTab === 'open' ? wishes.filter(w => !w.done) : wishes.filter(w => w.done).sort((a, b) => (b.done_at || 0) - (a.done_at || 0));
  $('wList').innerHTML = list.length ? list.map(w => `<div class="witem${w.done ? ' done' : ''}"><span class="n">${idx.get(w.id)}</span>
    <button type="button" class="ck" data-wck="${Y.esc(w.id)}" aria-label="${w.done ? 'Bỏ đánh dấu' : 'Đã làm'}">${CHK}</button>
    <div class="wt"><b>${Y.esc(w.text)}</b><span class="meta">${Y.esc(w.slot === Y.me ? 'Bạn thêm' : Y.nameOf(w.slot) + ' thêm')}${w.done ? ' · làm xong ' + Y.esc(Y.ago(w.done_at || w.at)) : ''}</span></div>
    ${w.slot === Y.me ? `<button type="button" class="x" data-wdel="${Y.esc(w.id)}">Xoá</button>` : ''}</div>`).join('')
    : `<div class="emptybox">${wTab === 'open' ? 'Thêm điều đầu tiên hai đứa muốn làm nhé!' : 'Chưa đánh dấu điều nào. Làm xong thì bấm vòng tròn.'}</div>`;
}
async function addWish(text) {
  text = text.trim().slice(0, 100); if (!text) return;
  if (wishes.length >= 300) { Y.toast('Danh sách đã đầy'); return; }
  $('wGo').disabled = true;
  const row = { couple_id: Y.couple.id, slot: Y.me, text, done: false, at: Date.now() };
  const { data, error } = await Y.sb.from('wishes').insert(row).select('id').single();
  $('wGo').disabled = false;
  if (error) { Y.fail(error); return; }
  wishes.push({ ...row, id: data.id, done_at: null }); $('wText').value = ''; wTab = 'open';
  Y.logAct('wish', text, data.id); renderWish(); if (Y.renderHome) Y.renderHome(); Y.toast('Đã thêm vào danh sách');
}
$('wForm').addEventListener('submit', e => { e.preventDefault(); addWish($('wText').value); });
async function toggleWish(id) {
  const w = wishes.find(x => x.id === id); if (!w) return;
  const before = wishes.filter(x => x.done).length;
  w.done = !w.done; w.done_at = w.done ? Date.now() : null; renderWish();
  const { error } = await Y.sb.from('wishes').update({ done: w.done, done_at: w.done_at }).eq('id', id);
  if (error) { w.done = !w.done; renderWish(); Y.fail(error); return; }
  const after = before + (w.done ? 1 : -1);
  if (w.done) {
    if (Y.earn) Y.earn(5, 'wish:' + w.id);
    Y.toast(after % 10 === 0 ? 'Chạm mốc ' + after + ' điều rồi! Giỏi quá hai đứa ơi' : 'Đã làm: ' + w.text);
  }
  if (Y.renderHome) Y.renderHome();
}

/* ---------- sự kiện ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-quick],[data-ecat],[data-etab],[data-edone],[data-eundo],[data-edel],[data-elb],[data-wtab],[data-wck],[data-wdel],[data-widea]'); if (!t) return;
  const d = t.dataset;
  if (d.quick) { $('eTitle').value = d.quick; $('eTitle').focus(); return; }
  if (d.ecat) { eCat = d.ecat; renderErr(); return; }
  if (d.etab) { eTab = d.etab; renderErr(); return; }
  if (d.edone) { setDone(d.edone, true); return; }
  if (d.eundo) { setDone(d.eundo, false); return; }
  if (d.elb) { const x = errs.find(z => z.id === d.elb); if (x) Y.openLb([x.photo]); return; }
  if (d.wtab) { wTab = d.wtab; renderWish(); return; }
  if (d.wck) { toggleWish(d.wck); return; }
  if (d.widea) { addWish(d.widea); return; }
  if (d.edel || d.wdel) {
    if (d.sure !== '1') { d.sure = '1'; t.textContent = 'Bấm lần nữa'; setTimeout(() => { d.sure = ''; t.textContent = 'Xoá'; }, 4000); return; }
    t.disabled = true;
    const tb = d.edel ? 'errands' : 'wishes', id = d.edel || d.wdel;
    Y.sb.from(tb).delete().eq('id', id).then(({ error }) => {
      if (error) { t.disabled = false; Y.fail(error); return; }
      if (d.edel) { const x = errs.find(z => z.id === id); errs = errs.filter(z => z.id !== id); if (x && x.photo) Y.dropImg(x.photo); renderErr(); }
      else { wishes = wishes.filter(z => z.id !== id); renderWish(); }
      if (Y.renderHome) Y.renderHome(); Y.toast('Đã xoá');
    });
  }
});

Y.mods.push({
  pages: ['nho-mua', 'muon-lam'],
  parent: { 'nho-mua': 'dem-ngay', 'muon-lam': 'dem-ngay' },
  tables: { errands: () => loadErr(), wishes: () => loadWish() },
  load: () => Promise.all([loadErr(), loadWish()]),
  render: () => { renderErr(); renderWish(); },
  tile: () => {
    const forMe = openErr().filter(e => e.slot === Y.other).length, all = openErr().length, done = wishes.filter(w => w.done).length;
    return [[40, `<a class="tile err" href="#nho-mua"><span class="ico">${BAG.replace('<svg', '<svg style="stroke:#c46b12"')}</span><div class="big2">${all}<small>món</small></div><div><h4>Nhờ mua</h4><span class="meta">${forMe ? Y.esc(Y.nameOf(Y.other)) + ' nhờ bạn ' + forMe + ' món' : 'Chưa ai nhờ gì'}</span></div></a>`],
      [50, `<a class="tile wish" href="#muon-lam"><span class="ico">${STAR.replace('<svg', '<svg style="stroke:#2f8a63"')}</span><div class="big2">${done}<small>/ ${Math.max(100, wishes.length)}</small></div><div><h4>Điều muốn làm</h4><span class="meta">${wishes.length ? 'Còn ' + (wishes.length - done) + ' điều đang chờ' : 'Viết điều đầu tiên'}</span></div></a>`]];
  },
  reset: () => { errs = []; wishes = []; setPhoto(null); }
});
})();
