/* Yêu ơi – Tủ đồ: xu (kiếm khi chơi game, gửi khoảnh khắc…), đổi phụ kiện cho nhân vật. Nạp TRƯỚC app.js.
   Đồ mới là ảnh trong icons/do/<id>.webp; 14 món SVG cũ vẫn giữ để ai đã mua vẫn mặc được.
   Vị trí đeo tính theo % khung nhân vật (ANCHOR). Áo được cắt theo dáng nhân vật bằng mặt nạ icons/m-<pet>.png. */
(() => {
'use strict';
const Y = (window.YO = window.YO || { mods: [] });
const $ = id => document.getElementById(id);
const START = 50;
let rows = {}, view = 'me', trying = null;

// Thứ tự trong cửa hàng. Mục 'eyes' gồm cả kính và bờm/cài tóc (món có at:'hat' dùng chỗ gắn của mũ).
const SLOTS = [['hat', 'Mũ', 'đội'], ['eyes', 'Kính & cài tóc', 'đeo'], ['neck', 'Cổ', 'quàng'], ['body', 'Áo', 'mặc'], ['hand', 'Tay', 'cầm']];
const DRAW = ['body', 'neck', 'eyes', 'hat', 'hand']; // thứ tự vẽ: áo dưới cùng, đồ cầm tay trên cùng
const S = (b, vb = '0 0 100 100') => `<svg viewBox="${vb}" aria-hidden="true">${b}</svg>`;
const ITEMS = [
  { id: 'com', slot: 'hat', name: 'Mũ cói', price: 35, ax: 50, ay: 62, m: 1.25 },
  { id: 'lenbong', slot: 'hat', name: 'Mũ len bông', price: 35, ax: 50, ay: 65, m: 1.05 },
  { id: 'mam', slot: 'hat', name: 'Mũ mầm non', price: 30, ax: 50, ay: 60, m: 1.05 },
  { id: 'tiec', slot: 'hat', name: 'Mũ sinh nhật', price: 25, ax: 50, ay: 90, m: 0.5 },
  { id: 'vit', slot: 'hat', name: 'Mũ lưỡi vịt', price: 40, ax: 50, ay: 62, m: 1.0 },
  { id: 'phuthuy', slot: 'hat', name: 'Mũ phù thủy', price: 50, ax: 50, ay: 78, m: 1.15 },
  { id: 'caoboi', slot: 'hat', name: 'Mũ cao bồi', price: 50, ax: 50, ay: 68, m: 1.2 },
  { id: 'thuythu', slot: 'hat', name: 'Mũ thủy thủ', price: 40, ax: 50, ay: 60, m: 0.95 },
  { id: 'noi', slot: 'hat', name: 'Mũ nồi nâu', price: 35, ax: 50, ay: 55, m: 0.95 },
  { id: 'khandong', slot: 'hat', name: 'Khăn đóng Tết', price: 45, ax: 50, ay: 72, m: 1.0 },
  { id: 'santa', slot: 'hat', name: 'Mũ ông già Noel', price: 45, ax: 50, ay: 60, m: 1.05 },
  { id: 'nobi', slot: 'neck', name: 'Nơ chấm bi', price: 25, ax: 50, ay: 50, m: 0.55 },
  { id: 'cavatxanh', slot: 'neck', name: 'Cà vạt xanh', price: 30, ax: 50, ay: 12, m: 0.3 },
  { id: 'nohong', slot: 'neck', name: 'Nơ hồng to', price: 25, ax: 50, ay: 50, m: 0.55 },
  { id: 'noden', slot: 'neck', name: 'Nơ đen', price: 25, ax: 50, ay: 50, m: 0.55 },
  { id: 'cavatvang', slot: 'neck', name: 'Cà vạt vàng', price: 30, ax: 50, ay: 12, m: 0.3 },
  { id: 'khando', slot: 'neck', name: 'Khăn len đỏ', price: 40, ax: 45, ay: 10, m: 0.75 },
  { id: 'khansoc', slot: 'neck', name: 'Khăn sọc', price: 40, ax: 45, ay: 10, m: 0.75 },
  { id: 'khantg', slot: 'neck', name: 'Khăn tam giác', price: 30, ax: 50, ay: 15, m: 0.85 },
  { id: 'gongtron', slot: 'eyes', name: 'Kính gọng tròn', price: 30, ax: 50, ay: 50, m: 0.98 },
  { id: 'kinhtim', slot: 'eyes', name: 'Kính tim hồng', price: 40, ax: 50, ay: 50, m: 0.98 },
  { id: 'kinhsao', slot: 'eyes', name: 'Kính ngôi sao', price: 45, ax: 50, ay: 50, m: 0.98 },
  { id: 'taimeo', slot: 'eyes', name: 'Bờm tai mèo', price: 35, ax: 50, ay: 50, m: 0.95, at: 'hat' },
  { id: 'vonghoa', slot: 'eyes', name: 'Vòng hoa', price: 40, ax: 50, ay: 40, m: 1.0, at: 'hat' },
  { id: 'vuongmien', slot: 'eyes', name: 'Vương miện', price: 60, ax: 50, ay: 60, m: 0.6, at: 'hat' },
  { id: 'tuanloc', slot: 'eyes', name: 'Bờm tuần lộc', price: 40, ax: 50, ay: 62, m: 1.1, at: 'hat' },
  { id: 'bomno', slot: 'eyes', name: 'Bờm nơ', price: 30, ax: 50, ay: 45, m: 1.0, at: 'hat' },
  { id: 'bittai', slot: 'eyes', name: 'Bịt tai lông', price: 35, ax: 50, ay: 14, m: 1.25, at: 'hat' },
  { id: 'hoacuc', slot: 'hand', name: 'Hoa cúc', price: 20, ax: 38, ay: 95, m: 0.8 },
  { id: 'keomut', slot: 'hand', name: 'Kẹo mút', price: 20, ax: 12, ay: 95, m: 0.8 },
  { id: 'bongtim', slot: 'hand', name: 'Bóng tim', price: 25, ax: 40, ay: 97, m: 0.9 },
  { id: 'kem', slot: 'hand', name: 'Kem ốc quế', price: 25, ax: 40, ay: 90, m: 0.7 },
  { id: 'hopqua', slot: 'hand', name: 'Hộp quà', price: 35, ax: 50, ay: 60, m: 0.9 },
  { id: 'dua', slot: 'hand', name: 'Đũa phép', price: 45, ax: 8, ay: 95, m: 0.9 },
  { id: 'lixi', slot: 'hand', name: 'Bao lì xì', price: 30, ax: 50, ay: 60, m: 0.8 },
  { id: 'giohoa', slot: 'hand', name: 'Giỏ hoa', price: 40, ax: 50, ay: 60, m: 1.0 },
  { id: 'phaovit', slot: 'hand', name: 'Phao vịt', price: 35, ax: 50, ay: 50, m: 1.2 },
  { id: 'gang', slot: 'hand', name: 'Găng tay len', price: 30, ax: 50, ay: 50, m: 0.9 },
  { id: 'canhdao', slot: 'hand', name: 'Cành đào', price: 35, ax: 20, ay: 90, m: 1.0 },
  { id: 'tatnoel', slot: 'hand', name: 'Tất Noel', price: 30, ax: 50, ay: 50, m: 0.8 },
  { id: 'bingo', slot: 'hand', name: 'Giỏ bí ngô', price: 35, ax: 50, ay: 40, m: 0.9 },
  { id: 'ongsao', slot: 'hand', name: 'Đèn ông sao', price: 40, ax: 50, ay: 82, m: 0.8 },
  { id: 'banhtt', slot: 'hand', name: 'Bánh trung thu', price: 30, ax: 50, ay: 50, m: 0.7 },
  { id: 'cupcake', slot: 'hand', name: 'Bánh kem nhỏ', price: 30, ax: 50, ay: 60, m: 0.7 },
  { id: 'socola', slot: 'hand', name: 'Hộp sô-cô-la', price: 35, ax: 50, ay: 50, m: 0.9 },
  { id: 'vayxuan', slot: 'body', name: 'Váy hoa xuân', price: 70, ax: 50, ay: 8, m: 1.0 },
  { id: 'khoacxuan', slot: 'body', name: 'Áo khoác xuân', price: 70, ax: 50, ay: 8, m: 1.0 },
  { id: 'thuythu2', slot: 'body', name: 'Đồ thủy thủ', price: 70, ax: 50, ay: 8, m: 1.0 },
  { id: 'aohoa', slot: 'body', name: 'Áo hoa đi biển', price: 60, ax: 50, ay: 8, m: 1.0 },
  { id: 'mangto', slot: 'body', name: 'Áo măng tô', price: 80, ax: 50, ay: 8, m: 1.0 },
  { id: 'gile', slot: 'body', name: 'Áo len gi lê', price: 70, ax: 50, ay: 8, m: 1.0 },
  { id: 'aophao', slot: 'body', name: 'Áo phao hồng', price: 80, ax: 50, ay: 8, m: 1.0 },
  { id: 'aolong', slot: 'body', name: 'Áo lông cừu', price: 80, ax: 50, ay: -6, m: 0.95 },
  { id: 'aodai', slot: 'body', name: 'Áo dài Tết', price: 90, ax: 50, ay: 8, m: 1.0 },
  { id: 'donoel', slot: 'body', name: 'Đồ Noel', price: 90, ax: 50, ay: 8, m: 1.0 },
  { id: 'choang', slot: 'body', name: 'Áo choàng phù thủy', price: 90, ax: 50, ay: 8, m: 1.0 },
  { id: 'dotrungthu', slot: 'body', name: 'Đồ Trung thu', price: 90, ax: 50, ay: 8, m: 1.0 },
  { id: 'vaysn', slot: 'body', name: 'Váy sinh nhật', price: 90, ax: 50, ay: 8, m: 1.0 },
  // ---- 14 món SVG cũ ----
  { id: 'noel', slot: 'hat', name: 'Mũ Noel', price: 40, ax: 47, ay: 80, m: 1.1, svg: S('<path d="M14 74 C24 40 46 14 74 18 c10 2 14 12 10 22 L78 74z" fill="#e2414f"/><path d="M74 18c10 2 14 12 10 22" fill="none" stroke="#b72c3a" stroke-width="3"/><circle cx="84" cy="44" r="10" fill="#fff"/><rect x="8" y="68" width="78" height="18" rx="9" fill="#fff"/>') },
  { id: 'len', slot: 'hat', name: 'Mũ len', price: 30, ax: 50, ay: 76, m: 1, svg: S('<path d="M12 72a38 40 0 0 1 76 0z" fill="#7cc5c9"/><path d="M28 40q22-14 44 0M20 56q30-16 60 0" fill="none" stroke="#5aa9ae" stroke-width="5"/><circle cx="50" cy="24" r="11" fill="#ffd86b"/><rect x="8" y="66" width="84" height="18" rx="9" fill="#5aa9ae"/><path d="M18 70v10M30 70v10M42 70v10M54 70v10M66 70v10M78 70v10" stroke="#7cc5c9" stroke-width="4"/>') },
  { id: 'no', slot: 'hat', name: 'Nơ hồng', price: 20, ax: 50, ay: 66, m: 0.72, svg: S('<path d="M50 50 L12 26 Q4 50 12 74z" fill="#f48aa6"/><path d="M50 50 L88 26 Q96 50 88 74z" fill="#f48aa6"/><path d="M50 50 L20 34 Q16 50 20 66zM50 50 L80 34 Q84 50 80 66z" fill="#f9b4c6"/><rect x="40" y="38" width="20" height="24" rx="8" fill="#e0607f"/>') },
  { id: 'kep', slot: 'hat', name: 'Mũ lưỡi trai', price: 50, ax: 44, ay: 66, m: 1.1, svg: S('<path d="M16 66a34 34 0 0 1 68 0z" fill="#f2a541"/><path d="M50 32v34M34 38q-6 14-6 28M66 38q6 14 6 28" stroke="#d98a24" stroke-width="3" fill="none"/><path d="M52 64 h44 q4 0 2 6 q-2 6-10 6 H50z" fill="#d98a24"/><circle cx="50" cy="32" r="5" fill="#d98a24"/>') },
  { id: 'vuong', slot: 'hat', name: 'Mũ tốt nghiệp', price: 80, ax: 50, ay: 70, m: 1.15, svg: S('<path d="M50 20 L96 40 L50 60 L4 40z" fill="#3b3550"/><path d="M24 50v18q26 14 52 0V50L50 60z" fill="#4b4466"/><path d="M50 40 L84 50 v20" stroke="#ffd86b" stroke-width="3" fill="none"/><circle cx="84" cy="74" r="5" fill="#ffd86b"/>') },
  { id: 'tron', slot: 'eyes', name: 'Kính tròn', price: 30, ax: 50, ay: 50, m: 1, svg: S('<circle cx="28" cy="50" r="17" fill="#ffffff55" stroke="#5a2e38" stroke-width="6"/><circle cx="72" cy="50" r="17" fill="#ffffff55" stroke="#5a2e38" stroke-width="6"/><path d="M45 48q5-5 10 0M11 46 L2 42M89 46 L98 42" stroke="#5a2e38" stroke-width="5" fill="none" stroke-linecap="round"/>') },
  { id: 'tim', slot: 'eyes', name: 'Kính trái tim', price: 40, ax: 50, ay: 48, m: 1, svg: S('<path d="M28 68s-20-12-20-26c0-8 6-13 12-13 4 0 7 2 8 5 1-3 4-5 8-5 6 0 12 5 12 13 0 14-20 26-20 26z" fill="#ff5f8a" stroke="#c0335c" stroke-width="3"/><path d="M72 68s-20-12-20-26c0-8 6-13 12-13 4 0 7 2 8 5 1-3 4-5 8-5 6 0 12 5 12 13 0 14-20 26-20 26z" fill="#ff5f8a" stroke="#c0335c" stroke-width="3"/><path d="M46 44q4-4 8 0" stroke="#c0335c" stroke-width="4" fill="none"/><path d="M18 40q4-5 9-5M62 40q4-5 9-5" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>') },
  { id: 'ram', slot: 'eyes', name: 'Kính râm', price: 50, ax: 50, ay: 52, m: 1, svg: S('<path d="M6 40h40l-3 18q-2 10-17 10Q10 68 8 56zM54 40h40l-2 16q-2 12-18 12-15 0-17-10z" fill="#2b2633"/><path d="M46 44h8" stroke="#2b2633" stroke-width="5"/><path d="M14 46l10 0M62 46l10 0" stroke="#ffffff88" stroke-width="4" stroke-linecap="round"/>') },
  { id: 'khan', slot: 'neck', name: 'Khăn quàng', price: 40, ax: 50, ay: 52, m: 0.92, svg: S('<path d="M8 36q42 22 84 0v16q-42 22-84 0z" fill="#e2414f"/><path d="M60 50 L72 92 H54 L50 56z" fill="#c9323f"/><path d="M14 44v10M26 48v10M38 51v10M62 51v10M74 48v10M86 44v10" stroke="#fff" stroke-width="3" opacity=".6"/><path d="M56 80h14M57 86h14" stroke="#fff" stroke-width="3" opacity=".6"/>') },
  { id: 'noco', slot: 'neck', name: 'Nơ cổ', price: 25, ax: 50, ay: 50, m: 0.62, svg: S('<path d="M50 50 L12 30 V70z" fill="#5a7bd8"/><path d="M50 50 L88 30 V70z" fill="#5a7bd8"/><circle cx="50" cy="50" r="10" fill="#3d5cb5"/><circle cx="26" cy="46" r="3" fill="#fff"/><circle cx="74" cy="56" r="3" fill="#fff"/><circle cx="24" cy="60" r="3" fill="#fff"/><circle cx="76" cy="42" r="3" fill="#fff"/>') },
  { id: 'chuong', slot: 'neck', name: 'Vòng chuông', price: 30, ax: 50, ay: 42, m: 0.9, svg: S('<path d="M8 30q42 24 84 0" stroke="#e2414f" stroke-width="10" fill="none" stroke-linecap="round"/><circle cx="50" cy="58" r="15" fill="#ffd34d" stroke="#d9a520" stroke-width="3"/><path d="M38 56h24" stroke="#d9a520" stroke-width="3"/><circle cx="50" cy="66" r="3" fill="#8a6200"/>') },
  { id: 'bong', slot: 'hand', name: 'Bóng bay', price: 30, ax: 50, ay: 96, m: 1, svg: S('<path d="M50 6c-16 0-26 12-26 26 0 18 18 30 26 34 8-4 26-16 26-34C76 18 66 6 50 6z" fill="#ff7896"/><path d="M38 20q-6 6-6 14" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/><path d="M46 66h8l-4 6z" fill="#e05676"/><path d="M50 72q-8 10 0 18t0 10" stroke="#9a6b74" stroke-width="2" fill="none"/>') },
  { id: 'hoa', slot: 'hand', name: 'Bó hoa', price: 50, ax: 50, ay: 88, m: 1.1, svg: S('<path d="M34 52 L50 96 L66 52z" fill="#a8d5a2"/><path d="M42 52 L50 96 L58 52" fill="#8cc485"/><circle cx="36" cy="38" r="12" fill="#ff8fab"/><circle cx="64" cy="38" r="12" fill="#ffb3c6"/><circle cx="50" cy="26" r="13" fill="#ff6f91"/><circle cx="50" cy="44" r="11" fill="#ffd1dc"/><circle cx="36" cy="38" r="4" fill="#ffd86b"/><circle cx="64" cy="38" r="4" fill="#ffd86b"/><circle cx="50" cy="26" r="4" fill="#ffd86b"/>') },
  { id: 'tra', slot: 'hand', name: 'Trà sữa', price: 35, ax: 50, ay: 70, m: 0.8, svg: S('<path d="M24 30h52l-7 62H31z" fill="#f3e3cf" stroke="#c9a27a" stroke-width="3"/><path d="M27 54h46l-4 38H31z" fill="#c69468"/><circle cx="38" cy="82" r="4" fill="#5a3a2a"/><circle cx="50" cy="86" r="4" fill="#5a3a2a"/><circle cx="62" cy="81" r="4" fill="#5a3a2a"/><rect x="20" y="24" width="60" height="9" rx="4" fill="#f48aa6"/><path d="M56 26 L66 2" stroke="#f48aa6" stroke-width="6" stroke-linecap="round"/>') }
];
const item = id => ITEMS.find(i => i.id === id);
const pic = it => it.svg || `<img src="icons/do/${it.id}.webp" alt="" draggable="false">`;
// Chỗ gắn đồ trên từng nhân vật, tính theo % khung vuông chứa hình (hình SVG 120×110 nằm giữa khung, lệch xuống 4,17%).
// Mỗi mục: [x, y, cỡ, góc xoay]. Mũ: điểm giữa đỉnh đầu, cỡ = bề ngang mũ. Kính: điểm giữa hai mắt, cỡ = khoảng cách hai mắt.
// Cổ: giữa cổ, cỡ = bề ngang khăn. Tay: chỗ cầm đồ, cỡ = bề ngang món đồ. Món đồ được gắn bằng điểm (ax, ay) của chính nó.
// Áo: điểm giữa cổ áo, cỡ = bề ngang áo (phần thừa ngoài thân bị mặt nạ cắt đi).
const ANCHOR = {
  snake: { hat: [43, 12, 46, -6], eyes: [45, 23, 21, -16], neck: [44, 45, 34, -3], hand: [80, 40, 26, 0], body: [44, 44, 32, 0] },
  dragon: { hat: [49, 17, 46, -4], eyes: [34.3, 42.6, 17.4, 0], neck: [38, 55, 34, 0], hand: [19, 64, 26, -10], body: [38, 55, 44, 0] },
  capy: { hat: [50.8, 26, 46, 0], eyes: [50.8, 39.2, 28.3, 0], neck: [51, 67, 56, 0], hand: [80, 72, 30, 0], body: [51, 66, 76, 0] },
  cat: { hat: [50, 29.5, 42, 0], eyes: [50, 50.8, 23.3, 0], neck: [50, 70, 50, 0], hand: [78, 75, 28, 0], body: [50, 64, 72, 0] },
  bunny: { hat: [50, 32.5, 40, 0], eyes: [50, 59.2, 21.7, 0], neck: [50, 76, 48, 0], hand: [78, 78, 28, 0], body: [50, 70, 66, 0] },
  bear: { hat: [50, 29.5, 46, 0], eyes: [50, 52.5, 26.7, 0], neck: [50, 80, 54, 0], hand: [79, 76, 30, 0], body: [50, 79, 74, 0] },
  dog: { hat: [50, 29.5, 44, 0], eyes: [50.4, 52.5, 25.8, 0], neck: [50, 80, 52, 0], hand: [79, 76, 30, 0], body: [50, 79, 74, 0] },
  chick: { hat: [50, 24.5, 42, 0], eyes: [50, 52.5, 21.7, 0], neck: [50, 74.5, 48, 0], hand: [80, 70, 26, 0], body: [50, 67, 72, 0] }
};
// Trên vòng tròn ảnh đại diện ở trang chủ: mũ trên đỉnh, cổ ở dưới, tay ở góc. Kính không đeo lên ảnh thật.
const HERO = { hat: [50, 2, 37, -8], neck: [50, 98, 32, 0], hand: [6, 86, 20, -10] };

document.head.insertAdjacentHTML('beforeend', `<style>
.wear{position:absolute;inset:0;pointer-events:none;z-index:2}
.wear i{position:absolute;display:block;filter:drop-shadow(0 2px 2px #5a2e3826)}
.wear i svg,.wear i img{display:block;width:100%;height:auto}
.wear .wbody{position:absolute;inset:0;-webkit-mask-size:100% 100%;mask-size:100% 100%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat}
.wear .wbody i{filter:none}
.closet{position:relative;background:radial-gradient(circle at 50% 70%,#fff 0 40%,#f9e1e1 75%);border-radius:28px;padding:16px;box-shadow:0 6px 20px #e07a8b1f;margin-bottom:14px;text-align:center}
.coin{display:inline-flex;align-items:center;gap:6px;background:#fff4cf;color:#8a6200;font-weight:800;border-radius:99px;padding:4px 12px 4px 6px;font-size:15px;box-shadow:0 2px 0 #f0d98a}
.coin svg{width:22px;height:22px}.closet .coin{position:absolute;top:14px;right:14px}
.fig{position:relative;width:min(62vw,240px);aspect-ratio:1;margin:18px auto 6px}
.fig>img,.fig>svg{width:100%;height:100%;object-fit:contain;display:block}
.closet h3{margin:6px 0 2px;color:var(--deeper)}
.tacts{display:flex;gap:10px;justify-content:center;margin-top:10px;flex-wrap:wrap;min-height:44px}
.citems{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.citem{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 6px 8px;border-radius:20px;background:var(--white);color:var(--ink);box-shadow:0 3px 0 var(--p3);border:2.5px solid transparent;min-height:0;font-weight:600;font-size:13px;line-height:1.25}
.citem:active{box-shadow:0 1px 0 var(--p3)}.citem.on{border-color:var(--deep)}
.citem .ci{width:56px;height:56px;display:grid;place-items:center}.citem .ci svg{width:100%;height:auto;max-height:56px}.citem .ci img{max-width:100%;max-height:56px;object-fit:contain}
.citem .pr{font-size:12px;font-weight:700;color:#8a6200}.citem .pr.own{color:var(--soft)}.citem .pr.worn{color:var(--deeper)}
.csec{display:flex;align-items:center;gap:8px;margin:16px 2px 8px}.csec h3{margin:0;color:var(--deeper)}.csec .meta{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.csec button{min-height:34px;padding:0 14px;font-size:14px}
.howcoin{font-size:14px;color:var(--soft);margin:14px 4px 0;line-height:1.6}
</style>`);
const COIN = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#ffd34d" stroke="#d9a520" stroke-width="2"/><path d="M12 7v10M9.5 9.5h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4" stroke="#a87a00" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>';

document.querySelector('main').insertAdjacentHTML('beforeend', `
<section class="page" id="p-tu-do"><a class="backl" href="#cung-nhau"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>Cùng nhau</a>
  <h2>Tủ đồ</h2>
  <div class="seg" id="cWho"></div>
  <div class="closet" id="cFig"></div>
  <div id="cShop"><p class="meta" style="margin:0 4px 6px">Mỗi mục chỉ mặc được 1 món. Chọn món khác trong cùng mục là đổi món đó ra.</p><div id="cItems"></div>
  <p class="howcoin">Kiếm xu: thắng một ván +10, chơi xong một ván +5, gửi khoảnh khắc +3, làm xong một điều muốn làm +5, chạm "Nhớ quá" +1 mỗi ngày.</p></div>
</section>`);

const rowOf = s => rows[s] || { coins: START, owned: [], wear: {} };
const wearOf = s => { const w = rowOf(s).wear || {}; const o = {}; SLOTS.forEach(([k]) => { if (item(w[k]) && item(w[k]).slot === k) o[k] = w[k]; }); return o; };
function one(it, a, k, hero) {
  // kính: hai tròng cách nhau 44% bề ngang món đồ, nên bề ngang ≈ khoảng cách hai mắt / 0,44 (thu nhỏ 10% cho đỡ to)
  const wd = (k === 'eyes' && !it.at && !hero ? a[2] / 0.44 * 0.9 : a[2]) * it.m, ax = hero ? 50 : it.ax, ay = hero ? 50 : it.ay;
  return `<i style="left:${a[0]}%;top:${a[1]}%;width:${wd.toFixed(1)}%;transform-origin:${ax}% ${ay}%;transform:translate(${-ax}%,${-ay}%) rotate(${a[3] || 0}deg)">${pic(it)}</i>`;
}
function layer(w, s, ctx) {
  const hero = ctx === 'hero', pet = Y.pet(s), A = hero ? HERO : (ANCHOR[pet] || ANCHOR.bear);
  const out = DRAW.map(k => {
    const it = item(w[k]), a = it && A[it.at || k]; if (!it || !a) return '';
    if (k !== 'body') return one(it, a, k, hero);
    const m = `url(icons/m-${ANCHOR[pet] ? pet : 'bear'}.png)`;
    return `<span class="wbody" style="-webkit-mask-image:${m};mask-image:${m}">${one(it, a, k, hero)}</span>`;
  }).join('');
  return out ? `<span class="wear">${out}</span>` : '';
}
Y.wearHtml = (s, ctx) => { const w = wearOf(s); if (ctx === 'hero') { delete w.eyes; delete w.body; } return layer(w, s, ctx); };

async function loadCloset() {
  if (!Y.couple) return;
  const { data, error } = await Y.sb.from('closet').select('slot,coins,owned,wear').eq('couple_id', Y.couple.id);
  if (error || !data) return;
  rows = {}; data.forEach(r => { rows[r.slot] = { coins: +r.coins || 0, owned: Array.isArray(r.owned) ? r.owned : [], wear: r.wear && typeof r.wear === 'object' ? r.wear : {} }; });
  render(); if (Y.renderHero && Y.couple) Y.renderHero();
}
async function save(patch) {
  const me = Y.me, had = !!rows[me], cur = rowOf(me), next = { ...cur, ...patch };
  rows[me] = next; render();
  const body = { coins: next.coins, owned: next.owned, wear: next.wear };
  const q = had ? Y.sb.from('closet').update(body).eq('couple_id', Y.couple.id).eq('slot', me)
    : Y.sb.from('closet').insert({ couple_id: Y.couple.id, slot: me, ...body });
  const { error } = await q;
  if (error) { if (had) rows[me] = cur; else delete rows[me]; render(); Y.fail(error); return false; }
  return true;
}
// Cộng xu một lần cho mỗi "tag" (vd. game:<id>:win). Ghi nhớ trong wear._g.
let chain = Promise.resolve();
Y.earn = (n, tag) => (chain = chain.then(async () => {
  if (!Y.couple || !Y.me) return;
  const cur = rowOf(Y.me), g = Array.isArray((cur.wear || {})._g) ? cur.wear._g : [];
  if (tag && g.includes(tag)) return;
  const ok = await save({ coins: Math.min(99999, cur.coins + n), wear: { ...(cur.wear || {}), _g: tag ? [...g, tag].slice(-300) : g } });
  if (ok) Y.toast('+' + n + ' xu');
}).catch(() => {}));
Y.coins = () => rowOf(Y.me).coins;

function render() {
  if (!$('cFig') || !Y.couple || !Y.me) return;
  const s = view === 'me' ? Y.me : Y.other, own = s === Y.me, r = rowOf(s), w = wearOf(s);
  if (own && trying) w[item(trying).slot] = trying;
  $('cWho').innerHTML = `<button type="button" data-cwho="me" class="${view === 'me' ? 'on' : ''}">Của bạn</button><button type="button" data-cwho="other" class="${view !== 'me' ? 'on' : ''}">Của ${Y.esc(Y.nameOf(Y.other))}</button>`;
  let acts = '';
  if (own && trying) {
    const it = item(trying), has = r.owned.includes(it.id), worn = (r.wear || {})[it.slot] === it.id;
    acts = `<button type="button" class="soft" data-ctry="">Bỏ thử</button>` + (has ? (worn ? `<button type="button" data-cwear="">Tháo ${Y.esc(it.name.toLowerCase())}</button>` : `<button type="button" data-cwear="${it.id}">Đeo ngay</button>`)
      : r.coins >= it.price ? `<button type="button" data-cbuy="${it.id}">Đổi ${it.price} xu</button>` : `<button type="button" disabled>Thiếu ${it.price - r.coins} xu</button>`);
  } else if (own) acts = `<span class="meta" style="align-self:center">Chọn món bên dưới để mặc thử</span>`;
  $('cFig').innerHTML = `<span class="coin">${COIN}${r.coins}</span><div class="fig">${Y.art(Y.pet(s))}${layer(w, s, 'fig')}</div>
    <h3>${Y.esc(own ? 'Nhân vật của bạn' : 'Nhân vật của ' + Y.nameOf(s))}</h3>${trying && own ? `<div class="meta">Đang thử: ${Y.esc(item(trying).name)}</div>` : ''}<div class="tacts">${acts}</div>`;
  $('cShop').hidden = !own;
  if (!own) return;
  const worn = r.wear || {};
  $('cItems').innerHTML = SLOTS.map(([k, l, v]) => {
    const on = item(worn[k]);
    return `<div class="csec"><h3>${l}</h3><span class="meta">${on ? 'Đang ' + v + ': ' + Y.esc(on.name) : 'Chưa ' + v + ' gì'}</span>${on ? `<button type="button" class="soft" data-coff="${k}">Tháo</button>` : ''}</div>
    <div class="citems">${ITEMS.filter(i => i.slot === k).map(i => {
      const has = r.owned.includes(i.id), isOn = worn[k] === i.id;
      return `<button type="button" class="citem${trying === i.id || (isOn && !trying) ? ' on' : ''}" ${has ? `data-cwear="${isOn ? '' : i.id}" data-cslot="${k}"` : `data-ctry="${i.id}"`}><span class="ci">${pic(i)}</span>${Y.esc(i.name)}<span class="pr${isOn ? ' worn' : has ? ' own' : ''}">${isOn ? 'Đang ' + v : has ? 'Đã có' : i.price + ' xu'}</span></button>`;
    }).join('')}</div>`;
  }).join('');
}

document.addEventListener('click', async e => {
  const t = e.target.closest('[data-cwho],[data-ctry],[data-cbuy],[data-cwear],[data-coff]'); if (!t || !Y.couple) return;
  const d = t.dataset;
  if (d.cwho) { view = d.cwho; trying = null; render(); return; }
  if ('ctry' in d) { trying = d.ctry && trying !== d.ctry ? d.ctry : null; render(); return; }
  if (d.cbuy) {
    const it = item(d.cbuy), r = rowOf(Y.me); if (!it || r.owned.includes(it.id) || r.coins < it.price) return;
    t.disabled = true;
    const ok = await save({ coins: r.coins - it.price, owned: [...r.owned, it.id].slice(-100), wear: { ...(r.wear || {}), [it.slot]: it.id } });
    if (ok) { trying = null; render(); Y.renderHero(); Y.toast('Đã đổi ' + it.name + ' và đeo luôn'); }
    return;
  }
  if ('cwear' in d || d.coff) {
    // mỗi mục (mũ, kính & cài tóc, cổ, áo, tay) chỉ giữ 1 món: đeo món mới là thay món cũ cùng mục
    const r = rowOf(Y.me), k = d.coff || d.cslot || (item(trying) || {}).slot, it = item(d.cwear || (r.wear || {})[k]); if (!k || !it) return;
    const w = { ...(r.wear || {}) }; if (d.cwear) w[k] = it.id; else delete w[k];
    if (await save({ wear: w })) { trying = null; render(); Y.renderHero(); Y.toast(d.cwear ? 'Đã đổi sang ' + it.name : 'Đã tháo ' + it.name); }
  }
});

Y.mods.push({
  pages: ['tu-do'],
  parent: { 'tu-do': 'cung-nhau' },
  tables: { closet: () => loadCloset() },
  load: () => loadCloset(),
  render: () => render(),
  route: p => { if (p !== 'tu-do') trying = null; else render(); },
  reset: () => { rows = {}; trying = null; view = 'me'; }
});
Y.ITEMS = ITEMS;
Y.wearLayer = (w, s) => layer(w, s, 'fig'); // dùng cho trang kiểm tra chỗ gắn đồ
})();
