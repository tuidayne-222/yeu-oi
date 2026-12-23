/* Yêu ơi – Cùng nhau: mini game hai người (lần lượt: Caro, Nối chấm, Bắn tàu, Đoán chữ, Thả 4, Cờ lật, Bốc que;
   cùng lúc: Sudoku, Tìm số, Cao bồi, Lật hình, Oẳn tù tì),
   lời mời, tỉ số, chat trong ván. Nạp TRƯỚC app.js. Đồng bộ qua bảng games (ver + RPC game_save / game_mine). */
(() => {
'use strict';
const Y = (window.YO = window.YO || { mods: [] });
const $ = id => document.getElementById(id);
let games = [], cur = null, msgs = [], newKind = null, race = null, sel = -1, saving = false;

const G = {
  caro: { n: 'Caro', turn: 1, d: 'Ai xếp được 5 quân liền nhau (ngang, dọc, chéo) trước là thắng. Người mời đi trước.' },
  dots: { n: 'Nối chấm', turn: 1, d: 'Lần lượt nối hai chấm. Ai khép được ô vuông thì lấy ô đó và đi thêm lượt. Nhiều ô hơn là thắng.' },
  ship: { n: 'Bắn tàu', turn: 1, d: 'Mỗi người có 3 tàu trên biển 6×6. Bắn trúng được bắn tiếp. Ai bắn chìm hết tàu của người kia trước là thắng.' },
  word: { n: 'Đoán chữ', turn: 1, d: 'Bạn nghĩ ra một từ và gợi ý, người kia đoán từng chữ cái. Sai 6 lần là bạn thắng.' },
  sudoku: { n: 'Sudoku', turn: 0, d: 'Hai người giải cùng một bảng 6×6. Ai xong nhanh hơn là thắng.' },
  numbers: { n: 'Tìm số', turn: 0, d: 'Chạm lần lượt từ 1 đến 25 thật nhanh. Chạm nhầm bị cộng 1 giây.' },
  cowboy: { n: 'Cao bồi', turn: 0, d: 'Ba lượt, chờ chữ BẮN hiện ra rồi chạm thật nhanh. Chạm sớm bị cộng 1 giây.' },
  four: { n: 'Thả 4', turn: 1, d: 'Lần lượt thả quân vào một cột, quân rơi xuống ô trống thấp nhất. Ai có 4 quân liền nhau (ngang, dọc, chéo) trước là thắng. Người mời đi trước.' },
  flip: { n: 'Cờ lật', turn: 1, d: 'Đặt quân sao cho kẹp được quân của người kia giữa hai quân của bạn, quân bị kẹp lật sang màu bạn. Hết nước đi, ai nhiều quân hơn là thắng. Người mời đi trước.' },
  nim: { n: 'Bốc que', turn: 1, d: 'Có một đống que. Mỗi lượt bốc 1, 2 hoặc 3 que. Ai phải bốc que cuối cùng là thua. Người mời đi trước.' },
  memo: { n: 'Lật hình', turn: 0, d: 'Hai người cùng một bộ 16 thẻ. Lật 2 thẻ một lần để tìm cặp giống nhau. Ai tìm hết 8 cặp nhanh hơn là thắng.' },
  rps: { n: 'Oẳn tù tì', turn: 0, d: 'Hai người cùng ra kéo, búa hoặc bao, không ai thấy trước. Bao thắng búa, búa thắng kéo, kéo thắng bao. Ai thắng 3 lượt trước là thắng ván.' }
};
const TURN = ['caro', 'dots', 'ship', 'word', 'four', 'flip', 'nim'], RACE = ['sudoku', 'numbers', 'cowboy', 'memo'], BOTH = [...RACE, 'rps'];
const ICON = {
  caro: '<svg viewBox="0 0 48 48"><path d="M16 6v36M32 6v36M6 16h36M6 32h36" stroke="#e8b4be" stroke-width="3"/><path d="M9 9l5 5M14 9l-5 5M25 25l5 5M30 25l-5 5" stroke="#c95468" stroke-width="3.4" stroke-linecap="round"/><circle cx="40" cy="24" r="4" fill="none" stroke="#7a55c4" stroke-width="3.4" transform="translate(-13 -15)"/><circle cx="11.5" cy="35.5" r="4" fill="none" stroke="#7a55c4" stroke-width="3.4"/></svg>',
  dots: '<svg viewBox="0 0 48 48"><rect x="10" y="10" width="14" height="14" fill="#f9c6d0"/><path d="M10 10h14v14H10zM24 10h14" stroke="#c95468" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M38 10v14" stroke="#7a55c4" stroke-width="3.4" stroke-linecap="round"/><g fill="#5a2e38"><circle cx="10" cy="10" r="3"/><circle cx="24" cy="10" r="3"/><circle cx="38" cy="10" r="3"/><circle cx="10" cy="24" r="3"/><circle cx="24" cy="24" r="3"/><circle cx="38" cy="24" r="3"/><circle cx="10" cy="38" r="3"/><circle cx="24" cy="38" r="3"/><circle cx="38" cy="38" r="3"/></g></svg>',
  ship: '<svg viewBox="0 0 48 48"><path d="M4 34q5 4 10 0t10 0 10 0 10 0" stroke="#5aa9ae" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M8 26h32l-5 8H13z" fill="#c95468"/><path d="M16 26V14h10l6 12" fill="#f9c6d0"/><path d="M22 14V8" stroke="#5a2e38" stroke-width="2.4"/><circle cx="38" cy="12" r="5" fill="#ffd34d"/></svg>',
  word: '<svg viewBox="0 0 48 48"><rect x="4" y="16" width="12" height="16" rx="3" fill="#f9c6d0"/><rect x="18" y="16" width="12" height="16" rx="3" fill="#c95468"/><rect x="32" y="16" width="12" height="16" rx="3" fill="#f9c6d0"/><text x="24" y="29" text-anchor="middle" font-size="12" font-weight="800" fill="#fff" font-family="sans-serif">A</text><path d="M7 36h6M35 36h6" stroke="#5a2e38" stroke-width="2.4" stroke-linecap="round"/></svg>',
  sudoku: '<svg viewBox="0 0 48 48"><rect x="6" y="6" width="36" height="36" rx="6" fill="#fff" stroke="#c95468" stroke-width="3"/><path d="M18 6v36M30 6v36M6 18h36M6 30h36" stroke="#e8b4be" stroke-width="2"/><text x="12" y="16" font-size="9" font-weight="800" fill="#c95468" font-family="sans-serif" text-anchor="middle">3</text><text x="36" y="28" font-size="9" font-weight="800" fill="#7a55c4" font-family="sans-serif" text-anchor="middle">5</text><text x="24" y="40" font-size="9" font-weight="800" fill="#c95468" font-family="sans-serif" text-anchor="middle">1</text></svg>',
  numbers: '<svg viewBox="0 0 48 48"><circle cx="15" cy="15" r="9" fill="#f9c6d0"/><circle cx="33" cy="15" r="9" fill="#c95468"/><circle cx="15" cy="33" r="9" fill="#c95468"/><circle cx="33" cy="33" r="9" fill="#f9c6d0"/><g font-family="sans-serif" font-size="9" font-weight="800" text-anchor="middle"><text x="15" y="18" fill="#c95468">7</text><text x="33" y="18" fill="#fff">1</text><text x="15" y="36" fill="#fff">2</text><text x="33" y="36" fill="#c95468">9</text></g></svg>',
  cowboy: '<svg viewBox="0 0 48 48"><path d="M6 24q18-6 36 0l-4 4H10z" fill="#c98a4b"/><path d="M14 22q0-12 10-12t10 12" fill="#e0a565"/><path d="M14 20h20" stroke="#7a4b20" stroke-width="3"/><path d="M24 30v12M18 42h12" stroke="#ffd34d" stroke-width="4" stroke-linecap="round"/><path d="M38 6l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z" fill="#ffd34d"/></svg>',
  four: '<svg viewBox="0 0 48 48"><rect x="5" y="12" width="38" height="31" rx="7" fill="#f9c6d0"/><g fill="#fff"><circle cx="14" cy="21" r="4"/><circle cx="24" cy="21" r="4"/><circle cx="34" cy="21" r="4"/><circle cx="34" cy="33" r="4"/></g><circle cx="14" cy="33" r="4" fill="#e07a8b"/><circle cx="24" cy="33" r="4" fill="#9b7fd6"/><circle cx="24" cy="5.5" r="4" fill="#e07a8b"/><path d="M24 11v3" stroke="#c95468" stroke-width="2" stroke-linecap="round"/></svg>',
  flip: '<svg viewBox="0 0 48 48"><rect x="5" y="5" width="38" height="38" rx="8" fill="#fbe1e6"/><path d="M24 5v38M5 24h38" stroke="#f3c9d1" stroke-width="2"/><circle cx="14.5" cy="14.5" r="7" fill="#e07a8b"/><circle cx="33.5" cy="33.5" r="7" fill="#e07a8b"/><circle cx="33.5" cy="14.5" r="7" fill="#9b7fd6"/><circle cx="14.5" cy="33.5" r="6" fill="#fff" stroke="#9b7fd6" stroke-width="2.6"/><path d="M11 33.5h7l-2.4-2.4" stroke="#9b7fd6" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
  nim: '<svg viewBox="0 0 48 48"><g stroke="#e8c48f" stroke-width="4.4" stroke-linecap="round"><path d="M11 42V15M20 42V15M29 42V15"/><path d="M41 40 34 17" opacity=".45"/></g><g fill="#e2414f"><circle cx="11" cy="12" r="4"/><circle cx="20" cy="12" r="4"/><circle cx="29" cy="12" r="4"/><circle cx="33" cy="14" r="4" opacity=".45"/></g></svg>',
  memo: '<svg viewBox="0 0 48 48"><g transform="rotate(-9 14 25)"><rect x="4" y="11" width="20" height="28" rx="5" fill="#e07a8b"/><path d="M14 31s-6-3.6-6-7.6a3 3 0 0 1 6-1 3 3 0 0 1 6 1c0 4-6 7.6-6 7.6z" fill="#fff9"/></g><g transform="rotate(9 34 25)"><rect x="24" y="11" width="20" height="28" rx="5" fill="#fff" stroke="#c95468" stroke-width="2.4"/><path d="M34 17l2.4 5 5.4.6-4 3.8 1 5.4-4.8-2.6-4.8 2.6 1-5.4-4-3.8 5.4-.6z" fill="#ffc83d"/></g></svg>',
  rps: '<svg viewBox="0 0 48 48"><rect x="24" y="5" width="19" height="25" rx="3" fill="#fff" stroke="#e8b4be" stroke-width="2.4" transform="rotate(12 33 17)"/><path d="M15 29 31 7M24 29 8 7" stroke="#8a8fa0" stroke-width="3.4" stroke-linecap="round"/><circle cx="12" cy="36" r="6" fill="none" stroke="#c95468" stroke-width="3.4"/><circle cx="27" cy="36" r="6" fill="none" stroke="#c95468" stroke-width="3.4"/></svg>'
};
// Oẳn tù tì: 0 búa, 1 bao, 2 kéo (bao thắng búa, kéo thắng bao, búa thắng kéo)
const HAND = [
  ['Búa', '<svg viewBox="0 0 48 48"><path d="M9 30q-2-13 9-17 7-6 15-1 10 3 8 15-1 11-15 11T9 30z" fill="#c9b8bd" stroke="#8a7279" stroke-width="2.4" stroke-linejoin="round"/><path d="M19 20q5-3 9 0M16 29q3 2 7 1M30 30l3-3" stroke="#8a7279" stroke-width="2" fill="none" stroke-linecap="round"/></svg>'],
  ['Bao', '<svg viewBox="0 0 48 48"><path d="M11 6h19l8 8v28H11z" fill="#fff" stroke="#c95468" stroke-width="2.6" stroke-linejoin="round"/><path d="M30 6v8h8" fill="#f9c6d0" stroke="#c95468" stroke-width="2.6" stroke-linejoin="round"/><path d="M16 22h17M16 28h17M16 34h11" stroke="#e8b4be" stroke-width="2.4" stroke-linecap="round"/></svg>'],
  ['Kéo', '<svg viewBox="0 0 48 48"><path d="M20 29 38 6M28 29 10 6" stroke="#8a8fa0" stroke-width="3.6" stroke-linecap="round"/><circle cx="17" cy="36" r="6.5" fill="none" stroke="#c95468" stroke-width="3.6"/><circle cx="31" cy="36" r="6.5" fill="none" stroke="#c95468" stroke-width="3.6"/></svg>']
];
// Lật hình: 8 hình tự vẽ
const FACES = [
  '<svg viewBox="0 0 48 48"><path d="M24 41S6 30 6 17.5a9 9 0 0 1 18-3 9 9 0 0 1 18 3C42 30 24 41 24 41z" fill="#e2414f"/></svg>',
  '<svg viewBox="0 0 48 48"><path d="M24 4l6 13 14 1.6-10.5 9.6 3 14L24 35l-12.5 7.2 3-14L4 18.6 18 17z" fill="#ffc83d"/></svg>',
  '<svg viewBox="0 0 48 48"><path d="M30 5a19 19 0 1 0 13 31A16 16 0 0 1 30 5z" fill="#9b7fd6"/></svg>',
  '<svg viewBox="0 0 48 48"><g fill="#f59ab0"><circle cx="24" cy="12" r="8"/><circle cx="36" cy="22" r="8"/><circle cx="31" cy="36" r="8"/><circle cx="17" cy="36" r="8"/><circle cx="12" cy="22" r="8"/></g><circle cx="24" cy="25" r="6" fill="#ffd34d"/></svg>',
  '<svg viewBox="0 0 48 48"><path d="M16 30q4-16 16-24M32 30q-2-14 0-24" stroke="#4f9a63" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="15" cy="34" r="9" fill="#e2414f"/><circle cx="33" cy="34" r="9" fill="#c22d45"/></svg>',
  '<svg viewBox="0 0 48 48"><path d="M14 38a9 9 0 0 1-1-18 12 12 0 0 1 23-2 10 10 0 0 1-1 20z" fill="#7cc3ee"/></svg>',
  '<svg viewBox="0 0 48 48"><path d="M8 40C8 18 22 8 42 8c0 20-12 32-34 32z" fill="#5cbf7f"/><path d="M11 37 31 17" stroke="#3b8a58" stroke-width="2.6" stroke-linecap="round"/></svg>',
  '<svg viewBox="0 0 48 48"><g stroke="#ff9a3d" stroke-width="3.6" stroke-linecap="round"><path d="M24 3v7M24 38v7M3 24h7M38 24h7M9 9l5 5M34 34l5 5M39 9l-5 5M14 34l-5 5"/></g><circle cx="24" cy="24" r="10" fill="#ffb347"/></svg>'
];
const SPIN = '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="18" fill="#fff" stroke="#c95468" stroke-width="3"/><path d="M24 24V6A18 18 0 0 1 41 18zM24 24 7 30A18 18 0 0 1 12 11z" fill="#f9c6d0"/><path d="M24 24 30 41A18 18 0 0 1 12 38z" fill="#e07a8b"/><circle cx="24" cy="24" r="4" fill="#c95468"/></svg>';
const SHIRT = '<svg viewBox="0 0 48 48"><path d="M16 6l-10 8 5 8 5-3v23h16V19l5 3 5-8-10-8q-3 5-8 5t-8-5z" fill="#f9c6d0" stroke="#c95468" stroke-width="2.6" stroke-linejoin="round"/><path d="M20 26l4 4 4-4" stroke="#c95468" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg>';

/* ---------- tiện ích ---------- */
const other = () => Y.other, nm = s => Y.nameOf(s);
const mul = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const shuf = (arr, r) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fmtT = ms => ms >= 60000 ? Math.floor(ms / 60000) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0') + ' phút' : (ms / 1000).toFixed(ms < 10000 ? 2 : 1).replace('.', ',') + ' giây';
const strip = ch => ch === 'Đ' || ch === 'đ' ? 'D' : ch.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
const st = g => (g && g.state && typeof g.state === 'object') ? g.state : {};
const isRace = g => RACE.includes(g.kind);
const myRes = g => (st(g).r || {})[Y.me], hisRes = g => (st(g).r || {})[other()];
const picks = (g, s) => (((st(g).r || {})[s] || {}).p || []);
const needsMe = g => g.status === 'play' && (g.kind === 'rps' ? picks(g, Y.me).length <= picks(g, other()).length : isRace(g) ? !myRes(g) : g.turn === Y.me);

/* ---------- giao diện ---------- */
document.head.insertAdjacentHTML('beforeend', `<style>
.score{display:flex;align-items:center;justify-content:center;gap:14px;padding:14px}
.score .sc{text-align:center;min-width:0;flex:1}.score .sc .av3{width:58px;height:58px;border-radius:50%;overflow:hidden;margin:0 auto 4px;background:var(--p2);border:3px solid #fff;box-shadow:0 3px 8px #c9546826}
.score .sc .av3 img,.score .sc .av3 svg{width:100%;height:100%;object-fit:cover}.score .sc b{display:block;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.score .vs{font-family:"Baloo 2",sans-serif;font-size:40px;font-weight:800;color:var(--deeper);line-height:1;white-space:nowrap}.score .vs small{display:block;font-size:12px;color:var(--soft);font-weight:600;text-align:center}
.gsec{display:flex;align-items:baseline;justify-content:space-between;margin:18px 2px 8px}.gsec h3{margin:0;color:var(--deeper)}
.gtiles{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.gtile{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:22px;background:var(--white);color:var(--ink);box-shadow:0 3px 0 var(--p3);text-align:left;min-height:68px;font-weight:600;text-decoration:none}
.gtile:active{box-shadow:0 1px 0 var(--p3)}.gtile svg{width:42px;height:42px;flex:none}.gtile span{min-width:0}.gtile b{display:block;font-size:16px;line-height:1.2}.gtile i{font-style:normal;display:block;font-size:12px;color:var(--soft);font-weight:600}
.glist{display:flex;flex-direction:column;gap:8px}
.grow{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:20px;background:var(--white);color:var(--ink);text-decoration:none;box-shadow:0 3px 10px #e07a8b14}
.grow svg{width:38px;height:38px;flex:none}.grow b{display:block;line-height:1.25}.grow .meta{display:block}.grow span:nth-child(2){flex:1;min-width:0}
.grow .go{flex:none;max-width:44%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:13px;font-weight:700;border-radius:99px;padding:6px 12px;background:var(--p1);color:var(--deeper)}.grow.me .go{background:var(--deep);color:#fff}
.gpage .ghd{display:flex;align-items:center;gap:10px;margin-bottom:10px}.gpage .ghd svg{width:44px;height:44px;flex:none}.gpage .ghd h2{margin:0;font-size:24px}
.gst{text-align:center;font-weight:700;color:var(--deeper);margin:4px 0 10px;min-height:26px}.gst.me{color:#fff;background:var(--deep);border-radius:99px;padding:4px 14px}
.gboard{padding:8px;margin-bottom:12px}
.gsub{margin:0 0 8px;padding:10px 12px;border-radius:14px;background:#e9f8ee;color:#2f7a4b;font-weight:700;font-size:14px;line-height:1.35;display:flex;align-items:center;gap:10px}.gsub:empty{display:none}.gsub.err{background:#ffe3e6;color:#b3323f}.gsub span{flex:1;min-width:0}.gsub button{flex:none;padding:8px 12px;font-size:14px}
.caro{display:grid;grid-template-columns:repeat(13,1fr);gap:0;border-radius:14px;overflow:hidden;border:2px solid var(--p4);background:#fffdfd}
.caro button{aspect-ratio:1;min-height:0;padding:0;border-radius:0;box-shadow:none;background:transparent;border-right:1px solid #f3d3d8;border-bottom:1px solid #f3d3d8;color:var(--deeper);font:800 clamp(14px,4.6vw,20px)/1 "Baloo 2",sans-serif;display:grid;place-items:center}
.caro button.o{color:#7a55c4}.caro button.last{background:#fff1c4}.caro button.win{background:#ffd9e1}
.dots svg{width:100%;display:block;touch-action:manipulation}.dots .e{cursor:pointer}.dots .e:hover .ln{stroke:#f3b9c4}
.ship h4{margin:8px 4px 6px;font-size:15px;color:var(--deeper)}.ship .sea{display:grid;grid-template-columns:repeat(6,1fr);gap:4px;background:#dff1f2;padding:6px;border-radius:16px}
.ship .sea button,.ship .sea span{aspect-ratio:1;min-height:0;padding:0;border-radius:9px;background:#fff8;box-shadow:none;display:grid;place-items:center;font-size:20px;font-weight:800;color:#5aa9ae}
.ship .sea .boat{background:#9ccfd2}.ship .sea .hit{background:#e2414f;color:#fff}.ship .sea .miss{color:#5aa9ae}.ship .sea.mine{background:#eef7f7}.ship .sea.mine span{width:100%}
.word .slots{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:10px 0 14px}.word .slots span{width:34px;height:42px;border-bottom:3px solid var(--deeper);display:grid;place-items:center;font:800 26px/1 "Baloo 2",sans-serif;color:var(--ink)}.word .slots span.sp{border:0;width:14px}
.word .lives{display:flex;justify-content:center;gap:4px;margin:6px 0}.word .lives svg{width:24px;height:24px;fill:var(--deep)}.word .lives svg.off{fill:#f0d5da}
.word .hint{text-align:center;font-weight:600;margin:0 0 4px;overflow-wrap:anywhere}
.keys{display:grid;grid-template-columns:repeat(7,1fr);gap:6px}.keys button{min-height:42px;padding:0;border-radius:12px;font-weight:800;box-shadow:0 3px 0 var(--p4);background:var(--white);color:var(--deeper)}
.keys button.ok{background:#bfe6cf;color:#2f6e4f;box-shadow:none}.keys button.no{background:#f0e4e6;color:#b9a1a6;box-shadow:none}
.sudo{display:grid;grid-template-columns:repeat(6,1fr);grid-template-rows:repeat(6,1fr);aspect-ratio:1;border:3px solid var(--deeper);border-radius:12px;overflow:hidden;background:#fff;touch-action:manipulation}
.sudo button{height:100%;width:100%;min-height:0;padding:0;border:0;border-radius:0;box-shadow:none;background:#fff;color:#7a55c4;font:700 clamp(20px,6.4vw,26px)/1 "Baloo 2",sans-serif;border-right:1px solid #f0d5da;border-bottom:1px solid #f0d5da;display:grid;place-items:center}
.sudo button:active,.caro button:active,.four button:active,.flip button:active,.memo button:active{transform:none}
.sudo button.g{color:var(--ink);font-weight:800;background:#fdf3f4}.sudo button.br{border-right:3px solid var(--deeper)}.sudo button.bb{border-bottom:3px solid var(--deeper)}
.sudo button.sel{background:#ffe7ad}.sudo button.bad{color:#e2414f;background:#ffe3e6}.sudo button.same{background:#fff4d6}
.npad{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-top:12px;touch-action:manipulation}.npad button{min-height:50px;padding:0;border-radius:14px;background:var(--p2);color:var(--deeper);box-shadow:0 3px 0 var(--p4);font:800 24px/1 "Baloo 2",sans-serif}.npad button.del{background:var(--white);font-size:20px}
.nums{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}.nums button{aspect-ratio:1;min-height:0;padding:0;border-radius:16px;font:800 24px/1 "Baloo 2",sans-serif;background:var(--white);color:var(--deeper);box-shadow:0 3px 0 var(--p4)}
.nums button.done{background:var(--p2);color:#e8b4be;box-shadow:none}.nums.shake{animation:shk .3s}
@keyframes shk{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
.timer{display:flex;justify-content:space-between;align-items:center;gap:10px;font-weight:700;margin-bottom:8px}.timer span{flex:1;min-width:0;font-size:14px;line-height:1.3}.timer b{font:800 24px/1 "Baloo 2",sans-serif;color:var(--deeper);white-space:nowrap}
.four{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;background:#f6c3cd;padding:8px;border-radius:18px;touch-action:manipulation}
.four button{aspect-ratio:1;min-height:0;padding:0;border-radius:50%;background:#fff;box-shadow:inset 0 3px 0 #c9546822}.four button.a{background:#e07a8b}.four button.b{background:#9b7fd6}.four button.last{outline:3px solid #ffd34d;outline-offset:-3px}.four button.win{outline:3px solid #fff;outline-offset:-5px}
.flip{display:grid;grid-template-columns:repeat(8,1fr);gap:3px;background:#f3c9d1;padding:6px;border-radius:16px;touch-action:manipulation}
.flip button{aspect-ratio:1;min-height:0;padding:0;border-radius:7px;background:#fff7f8;box-shadow:none;display:grid;place-items:center}.flip button.last{background:#fff1c4}
.flip i{width:82%;height:82%;border-radius:50%;display:block}.flip i.a{background:#e07a8b}.flip i.b{background:#9b7fd6}.flip i.can{width:28%;height:28%;background:#e8b4be}
.pile{display:flex;flex-wrap:wrap;justify-content:center;gap:12px 10px;padding:14px 4px 8px}.pile span{width:9px;height:58px;border-radius:5px;background:#e8c48f;position:relative;margin-top:6px}.pile span::before{content:'';position:absolute;top:-6px;left:-3px;width:15px;height:15px;border-radius:50%;background:#e2414f}
.take{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:6px}.take button{padding:0 6px}
.memo{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;touch-action:manipulation}.memo button{aspect-ratio:1;min-height:0;padding:0;border-radius:16px;background:linear-gradient(135deg,#ec93a2,#c95468);box-shadow:0 3px 0 var(--p4);display:grid;place-items:center}
.memo button svg{width:62%;height:62%}.memo button.back svg{width:38%;fill:#fff8}.memo button.up{background:#fff}.memo button.got{background:var(--p1);box-shadow:none}.memo button.got svg{opacity:.55}
.rps .pick{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.rps .pick button{min-height:0;padding:10px 4px 8px;border-radius:20px;background:var(--white);color:var(--deeper);box-shadow:0 3px 0 var(--p4);display:flex;flex-direction:column;align-items:center;gap:2px;font-weight:700}
.rps svg{width:58px;height:58px}.rps .hist{list-style:none;margin:12px 0 0;padding:0;display:flex;flex-direction:column;gap:6px}.rps .hist li{display:flex;align-items:center;justify-content:center;gap:8px;background:var(--p1);border-radius:16px;padding:4px 10px;font-weight:600;font-size:14px}.rps .hist li svg{width:34px;height:34px}.rps .hist li b{min-width:64px;text-align:center}
.rps .wait{display:flex;align-items:center;justify-content:center;gap:10px;font-weight:700;color:var(--deeper);margin:4px 0}
.cow{display:grid;place-items:center;text-align:center;min-height:300px;border-radius:24px;background:linear-gradient(180deg,#ffe3b3,#f6b98a);color:#5a2e38;cursor:pointer;user-select:none;-webkit-user-select:none;touch-action:manipulation;padding:16px;width:100%;box-shadow:none;font-weight:400}
.cow.go{background:linear-gradient(180deg,#ff9a8b,#e2414f);color:#fff}.cow b{display:block;font:800 52px/1 "Baloo 2",sans-serif}.cow svg{width:120px;height:120px}
.res{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0}.res div{background:var(--p1);border-radius:18px;padding:10px;text-align:center}.res b{display:block;font:800 22px/1.2 "Baloo 2",sans-serif;color:var(--deeper)}.res div.win{background:#ffe7ad}
.gacts{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin:6px 0 4px}
.chat{padding:12px}.chat h3{margin:0 0 8px;font-size:17px}.chat ul{list-style:none;margin:0 0 10px;padding:0;max-height:260px;overflow:auto;display:flex;flex-direction:column;gap:6px}
.chat li{max-width:82%;padding:7px 12px;border-radius:16px;background:var(--p1);align-self:flex-start;overflow-wrap:anywhere;font-size:15px;line-height:1.4}.chat li.mine{align-self:flex-end;background:var(--deep);color:#fff}
.chat li small{display:block;font-size:11px;opacity:.75}.chat form{display:flex;gap:8px}.chat form input{flex:1}
.chat .qk{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}.chat .qk button{min-height:34px;padding:0 12px;font-size:13px;background:var(--p1);color:var(--deeper);box-shadow:none;border:1.5px solid var(--p3)}
#gNewDlg .gico svg{width:64px;height:64px}#gNewDlg h2{margin:6px 0}#gNewDlg form{margin-top:12px}#gNewDlg .acts{display:flex;gap:10px;margin-top:12px}#gNewDlg .acts button{flex:1}
</style>`);

document.querySelector('main').insertAdjacentHTML('beforeend', `
<section class="page" id="p-cung-nhau">
  <h2>Cùng nhau</h2>
  <div class="card score" id="gScore"></div>
  <div id="gOpen"></div>
  <div class="gsec"><h3>Lần lượt</h3><span class="meta">mỗi người một lượt</span></div><div class="gtiles" id="gTurn"></div>
  <div class="gsec"><h3>Cùng lúc</h3><span class="meta">ai nhanh hơn thắng</span></div><div class="gtiles" id="gRace"></div>
  <div class="gsec fxkeep"><h3>Thêm cho vui</h3></div>
  <div class="gtiles fxkeep"><a class="gtile" href="#vong-quay">${SPIN}<span><b>Vòng quay</b><i>Ăn gì, ai rửa bát…</i></span></a><a class="gtile" href="#tu-do">${SHIRT}<span><b>Tủ đồ</b><i id="gCoin">Đổi đồ cho nhân vật</i></span></a></div>
  <div id="gDone"></div>
</section>
<section class="page gpage" id="p-game"><a class="backl" href="#cung-nhau"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>Cùng nhau</a>
  <div id="gBody"></div>
  <div class="card chat" id="gChat"><h3>Nói chuyện trong ván</h3><ul id="gMsgs"></ul>
    <div class="qk" id="gQuick"></div>
    <form id="gMsgForm"><input id="gMsg" maxlength="200" placeholder="Nhắn gì đó…" autocomplete="off"><button type="submit">Gửi</button></form></div>
</section>`);
document.body.insertAdjacentHTML('beforeend', `<dialog class="dlg" id="gNewDlg"><button type="button" class="dlgx" id="gNewX" aria-label="Đóng">✕</button><div id="gNewBody"></div></dialog>`);
// vòng quay giờ nằm trong Cùng nhau: thêm nút quay lại
(() => { const v = $('p-vong-quay'); if (v) v.insertAdjacentHTML('afterbegin', '<a class="backl" href="#cung-nhau"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>Cùng nhau</a>'); })();

/* ---------- dữ liệu ---------- */
async function loadGames() {
  if (!Y.couple) return;
  const { data, error } = await Y.sb.from('games').select('id,kind,status,created_by,turn,winner,ver,state,at,updated_at').eq('couple_id', Y.couple.id).order('updated_at', { ascending: false }).limit(80);
  if (error || !data) return;
  games = data;
  if (cur) { const g = games.find(x => x.id === cur.id); if (g) cur = g; }
  renderHub(); badge(); if (cur && location.hash.startsWith('#game:')) renderGame(); awardCoins();
}
async function loadOne(id) {
  const { data, error } = await Y.sb.from('games').select('id,kind,status,created_by,turn,winner,ver,state,at,updated_at').eq('id', id).maybeSingle();
  if (error) return null;
  if (data) { const i = games.findIndex(x => x.id === id); if (i >= 0) games[i] = data; else games.unshift(data); }
  return data;
}
async function loadMsgs() {
  if (!cur) { msgs = []; return; }
  const id = cur.id;
  const { data, error } = await Y.sb.from('game_msgs').select('id,slot,text,at').eq('game_id', id).order('at', { ascending: true }).limit(100);
  if (!error && data && cur && cur.id === id) { msgs = data; renderMsgs(); }
}
function badge() {
  const n = games.filter(needsMe).length;
  $('badgeGame').hidden = !n; $('badgeGame').textContent = n > 9 ? '9+' : n;
}
function awardCoins() {
  if (!Y.earn || !Y.me) return;
  games.filter(g => g.status === 'done').slice(0, 20).forEach(g => {
    const played = isRace(g) || g.kind === 'rps' ? !!myRes(g) : true;
    if (!played || Date.now() - (+g.updated_at || 0) > 3 * 864e5) return;
    if (g.winner === Y.me) Y.earn(10, 'gw:' + g.id); else Y.earn(5, 'gp:' + g.id);
  });
}

/* ---------- trang Cùng nhau ---------- */
const wins = (kind, s) => games.filter(g => g.status === 'done' && g.winner === s && (!kind || g.kind === kind)).length;
function statusText(g) {
  if (g.status === 'cancel') return 'Đã bỏ ván';
  if (g.status === 'done') return g.winner === 'draw' ? 'Hoà' : g.winner === Y.me ? 'Bạn thắng' : nm(g.winner) + ' thắng';
  if (g.kind === 'rps') { const a = picks(g, Y.me).length, b = picks(g, other()).length; return a > b ? 'Chờ ' + nm(other()) + ' ra tay' : a < b ? nm(other()) + ' ra rồi, tới bạn' : 'Hai bạn cùng ra tay'; }
  if (isRace(g)) return myRes(g) ? 'Chờ ' + nm(other()) + ' chơi' : hisRes(g) ? nm(other()) + ' chơi xong rồi, tới bạn' : 'Chưa ai chơi';
  return g.turn === Y.me ? 'Đến lượt bạn' : 'Đến lượt ' + nm(g.turn);
}
function pillText(g) {
  if (g.status !== 'play') return statusText(g);
  if (needsMe(g)) return 'Tới bạn';
  return (isRace(g) && myRes(g)) || g.kind === 'rps' ? 'Chờ kết quả' : 'Chờ lượt';
}
function renderHub() {
  if (!$('gScore') || !Y.couple || !Y.me) return;
  const a = Y.me, b = other();
  $('gScore').innerHTML = `<div class="sc"><div class="av3">${Y.avHtml(a, true)}</div><b>Bạn</b></div><div class="vs">${wins(null, a)} – ${wins(null, b)}<small>ván thắng</small></div><div class="sc"><div class="av3">${Y.avHtml(b, true)}</div><b>${Y.esc(nm(b))}</b></div>`;
  const tile = k => `<button type="button" class="gtile" data-gnew="${k}">${ICON[k]}<span><b>${G[k].n}</b><i>${wins(k, a)} – ${wins(k, b)}</i></span></button>`;
  $('gTurn').innerHTML = TURN.map(tile).join(''); $('gRace').innerHTML = BOTH.map(tile).join('');
  const open = games.filter(g => g.status === 'play').sort((x, y) => needsMe(y) - needsMe(x) || y.updated_at - x.updated_at);
  const row = g => !G[g.kind] ? '' : `<a class="grow${needsMe(g) ? ' me' : ''}" href="#game:${Y.esc(g.id)}">${ICON[g.kind]}<span><b>${G[g.kind].n}</b><span class="meta">${Y.esc(g.created_by === Y.me ? 'Bạn mời' : nm(g.created_by) + ' mời')} · ${Y.esc(Y.ago(+g.updated_at || g.at))}</span></span><span class="go">${Y.esc(pillText(g))}</span></a>`;
  $('gOpen').innerHTML = open.length ? `<div class="gsec"><h3>Ván đang chơi</h3><span class="meta">${open.length} ván</span></div><div class="glist">${open.map(row).join('')}</div>` : '';
  const done = games.filter(g => g.status !== 'play').slice(0, 5);
  $('gDone').innerHTML = done.length ? `<div class="gsec"><h3>Mới chơi xong</h3></div><div class="glist">${done.map(row).join('')}</div>` : '';
  if (Y.coins) $('gCoin').textContent = 'Bạn có ' + Y.coins() + ' xu';
}

/* ---------- tạo ván ---------- */
function openNew(kind) {
  newKind = kind; const g = G[kind], n = Y.esc(nm(other()));
  const open = games.find(x => x.kind === kind && x.status === 'play');
  $('gNewBody').innerHTML = `<div class="gico">${ICON[kind]}</div><h2>${g.n}</h2><p class="hint" style="margin:0">${g.d}</p>
    ${open ? `<p class="meta" style="margin:10px 0 0">Hai bạn đang có một ván ${g.n} chưa xong.</p>` : ''}
    <form id="gNewForm">${kind === 'word' ? `<label>Từ để ${n} đoán<input id="gWord" maxlength="20" required autocomplete="off" placeholder="Ví dụ: Đà Lạt"></label><label>Gợi ý<input id="gHint" maxlength="60" autocomplete="off" placeholder="Ví dụ: Nơi mình đi chơi lần đầu"></label>` : ''}
      <div class="acts">${open ? `<a class="chip" style="flex:1;justify-content:center;text-decoration:none;font-weight:600" href="#game:${Y.esc(open.id)}" data-closenew="1">Vào ván cũ</a>` : ''}<button type="submit" id="gNewGo">Mời ${n} chơi</button></div><p class="meta" id="gNewMsg" style="margin:8px 0 0"></p></form>`;
  Y.dialog('gNewDlg');
}
function initState(kind) {
  const seed = Math.floor(Math.random() * 2147483647);
  if (kind === 'caro') return { n: 13, b: '.'.repeat(169), last: -1 };
  if (kind === 'dots') return { h: '0'.repeat(20), v: '0'.repeat(20), bx: '0'.repeat(16) };
  if (kind === 'ship') { const r = mul(seed); return { f: { p1: fleet(r), p2: fleet(r) }, s: { p1: [], p2: [] } }; }
  if (kind === 'four') return { b: '.'.repeat(42), last: -1 };
  if (kind === 'flip') { const b = [...'.'.repeat(64)]; b[27] = b[36] = 'O'; b[28] = b[35] = 'X'; return { b: b.join(''), last: -1 }; }
  if (kind === 'nim') return { n: 15 + Math.floor(mul(seed)() * 11), log: [] };
  if (kind === 'rps') return { to: 3, r: {} };
  return { seed, r: {} };
}
$('gNewX').addEventListener('click', () => $('gNewDlg').close());
$('gNewDlg').addEventListener('click', e => { if (e.target.closest('[data-closenew]')) $('gNewDlg').close(); });
$('gNewDlg').addEventListener('submit', async e => {
  e.preventDefault(); const kind = newKind; if (!kind) return;
  let state = initState(kind);
  if (kind === 'word') {
    const raw = $('gWord').value.trim().replace(/\s+/g, ' ').toUpperCase(), hint = $('gHint').value.trim().slice(0, 60);
    const w = [...raw].map(ch => ch === ' ' ? ' ' : strip(ch)).join('');
    if (!/^[A-Z ]{2,20}$/.test(w) || w.replace(/ /g, '').length < 2) { $('gNewMsg').textContent = 'Từ chỉ gồm chữ cái, từ 2 đến 20 chữ'; return; }
    state = { w, d: raw, h: hint, g: '', l: 6 };
  }
  $('gNewGo').disabled = true;
  const now = Date.now();
  const row = { couple_id: Y.couple.id, kind, status: 'play', created_by: Y.me, turn: TURN.includes(kind) ? (kind === 'word' ? other() : Y.me) : null, state, ver: 0, at: now, updated_at: now };
  const { data, error } = await Y.sb.from('games').insert(row).select('id').single();
  $('gNewGo').disabled = false;
  if (error) { if (error.code === '23514') { $('gNewMsg').textContent = 'Trò này chưa được bật trên máy chủ. Cần chạy lại file supabase/setup.sql.'; return; } Y.fail(error); return; }
  games.unshift({ ...row, id: data.id, winner: null });
  $('gNewDlg').close(); Y.logAct('game', G[kind].n, data.id);
  Y.toast('Đã mời ' + nm(other()) + ' chơi ' + G[kind].n);
  location.hash = 'game:' + data.id;
});

/* ---------- lưu nước đi ---------- */
async function commit(state, { status = 'play', turn = null, winner = null } = {}) {
  if (!cur || saving) return false;
  saving = true; const g = cur, old = { state: g.state, status: g.status, turn: g.turn, winner: g.winner, ver: g.ver };
  Object.assign(g, { state, status, turn, winner, updated_at: Date.now() }); renderGame();
  const { data, error } = await Y.sb.rpc('game_save', { p_id: g.id, p_ver: old.ver, p_state: state, p_status: status, p_turn: turn, p_winner: winner });
  saving = false;
  if (error) {
    Object.assign(g, old);
    if (/conflict/i.test(error.message || '')) { Y.toast(nm(other()) + ' vừa đi, xem lại bàn nhé'); await loadOne(g.id); cur = games.find(x => x.id === g.id) || cur; }
    else Y.fail(error);
    renderGame(); return false;
  }
  g.ver = data;
  const gi = games.findIndex(x => x.id === g.id); if (gi >= 0) games[gi] = g; else games.unshift(g);
  renderGame(); renderHub(); badge();
  if (status === 'done') awardCoins();
  return true;
}
const myTurn = () => cur && cur.status === 'play' && cur.turn === Y.me && !saving;

/* ---------- Caro ---------- */
function caroWin(b, n, i) {
  const c = b[i]; if (c === '.') return null; const r = Math.floor(i / n), q = i % n;
  for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const line = [i];
    for (const s of [1, -1]) { let rr = r + dr * s, cc = q + dc * s; while (rr >= 0 && rr < n && cc >= 0 && cc < n && b[rr * n + cc] === c) { line.push(rr * n + cc); rr += dr * s; cc += dc * s; } }
    if (line.length >= 5) return line;
  }
  return null;
}
function caroView(g) {
  const s = st(g), n = s.n || 13, b = s.b || '.'.repeat(n * n), xs = g.created_by, win = s.last >= 0 ? caroWin(b, n, s.last) : null;
  return `<div class="card gboard"><div class="caro" style="grid-template-columns:repeat(${n},1fr)">${[...b].map((c, i) => `<button type="button" data-caro="${i}" class="${c === 'O' ? 'o' : ''}${i === s.last ? ' last' : ''}${win && win.includes(i) ? ' win' : ''}" aria-label="Ô ${i + 1}">${c === '.' ? '' : c}</button>`).join('')}</div></div>
    <p class="meta" style="text-align:center">${Y.esc(xs === Y.me ? 'Bạn' : nm(xs))} là X · ${Y.esc(xs === Y.me ? nm(other()) : 'bạn')} là O</p>`;
}
function caroMove(i) {
  if (!myTurn()) return; const s = st(cur), n = s.n || 13, b = [...(s.b || '.'.repeat(n * n))];
  if (b[i] !== '.') return;
  b[i] = cur.created_by === Y.me ? 'X' : 'O';
  const nb = b.join(''), ns = { ...s, b: nb, last: i };
  if (caroWin(nb, n, i)) commit(ns, { status: 'done', winner: Y.me });
  else if (!nb.includes('.')) commit(ns, { status: 'done', winner: 'draw' });
  else commit(ns, { turn: other() });
}

/* ---------- Nối chấm ---------- */
const DCOL = { 1: '#c95468', 2: '#7a55c4' }, DFILL = { 1: '#f9c6d0', 2: '#ddd0f6' };
const sn = s => s === 'p1' ? '1' : '2';
function dotsView(g) {
  const s = st(g), h = s.h || '0'.repeat(20), v = s.v || '0'.repeat(20), bx = s.bx || '0'.repeat(16);
  const P = i => 10 + i * 20; let out = '';
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const o = bx[r * 4 + c]; if (o !== '0') out += `<rect x="${P(c) + 1}" y="${P(r) + 1}" width="18" height="18" rx="2" fill="${DFILL[o]}"/><text x="${P(c) + 10}" y="${P(r) + 13.5}" text-anchor="middle" font-size="9" font-weight="800" font-family="sans-serif" fill="${DCOL[o]}">${o === sn(Y.me) ? 'B' : Y.esc(nm(o === '1' ? 'p1' : 'p2')).slice(0, 1).toUpperCase()}</text>`; }
  for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) { const o = h[r * 4 + c]; out += `<g class="e" data-dot="h${r * 4 + c}"><rect x="${P(c) + 2}" y="${P(r) - 5}" width="16" height="10" fill="transparent"/><line class="ln" x1="${P(c) + 2}" y1="${P(r)}" x2="${P(c) + 18}" y2="${P(r)}" stroke="${o === '0' ? '#f4dde1' : DCOL[o]}" stroke-width="${o === '0' ? 1.6 : 3}" stroke-linecap="round"${o === '0' ? ' stroke-dasharray="2 2"' : ''}/></g>`; }
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) { const o = v[r * 5 + c]; out += `<g class="e" data-dot="v${r * 5 + c}"><rect x="${P(c) - 5}" y="${P(r) + 2}" width="10" height="16" fill="transparent"/><line class="ln" x1="${P(c)}" y1="${P(r) + 2}" x2="${P(c)}" y2="${P(r) + 18}" stroke="${o === '0' ? '#f4dde1' : DCOL[o]}" stroke-width="${o === '0' ? 1.6 : 3}" stroke-linecap="round"${o === '0' ? ' stroke-dasharray="2 2"' : ''}/></g>`; }
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) out += `<circle cx="${P(c)}" cy="${P(r)}" r="2.4" fill="#5a2e38"/>`;
  const me = [...bx].filter(x => x === sn(Y.me)).length, he = [...bx].filter(x => x === sn(other())).length;
  return `<div class="res"><div><span class="meta">Bạn</span><b style="color:${DCOL[sn(Y.me)]}">${me} ô</b></div><div><span class="meta">${Y.esc(nm(other()))}</span><b style="color:${DCOL[sn(other())]}">${he} ô</b></div></div>
    <div class="card gboard dots"><svg viewBox="0 0 100 100">${out}</svg></div>`;
}
function dotsMove(id) {
  if (!myTurn()) return; const s = st(cur);
  const h = [...(s.h || '0'.repeat(20))], v = [...(s.v || '0'.repeat(20))], bx = [...(s.bx || '0'.repeat(16))];
  const k = id[0], i = +id.slice(1), arr = k === 'h' ? h : v; if (arr[i] !== '0') return;
  arr[i] = sn(Y.me); let got = 0;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    const j = r * 4 + c; if (bx[j] !== '0') continue;
    if (h[r * 4 + c] !== '0' && h[(r + 1) * 4 + c] !== '0' && v[r * 5 + c] !== '0' && v[r * 5 + c + 1] !== '0') { bx[j] = sn(Y.me); got++; }
  }
  const ns = { h: h.join(''), v: v.join(''), bx: bx.join('') };
  if (!bx.includes('0')) {
    const a = bx.filter(x => x === '1').length, b = 16 - a;
    commit(ns, { status: 'done', winner: a === b ? 'draw' : a > b ? 'p1' : 'p2' });
  } else commit(ns, { turn: got ? Y.me : other() });
}

/* ---------- Bắn tàu ---------- */
function fleet(r) {
  const used = new Set(), out = [];
  for (const len of [3, 2, 2]) {
    for (let t = 0; t < 200; t++) {
      const hz = r() < .5, row = Math.floor(r() * (hz ? 6 : 7 - len)), col = Math.floor(r() * (hz ? 7 - len : 6));
      const cells = Array.from({ length: len }, (_, k) => (row + (hz ? 0 : k)) * 6 + col + (hz ? k : 0));
      if (cells.every(c => !used.has(c))) { cells.forEach(c => used.add(c)); out.push(...cells); break; }
    }
  }
  return out;
}
function shipView(g) {
  const s = st(g), f = s.f || {}, sh = s.s || {}, mine = f[Y.me] || [], his = f[other()] || [], myShots = sh[Y.me] || [], hisShots = sh[other()] || [];
  const left = his.filter(c => !myShots.includes(c)).length, myLeft = mine.filter(c => !hisShots.includes(c)).length;
  const fresh = !(sh.p1 || []).length && !(sh.p2 || []).length && g.status === 'play';
  const target = Array.from({ length: 36 }, (_, i) => { const shot = myShots.includes(i), hit = shot && his.includes(i), sunk = g.status !== 'play' && his.includes(i);
    return `<button type="button" data-ship="${i}" class="${hit ? 'hit' : shot ? 'miss' : sunk ? 'boat' : ''}" aria-label="Ô ${i + 1}">${hit ? '✕' : shot ? '•' : ''}</button>`; }).join('');
  const own = Array.from({ length: 36 }, (_, i) => { const shot = hisShots.includes(i), boat = mine.includes(i);
    return `<span class="${boat && shot ? 'hit' : boat ? 'boat' : shot ? 'miss' : ''}">${boat && shot ? '✕' : shot ? '•' : ''}</span>`; }).join('');
  return `<div class="card gboard ship"><h4>Biển của ${Y.esc(nm(other()))} · còn ${left} ô tàu</h4><div class="sea">${target}</div>
    <h4 style="margin-top:14px">Biển của bạn · còn ${myLeft} ô tàu</h4><div class="sea mine">${own}</div>
    ${fresh ? '<div class="gacts" style="margin-top:10px"><button type="button" class="soft mini" data-reship="1">Xếp lại tàu của bạn</button></div>' : ''}</div>`;
}
function shipShot(i) {
  if (!myTurn()) return; const s = st(cur), sh = { p1: [...((s.s || {}).p1 || [])], p2: [...((s.s || {}).p2 || [])] };
  if (sh[Y.me].includes(i)) return;
  sh[Y.me].push(i); const his = (s.f || {})[other()] || [], hit = his.includes(i), ns = { ...s, s: sh };
  if (his.every(c => sh[Y.me].includes(c))) commit(ns, { status: 'done', winner: Y.me });
  else { commit(ns, { turn: hit ? Y.me : other() }); Y.toast(hit ? 'Trúng rồi! Bắn tiếp' : 'Trượt mất rồi'); }
}
function reship() {
  if (!cur || cur.status !== 'play' || saving) return; const s = st(cur);
  if (((s.s || {}).p1 || []).length || ((s.s || {}).p2 || []).length) return;
  const f = { ...(s.f || {}), [Y.me]: fleet(mul(Math.floor(Math.random() * 2147483647))) };
  commit({ ...s, f }, { turn: cur.turn });
}

/* ---------- Đoán chữ ---------- */
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
function wordView(g) {
  const s = st(g), w = s.w || '', d = s.d || w, gs = s.g || '', l = s.l ?? 6, setter = g.created_by === Y.me;
  const reveal = g.status !== 'play' || setter;
  const slots = [...w].map((ch, i) => ch === ' ' ? '<span class="sp"></span>' : `<span>${gs.includes(ch) ? Y.esc(d[i]) : reveal ? `<i style="font-style:normal;color:#e8b4be">${Y.esc(d[i])}</i>` : ''}</span>`).join('');
  let lives = ''; for (let i = 0; i < 6; i++) lives += `<svg viewBox="0 0 24 24" class="${i < l ? '' : 'off'}"><use href="#hrt"/></svg>`;
  const keys = [...ABC].map(ch => { const used = gs.includes(ch); return `<button type="button" data-key="${ch}" class="${used ? (w.includes(ch) ? 'ok' : 'no') : ''}"${used || setter || g.status !== 'play' ? ' disabled' : ''}>${ch}</button>`; }).join('');
  return `<div class="card gboard word">${s.h ? `<p class="hint">Gợi ý: ${Y.esc(s.h)}</p>` : ''}<div class="lives">${lives}</div><div class="slots">${slots}</div>
    ${setter && g.status === 'play' ? `<p class="meta" style="text-align:center">Bạn ra đề. Chờ ${Y.esc(nm(other()))} đoán nhé.</p>` : `<div class="keys">${keys}</div>`}</div>`;
}
function wordGuess(ch) {
  if (!myTurn()) return; const s = st(cur), gs = s.g || '';
  if (gs.includes(ch)) return;
  const g2 = gs + ch, ok = s.w.includes(ch), l = (s.l ?? 6) - (ok ? 0 : 1), ns = { ...s, g: g2, l };
  const solved = [...s.w].every(c => c === ' ' || g2.includes(c));
  if (solved) commit(ns, { status: 'done', winner: Y.me });
  else if (l <= 0) commit(ns, { status: 'done', winner: cur.created_by });
  else commit(ns, { turn: Y.me });
}

/* ---------- Thả 4 (7 cột × 6 hàng) ---------- */
function lineWin(b, W, H, i, need) {
  const c = b[i]; if (!c || c === '.') return null; const r = Math.floor(i / W), q = i % W;
  for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const line = [i];
    for (const sg of [1, -1]) { let rr = r + dr * sg, cc = q + dc * sg; while (rr >= 0 && rr < H && cc >= 0 && cc < W && b[rr * W + cc] === c) { line.push(rr * W + cc); rr += dr * sg; cc += dc * sg; } }
    if (line.length >= need) return line;
  }
  return null;
}
const ab = g => ({ [g.created_by]: 'a', [g.created_by === 'p1' ? 'p2' : 'p1']: 'b' });
function fourView(g) {
  const s = st(g), b = s.b || '.'.repeat(42), win = s.last >= 0 ? lineWin(b, 7, 6, s.last, 4) : null, me = ab(g)[Y.me];
  return `<div class="card gboard"><div class="four">${[...b].map((c, i) => `<button type="button" data-four="${i % 7}" class="${c === '.' ? '' : c}${i === s.last ? ' last' : ''}${win && win.includes(i) ? ' win' : ''}" aria-label="Cột ${i % 7 + 1}"></button>`).join('')}</div>
    <p class="meta" style="text-align:center;margin:8px 0 0">Bạn là quân ${me === 'a' ? 'hồng' : 'tím'} · chạm vào cột muốn thả</p></div>`;
}
function fourMove(col) {
  if (!myTurn()) return; const s = st(cur), b = [...(s.b || '.'.repeat(42))];
  let i = -1; for (let r = 5; r >= 0; r--) if (b[r * 7 + col] === '.') { i = r * 7 + col; break; }
  if (i < 0) { Y.toast('Cột này đầy rồi'); return; }
  b[i] = ab(cur)[Y.me]; const nb = b.join(''), ns = { ...s, b: nb, last: i };
  if (lineWin(nb, 7, 6, i, 4)) commit(ns, { status: 'done', winner: Y.me });
  else if (!nb.includes('.')) commit(ns, { status: 'done', winner: 'draw' });
  else commit(ns, { turn: other() });
}

/* ---------- Cờ lật (8×8) ---------- */
const D8 = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
function flipsAt(b, i, c) {
  if (b[i] !== '.') return []; const o = c === 'X' ? 'O' : 'X', r = Math.floor(i / 8), q = i % 8, out = [];
  for (const [dr, dc] of D8) {
    const run = []; let rr = r + dr, cc = q + dc;
    while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === o) { run.push(rr * 8 + cc); rr += dr; cc += dc; }
    if (run.length && rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === c) out.push(...run);
  }
  return out;
}
const flipMoves = (b, c) => [...Array(64).keys()].filter(i => flipsAt(b, i, c).length);
const flipChar = (g, s) => s === g.created_by ? 'X' : 'O';
function flipView(g) {
  const s = st(g), b = s.b || '', mc = flipChar(g, Y.me), hc = mc === 'X' ? 'O' : 'X', can = g.status === 'play' && g.turn === Y.me ? flipMoves(b, mc) : [];
  const cnt = c => [...b].filter(x => x === c).length, cls = c => c === 'X' ? 'a' : 'b';
  return `<div class="res"><div><span class="meta">Bạn</span><b style="color:${mc === 'X' ? '#c95468' : '#7a55c4'}">${cnt(mc)} quân</b></div><div><span class="meta">${Y.esc(nm(other()))}</span><b style="color:${hc === 'X' ? '#c95468' : '#7a55c4'}">${cnt(hc)} quân</b></div></div>
    ${s.pass && g.status === 'play' ? `<p class="meta" style="text-align:center;margin:0 0 6px">${Y.esc(s.pass === Y.me ? 'Bạn' : nm(s.pass))} không còn nước đi nên mất lượt</p>` : ''}
    <div class="card gboard"><div class="flip">${[...b].map((c, i) => `<button type="button" data-flip="${i}" class="${i === s.last ? 'last' : ''}" aria-label="Ô ${i + 1}">${c !== '.' ? `<i class="${cls(c)}"></i>` : can.includes(i) ? '<i class="can"></i>' : ''}</button>`).join('')}</div>
    <p class="meta" style="text-align:center;margin:8px 0 0">Bạn là quân ${mc === 'X' ? 'hồng' : 'tím'}${can.length ? ' · chấm nhỏ là chỗ đặt được' : ''}</p></div>`;
}
function flipMove(i) {
  if (!myTurn()) return; const s = st(cur), b = [...s.b], mc = flipChar(cur, Y.me), hc = mc === 'X' ? 'O' : 'X', f = flipsAt(s.b, i, mc);
  if (!f.length) { Y.toast('Ô này không kẹp được quân nào'); return; }
  b[i] = mc; f.forEach(j => { b[j] = mc; }); const nb = b.join('');
  const ns = { ...s, b: nb, last: i }; delete ns.pass;
  if (flipMoves(nb, hc).length) { commit(ns, { turn: other() }); return; }
  if (flipMoves(nb, mc).length) { ns.pass = other(); commit(ns, { turn: Y.me }); Y.toast(nm(other()) + ' không còn nước đi, bạn đi tiếp'); return; }
  const a = [...nb].filter(x => x === mc).length, z = [...nb].filter(x => x === hc).length;
  commit(ns, { status: 'done', winner: a === z ? 'draw' : a > z ? Y.me : other() });
}

/* ---------- Bốc que ---------- */
function nimView(g) {
  const s = st(g), n = s.n ?? 0, log = s.log || [], last = log[log.length - 1], mine = g.status === 'play' && g.turn === Y.me;
  return `<div class="card gboard" style="text-align:center"><b style="font:800 30px/1 'Baloo 2',sans-serif;color:var(--deeper)">Còn ${n} que</b>
    <p class="meta" style="margin:4px 0 0">Ai phải bốc que cuối cùng là thua</p>
    <div class="pile">${'<span></span>'.repeat(n)}</div>
    ${last ? `<p class="meta" style="margin:0 0 6px">${Y.esc(last.s === Y.me ? 'Bạn' : nm(last.s))} vừa bốc ${last.k} que</p>` : ''}
    ${g.status === 'play' ? `<div class="take">${[1, 2, 3].map(k => `<button type="button" data-nim="${k}"${!mine || k > n ? ' disabled' : ''}>Bốc ${k}</button>`).join('')}</div>` : ''}</div>`;
}
function nimMove(k) {
  if (!myTurn()) return; const s = st(cur), n = s.n ?? 0; if (k < 1 || k > 3 || k > n) return;
  const ns = { ...s, n: n - k, log: [...(s.log || []), { s: Y.me, k }].slice(-30) };
  if (ns.n === 0) commit(ns, { status: 'done', winner: other() }); else commit(ns, { turn: other() });
}

/* ---------- Oẳn tù tì ---------- */
const beats = (a, b) => (a - b + 3) % 3 === 1;
function rpsScore(g) {
  const a = picks(g, Y.me), b = picks(g, other()), n = Math.min(a.length, b.length); let me = 0, he = 0;
  for (let i = 0; i < n; i++) { if (beats(a[i], b[i])) me++; else if (beats(b[i], a[i])) he++; }
  return { a, b, n, me, he };
}
function rpsView(g) {
  const { a, b, n, me, he } = rpsScore(g), to = st(g).to || 3, nn = Y.esc(nm(other()));
  const hist = []; for (let i = n - 1; i >= Math.max(0, n - 5); i--) {
    const res = beats(a[i], b[i]) ? 'Bạn thắng' : beats(b[i], a[i]) ? nn + ' thắng' : 'Hoà';
    hist.push(`<li>${HAND[a[i]][1]}<b>${res}</b>${HAND[b[i]][1]}</li>`);
  }
  let act = '';
  if (g.status === 'play') act = a.length > b.length
    ? `<div class="wait">${HAND[a[a.length - 1]][1]}<span>Bạn ra ${HAND[a[a.length - 1]][0].toLowerCase()}. Chờ ${nn} ra tay…</span></div>`
    : `<p style="text-align:center;font-weight:700;margin:0 0 8px">${b.length > a.length ? nn + ' ra rồi, giấu kín. Tới bạn!' : 'Lượt ' + (n + 1) + ': bạn ra gì?'}</p><div class="pick">${HAND.map(([l, svg], k) => `<button type="button" data-rps="${k}">${svg}${l}</button>`).join('')}</div>`;
  return `<div class="res"><div><span class="meta">Bạn</span><b>${me}</b></div><div><span class="meta">${nn}</span><b>${he}</b></div></div>
    <div class="card gboard rps">${act}<p class="meta" style="text-align:center;margin:8px 0 0">Ai thắng ${to} lượt trước là thắng ván</p>${hist.length ? `<ul class="hist">${hist.join('')}</ul>` : ''}</div>`;
}
async function rpsPick(k) {
  if (!cur || cur.kind !== 'rps' || cur.status !== 'play' || saving) return;
  const mine = picks(cur, Y.me), his = picks(cur, other()); if (mine.length > his.length) return;
  saving = true; const id = cur.id;
  const { error } = await Y.sb.rpc('game_mine', { p_id: id, p_data: { p: [...mine, k].slice(-40), at: Date.now() } });
  saving = false;
  if (error) { Y.fail(error); return; }
  const g = await loadOne(id); if (cur && cur.id === id && g) cur = g;
  await rpsSettle(g); renderGame(); renderHub(); badge();
}
async function rpsSettle(g) {
  if (!g || g.kind !== 'rps' || g.status !== 'play') return;
  const sc = rpsScore(g), to = st(g).to || 3;
  let winner = null; if (sc.me >= to) winner = Y.me; else if (sc.he >= to) winner = other(); else if (sc.n >= 30) winner = sc.me === sc.he ? 'draw' : sc.me > sc.he ? Y.me : other();
  if (!winner) return;
  const { data, error } = await Y.sb.rpc('game_save', { p_id: g.id, p_ver: g.ver, p_state: g.state, p_status: 'done', p_turn: null, p_winner: winner });
  if (!error) { Object.assign(g, { status: 'done', winner, ver: data }); awardCoins(); }
  else { const x = await loadOne(g.id); if (x && cur && cur.id === x.id) cur = x; }
}

/* ---------- game cùng lúc ---------- */
function sudokuOf(seed) {
  const r = mul(seed), dig = shuf([1, 2, 3, 4, 5, 6], r);
  const rows = shuf([0, 1, 2], r).flatMap(b => shuf([0, 1], r).map(x => b * 2 + x));
  const cols = shuf([0, 1], r).flatMap(b => shuf([0, 1, 2], r).map(x => b * 3 + x));
  const sol = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const R = rows[i], C = cols[j]; sol.push(dig[(3 * (R % 2) + Math.floor(R / 2) + C) % 6]); }
  const hide = new Set(shuf([...Array(36).keys()], r).slice(0, 18));
  return { sol, giv: sol.map((v, i) => hide.has(i) ? 0 : v) };
}
const peers = i => { const r = Math.floor(i / 6), c = i % 6, br = r - r % 2, bc = c - c % 3, o = new Set();
  for (let k = 0; k < 6; k++) { o.add(r * 6 + k); o.add(k * 6 + c); } for (let a = 0; a < 2; a++) for (let b = 0; b < 3; b++) o.add((br + a) * 6 + bc + b); o.delete(i); return [...o]; };
// Lưu tiến độ trên máy để rời app (gọi điện, chuyển app) quay lại vẫn chơi tiếp. Đồng hồ vẫn chạy khi rời đi.
const RK = id => 'yeu-oi-race-' + id;
const raceLoad = id => { try { return JSON.parse(localStorage.getItem(RK(id)) || 'null'); } catch (e) { return null; } };
const raceSave = () => { if (!race || race.kind === 'cowboy') return; try { localStorage.setItem(RK(race.id), JSON.stringify({ w0: race.w0, pen: race.pen, val: race.val, next: race.next, got: race.got, tDone: race.tDone || 0 })); } catch (e) {} };
const raceDrop = id => { try { localStorage.removeItem(RK(id)); } catch (e) {} };
function raceStart() {
  const s = st(cur), k = cur.kind, sv = k === 'cowboy' ? null : raceLoad(cur.id), w0 = sv && sv.w0 > 0 && sv.w0 <= Date.now() ? sv.w0 : Date.now();
  race = { id: cur.id, kind: k, w0, t0: performance.now() - (Date.now() - w0), pen: (sv && +sv.pen) || 0 };
  if (k === 'sudoku') { const p = sudokuOf(s.seed); race.giv = p.giv; race.val = sv && Array.isArray(sv.val) && sv.val.length === 36 && p.giv.every((x, i) => !x || sv.val[i] === x) ? sv.val.map(x => +x || 0) : p.giv.slice(); sel = race.val.indexOf(0); }
  if (k === 'numbers') { race.grid = shuf([...Array(25).keys()].map(x => x + 1), mul(s.seed)); race.next = sv && sv.next >= 1 && sv.next <= 25 ? sv.next : 1; }
  if (k === 'memo') { race.deck = shuf([0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3, 4, 5, 6, 7], mul(s.seed)); race.got = sv && Array.isArray(sv.got) ? sv.got.filter(i => i >= 0 && i < 16) : []; race.open = []; }
  raceSave();
  if (k === 'cowboy') { const r = mul(s.seed); race.waits = [0, 1, 2].map(() => 1500 + Math.floor(r() * 2500)); race.round = 0; race.times = []; cowWait(); }
  renderGame(); tickTimer();
  if (k === 'sudoku' && sudoSolved()) raceDone(sv && +sv.tDone > 0 ? +sv.tDone : performance.now() - race.t0);
}
function tickTimer() {
  clearInterval(race && race.iv); if (!race || race.kind === 'cowboy') return;
  race.iv = setInterval(() => { const el = $('gTime'); if (!el || !race) { clearInterval(race && race.iv); return; } el.textContent = fmtT(performance.now() - race.t0 + race.pen); }, 100);
}
function cowWait() {
  race.phase = 'wait'; clearTimeout(race.to);
  race.to = setTimeout(() => { if (!race) return; race.phase = 'go'; race.tGo = performance.now(); paintCow(); try { navigator.vibrate && navigator.vibrate(60); } catch (e) {} }, race.waits[race.round]);
}
function paintCow(msg) {
  const el = $('gCow'); if (!el || !race) return;
  el.className = 'cow' + (race.phase === 'go' ? ' go' : '');
  el.innerHTML = race.phase === 'go' ? `<div>${ICON.cowboy}<b>BẮN!</b></div>` : `<div>${ICON.cowboy}<b style="font-size:30px">${msg || 'Chờ…'}</b><span>Lượt ${race.round + 1} / 3 · chờ chữ BẮN rồi chạm</span></div>`;
}
function cowTap() {
  if (!race || race.kind !== 'cowboy' || race.phase === 'pause') return;
  let t, msg;
  if (race.phase === 'wait') { clearTimeout(race.to); t = 1000; msg = 'Sớm quá! +1 giây'; }
  else { t = Math.round(performance.now() - race.tGo); msg = fmtT(t); }
  race.times.push(t); race.round++; race.phase = 'pause'; paintCow(msg);
  if (race.round >= 3) setTimeout(() => raceDone(race.times.reduce((a, b) => a + b, 0)), 900);
  else setTimeout(() => { if (race) { cowWait(); paintCow(); } }, 1100);
}
function numTap(n) {
  if (!race || race.kind !== 'numbers') return;
  if (n === race.next) { race.next++; raceSave(); const b = document.querySelector(`[data-num="${n}"]`); if (b) { b.classList.add('done'); b.disabled = true; } const nx = $('gNext'); if (nx) nx.textContent = race.next <= 25 ? 'Tìm số ' + race.next : 'Xong!'; if (race.next > 25) raceDone(performance.now() - race.t0 + race.pen); }
  else { race.pen += 1000; raceSave(); const g = document.querySelector('.nums'); if (g) { g.classList.remove('shake'); void g.offsetWidth; g.classList.add('shake'); } try { navigator.vibrate && navigator.vibrate(30); } catch (e) {} }
}
const sudoSolved = () => !!race && race.kind === 'sudoku' && race.val.every((x, i) => x && peers(i).every(p => race.val[p] !== x));
function sudoSet(v) {
  if (!race || race.kind !== 'sudoku' || race.sent || sel < 0 || race.giv[sel]) return;
  race.val[sel] = v; raceSave(); paintSudo();
  if (sudoSolved()) raceDone(performance.now() - race.t0);
}
function paintSudo() {
  const el = $('gSudo'); if (!el || !race) return;
  el.innerHTML = race.val.map((x, i) => { const bad = x && peers(i).some(p => race.val[p] === x), c = i % 6, r = Math.floor(i / 6);
    return `<button type="button" data-sudo="${i}" class="${race.giv[i] ? 'g' : ''}${c === 2 ? ' br' : ''}${r % 2 === 1 && r < 5 ? ' bb' : ''}${i === sel ? ' sel' : ''}${bad ? ' bad' : ''}${!bad && x && sel >= 0 && race.val[sel] === x && i !== sel ? ' same' : ''}">${x || ''}</button>`; }).join('');
}
function memoTap(i) {
  if (!race || race.kind !== 'memo' || race.busy || race.got.includes(i) || race.open.includes(i)) return;
  race.open.push(i); paintMemo();
  if (race.open.length < 2) return;
  const [x, y] = race.open;
  if (race.deck[x] === race.deck[y]) {
    race.got.push(x, y); race.open = []; raceSave(); paintMemo();
    if (race.got.length >= 16) setTimeout(() => raceDone(performance.now() - race.t0 + race.pen), 300);
  } else { race.busy = true; setTimeout(() => { if (!race || race.kind !== 'memo') return; race.open = []; race.busy = false; paintMemo(); }, 700); }
}
function paintMemo() {
  const el = $('gMemo'); if (!el || !race) return;
  el.innerHTML = race.deck.map((f, i) => { const got = race.got.includes(i), up = got || race.open.includes(i);
    return `<button type="button" data-memo="${i}" class="${got ? 'got' : up ? 'up' : 'back'}" aria-label="Thẻ ${i + 1}">${up ? FACES[f] : '<svg viewBox="0 0 24 24"><use href="#hrt"/></svg>'}</button>`; }).join('');
  const nx = $('gNext'); if (nx) nx.textContent = 'Đã tìm ' + race.got.length / 2 + ' / 8 cặp';
}
// iPhone mở lại app từ nền đôi khi làm lệnh gửi treo mãi: đặt hạn chờ, báo rõ trên bảng và cho nộp lại
const withTimeout = (p, ms) => Promise.race([Promise.resolve(p), new Promise((_, rej) => setTimeout(() => rej(new Error('Mạng chậm, chưa gửi được')), ms))]);
function subMsg(text, err) {
  const el = $('gSubmit'); if (!el) return;
  el.className = 'gsub' + (err ? ' err' : '');
  el.innerHTML = text ? `<span>${Y.esc(text)}</span>${err ? '<button type="button" data-resend="1">Nộp lại</button>' : ''}` : '';
}
async function raceDone(ms) {
  if (!race || race.sending) return;
  clearInterval(race.iv); clearTimeout(race.to);
  if (!race.tDone) race.tDone = Math.round(ms);
  race.sent = true; race.sending = true; raceSave();
  const id = race.id, t = race.tDone, tm = $('gTime'); if (tm) tm.textContent = fmtT(t);
  subMsg('Đúng hết rồi! Đang nộp kết quả…');
  let error = null;
  try { ({ error } = await withTimeout(Y.sb.rpc('game_mine', { p_id: id, p_data: { t, at: Date.now() } }), 15000)); } catch (e) { error = e; }
  if (!race || race.id !== id) return;
  race.sending = false;
  if (error && /kết thúc/i.test(error.message || '')) error = null; // ván đã xong ở máy kia: tải lại là thấy kết quả
  if (error) { subMsg('Bạn giải đúng rồi (' + fmtT(t) + ') nhưng chưa nộp được: ' + Y.errText(error), true); return; }
  raceDrop(id); race = null; Y.toast('Xong trong ' + fmtT(t));
  const g = await loadOne(id); if (cur && cur.id === id && g) cur = g;
  await settle(g); renderGame(); renderHub(); badge();
}
async function settle(g) {
  if (!g || g.status !== 'play' || !isRace(g)) return;
  const r = st(g).r || {}; if (!r.p1 || !r.p2) return;
  const winner = r.p1.t === r.p2.t ? 'draw' : r.p1.t < r.p2.t ? 'p1' : 'p2';
  const { data, error } = await Y.sb.rpc('game_save', { p_id: g.id, p_ver: g.ver, p_state: g.state, p_status: 'done', p_turn: null, p_winner: winner });
  if (!error) { Object.assign(g, { status: 'done', winner, ver: data }); awardCoins(); }
  else { const n = await loadOne(g.id); if (n && cur && cur.id === n.id) cur = n; }
}
function raceView(g) {
  const mineR = myRes(g), hisR = hisRes(g), n = Y.esc(nm(other()));
  if (race && race.id === g.id) {
    if (g.kind === 'cowboy') return `<div class="card gboard"><button type="button" class="cow" id="gCow" data-cow="1"></button></div>`;
    const top = `<div class="gsub" id="gSubmit"></div><div class="timer"><span id="gNext">${g.kind === 'numbers' ? 'Tìm số ' + race.next : g.kind === 'memo' ? 'Tìm 8 cặp giống nhau' : 'Mỗi hàng, cột, khối: 1–6 không trùng'}</span><b id="gTime">${fmtT(performance.now() - race.t0 + race.pen)}</b></div>`;
    if (g.kind === 'numbers') return `<div class="card gboard">${top}<div class="nums">${race.grid.map(x => `<button type="button" data-num="${x}" class="${x < race.next ? 'done' : ''}"${x < race.next ? ' disabled' : ''}>${x}</button>`).join('')}</div></div>`;
    if (g.kind === 'memo') return `<div class="card gboard">${top}<div class="memo" id="gMemo"></div></div>`;
    return `<div class="card gboard">${top}<div class="sudo" id="gSudo"></div><div class="npad">${[1, 2, 3, 4, 5, 6].map(x => `<button type="button" data-pad="${x}">${x}</button>`).join('')}<button type="button" class="del" data-pad="0" aria-label="Xoá số">⌫</button></div></div>`;
  }
  const done = g.status === 'done', w = g.winner, saved = g.kind !== 'cowboy' && !mineR && g.status === 'play' && raceLoad(g.id);
  if (g.status !== 'play') raceDrop(g.id);
  const cell = (label, r, s) => `<div class="${done && w === s ? 'win' : ''}"><span class="meta">${label}</span><b>${r ? (s === Y.me || mineR || done ? fmtT(r.t) : 'Đã xong') : 'Chưa chơi'}</b></div>`;
  return `<div class="card gboard" style="padding:16px;text-align:center"><div style="width:90px;margin:0 auto">${ICON[g.kind]}</div><p class="hint" style="margin:6px 0 0">${G[g.kind].d}</p>
    <div class="res">${cell('Bạn', mineR, Y.me)}${cell(n, hisR, other())}</div>
    ${!mineR && g.status === 'play' ? `<button type="button" data-start="1" style="width:100%">${saved ? 'Chơi tiếp' : 'Bắt đầu'}</button><p class="meta" style="margin:8px 0 0">${g.kind === 'cowboy' ? 'Rời trang giữa chừng thì chơi lại từ đầu.' : saved ? 'Đồng hồ vẫn chạy từ lúc bạn bắt đầu.' : 'Đồng hồ chạy ngay khi bấm, kể cả khi bạn rời app. Quay lại là chơi tiếp được.'}</p>` : mineR && !hisR && g.status === 'play' ? `<p class="meta" style="margin:0">Đang chờ ${n} chơi. Thời gian của bạn sẽ được giấu cho tới khi ${n} chơi xong.</p>` : ''}</div>`;
}

/* ---------- trang ván ---------- */
function renderGame() {
  if (!$('gBody') || !Y.couple || !Y.me) return;
  if (!cur) { $('gBody').innerHTML = '<div class="emptybox">Không tìm thấy ván này. Có thể ván đã bị xoá.</div>'; $('gChat').hidden = true; return; }
  if (race && race.id === cur.id && $('gBody').dataset.racing === cur.id) return; // đang chơi: không vẽ lại bàn
  const g = cur, mine = needsMe(g) && !isRace(g);
  const body = { caro: caroView, dots: dotsView, ship: shipView, word: wordView, four: fourView, flip: flipView, nim: nimView, rps: rpsView }[g.kind] || raceView;
  if (!G[g.kind]) { $('gBody').innerHTML = '<div class="emptybox">Ván này dùng trò chơi mới hơn. Mở lại app để cập nhật nhé.</div>'; return; }
  $('gBody').innerHTML = `<div class="ghd">${ICON[g.kind]}<div><h2>${G[g.kind].n}</h2><span class="meta">${Y.esc(g.created_by === Y.me ? 'Bạn mời ' + nm(other()) : nm(g.created_by) + ' mời bạn')} · ${Y.esc(Y.ago(g.at))}</span></div></div>
    <div style="text-align:center"><span class="gst${mine ? ' me' : ''}">${Y.esc(statusText(g))}${saving ? ' · đang lưu…' : ''}</span></div>${body(g)}
    <div class="gacts">${g.status === 'play' ? (race && race.id === g.id ? '' : `<button type="button" class="soft mini" data-gquit="1">Bỏ ván</button>`) : `<button type="button" data-gnew="${g.kind}">Chơi ván mới</button>`}</div>`;
  $('gBody').dataset.racing = race && race.id === g.id ? g.id : '';
  $('gChat').hidden = false;
  $('gQuick').innerHTML = ['Nhanh lên nè', 'Ván này dễ ợt', 'Thua rồi nha', 'Chơi thêm ván nữa'].map(t => `<button type="button" data-gq="${Y.esc(t)}">${Y.esc(t)}</button>`).join('');
  if (race && race.id === g.id) { if (g.kind === 'sudoku') paintSudo(); if (g.kind === 'cowboy') paintCow(); if (g.kind === 'memo') paintMemo(); }
}
function renderMsgs() {
  const el = $('gMsgs'); if (!el) return;
  el.innerHTML = msgs.length ? msgs.map(m => `<li class="${m.slot === Y.me ? 'mine' : ''}"><small>${Y.esc(m.slot === Y.me ? 'Bạn' : nm(m.slot))} · ${Y.esc(Y.ago(m.at))}</small>${Y.esc(m.text)}</li>`).join('') : '<li style="background:none;color:var(--soft);padding:0">Chưa có tin nào. Trêu nhau chút đi!</li>';
  el.scrollTop = el.scrollHeight;
}
async function sendMsg(text) {
  text = String(text || '').trim().slice(0, 200); if (!text || !cur) return;
  const row = { game_id: cur.id, couple_id: Y.couple.id, slot: Y.me, text, at: Date.now() };
  msgs.push({ ...row, id: 'tmp' + row.at }); renderMsgs(); $('gMsg').value = '';
  const { error } = await Y.sb.from('game_msgs').insert(row);
  if (error) { msgs = msgs.filter(m => m.id !== 'tmp' + row.at); renderMsgs(); Y.fail(error); }
}
$('gMsgForm').addEventListener('submit', e => { e.preventDefault(); sendMsg($('gMsg').value); });

async function openGame(id) {
  if (race && race.id !== id) { clearInterval(race.iv); clearTimeout(race.to); race = null; }
  cur = games.find(g => g.id === id) || null; msgs = []; sel = -1; renderMsgs();
  if (!cur && id) { const one = await loadOne(id); cur = games.find(g => g.id === id) || one; }
  renderGame(); loadMsgs();
  if (cur && cur.status === 'play' && isRace(cur)) settle(cur).then(() => renderGame());
  if (cur && cur.status === 'play' && cur.kind === 'rps') rpsSettle(cur).then(() => renderGame());
}

document.addEventListener('click', e => {
  const t = e.target.closest('[data-gnew],[data-caro],[data-dot],[data-ship],[data-reship],[data-key],[data-start],[data-num],[data-sudo],[data-pad],[data-cow],[data-gquit],[data-gq],[data-four],[data-flip],[data-nim],[data-rps],[data-memo],[data-resend]'); if (!t || !Y.couple) return;
  const d = t.dataset;
  if (d.gnew) { openNew(d.gnew); return; }
  if (d.caro) { caroMove(+d.caro); return; }
  if (d.dot) { dotsMove(d.dot); return; }
  if (d.ship) { if (!myTurn()) { Y.toast(cur && cur.status === 'play' ? 'Chưa tới lượt bạn' : 'Ván đã xong'); return; } shipShot(+d.ship); return; }
  if (d.reship) { reship(); return; }
  if (d.key) { wordGuess(d.key); return; }
  if (d.start) { raceStart(); return; }
  if (d.num) { numTap(+d.num); return; }
  if (d.resend) { if (race && race.tDone) raceDone(race.tDone); return; }
  if (d.sudo) { sel = +d.sudo; paintSudo(); return; }
  if (d.pad) { sudoSet(+d.pad); return; }
  if (d.cow) { cowTap(); return; }
  if (d.four) { if (!myTurn()) { Y.toast(cur && cur.status === 'play' ? 'Chưa tới lượt bạn' : 'Ván đã xong'); return; } fourMove(+d.four); return; }
  if (d.flip) { if (!myTurn()) { Y.toast(cur && cur.status === 'play' ? 'Chưa tới lượt bạn' : 'Ván đã xong'); return; } flipMove(+d.flip); return; }
  if (d.nim) { nimMove(+d.nim); return; }
  if (d.rps) { rpsPick(+d.rps); return; }
  if (d.memo) { memoTap(+d.memo); return; }
  if (d.gq) { sendMsg(d.gq); return; }
  if (d.gquit) {
    if (d.sure !== '1') { d.sure = '1'; t.textContent = 'Bấm lần nữa để bỏ'; setTimeout(() => { d.sure = ''; t.textContent = 'Bỏ ván'; }, 4000); return; }
    commit(st(cur), { status: 'cancel', turn: null, winner: null }).then(ok => { if (ok) Y.toast('Đã bỏ ván'); });
  }
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && race && race.tDone && !race.sending) raceDone(race.tDone); });
// Cao bồi: bắt chạm sớm nhất có thể
document.addEventListener('pointerdown', e => { if (race && race.kind === 'cowboy' && e.target.closest('#gCow')) { e.preventDefault(); cowTap(); } });
document.addEventListener('click', e => { if (e.target.closest('#gCow')) e.stopImmediatePropagation(); }, true);

Y.mods.push({
  pages: ['cung-nhau', 'game'],
  parent: { game: 'cung-nhau', 'tu-do': 'cung-nhau' },
  tables: {
    games: () => loadGames(),
    game_msgs: () => { if (cur && location.hash.startsWith('#game:')) loadMsgs(); }
  },
  load: () => loadGames(),
  render: () => { renderHub(); badge(); if (cur && location.hash.startsWith('#game:')) renderGame(); },
  route: (p, arg) => {
    if (p === 'game') openGame(arg);
    else { if (race) { clearInterval(race.iv); clearTimeout(race.to); race = null; } cur = null; }
    if (p === 'cung-nhau') renderHub();
  },
  reset: () => { games = []; cur = null; msgs = []; race = null; }
});
})();
