// Supabase giả cho test: thay vendor/supabase.js khi chạy Playwright.
// Dữ liệu mẫu, không phải dữ liệu thật. Tên p2 cố tình dài để thử cắt chữ.
(function () {
  const CID = '11111111-1111-1111-1111-111111111111';
  const today = new Date().toISOString().slice(0, 10);
  const NOW = Date.now(), MIN = 60000;
  const DB = {
    couples: [{ id: CID, code: 'ABC123', start_date: '2024-02-14', bg: CID + '/bg.jpg' }],
    members: [
      { couple_id: CID, slot: 'p1', user_id: 'u1', name: 'Anh Test', birthday: '1995-03-10', gender: 'nam', avatar: null },
      { couple_id: CID, slot: 'p2', user_id: 'u2', name: 'Em Test Có Tên Rất Dài', birthday: null, gender: 'nu', avatar: null }
    ],
    moods: [
      { couple_id: CID, slot: 'p1', date: today, mood: '🥰 Đang yêu', at: Date.now() },
      { couple_id: CID, slot: 'p2', date: today, mood: 'Phấn khích', at: Date.now() }
    ],
    memories: [{ id: 'm1', couple_id: CID, date: '2024-03-01', title: 'Chuyến đi đầu tiên', note: 'Lạnh nhưng vui',
      photos: [CID + '/a.jpg', CID + '/b.jpg'], slot: 'p1', at: 1 }],
    notes: [
      { id: 'n1', couple_id: CID, text: 'Nhớ em', slot: 'p1', at: Date.now() - 60000 },
      { id: 'n2', couple_id: CID, text: 'Tối nay đi ăn lẩu nha, thèm quá trời luôn á 🥺', slot: 'p2', at: Date.now() }
    ],
    wheel: [],
    special_days: [
      { id: 's1', couple_id: CID, title: 'Sinh nhật mẹ', date: '1970-12-06', yearly: true, remind: 3, slot: 'p2', at: 1 },
      { id: 's2', couple_id: CID, title: 'Lần đầu nắm tay', date: '2024-05-20', yearly: true, remind: 7, slot: 'p1', at: 2 }
    ],
    activity: [
      { id: 'a1', couple_id: CID, slot: 'p2', kind: 'miss', text: '', ref: null, at: NOW - 2 * MIN },
      { id: 'a2', couple_id: CID, slot: 'p2', kind: 'errand', text: 'Sữa tươi không đường', ref: 'e1', at: NOW - 30 * MIN },
      { id: 'a3', couple_id: CID, slot: 'p2', kind: 'moment', text: 'Trời hôm nay đẹp ghê', ref: 'mo2', at: NOW - 60 * MIN },
      { id: 'a4', couple_id: CID, slot: 'p1', kind: 'miss', text: '', ref: null, at: NOW - 5 * 60 * MIN },
      { id: 'a5', couple_id: CID, slot: 'p2', kind: 'seen', text: '', ref: 'a4', at: NOW - 4 * 60 * MIN },
      { id: 'a6', couple_id: CID, slot: 'p2', kind: 'game', text: 'Đoán chữ', ref: 'g4', at: NOW - 90 * MIN }
    ],
    moments: [
      { id: 'mo1', couple_id: CID, slot: 'p1', photo: CID + '/m1.jpg', caption: 'Ly cà phê sáng nay', reply_to: null, liked: true, at: NOW - 3 * 60 * MIN },
      { id: 'mo2', couple_id: CID, slot: 'p2', photo: CID + '/m2.jpg', caption: 'Trời hôm nay đẹp ghê', reply_to: 'mo1', liked: false, at: NOW - 60 * MIN }
    ],
    errands: [
      { id: 'e1', couple_id: CID, slot: 'p2', title: 'Sữa tươi không đường', note: '2 hộp 1 lít', photo: null, cat: 'an', urgent: true, done: false, done_at: null, at: NOW - 30 * MIN },
      { id: 'e2', couple_id: CID, slot: 'p2', title: 'Nước giặt', note: '', photo: CID + '/e2.jpg', cat: 'nha', urgent: false, done: false, done_at: null, at: NOW - 90 * MIN },
      { id: 'e3', couple_id: CID, slot: 'p1', title: 'Bánh mì', note: '', photo: null, cat: 'an', urgent: false, done: false, done_at: null, at: NOW - 120 * MIN },
      { id: 'e4', couple_id: CID, slot: 'p1', title: 'Kem đánh răng', note: '', photo: null, cat: 'canhan', urgent: false, done: true, done_at: NOW - 600 * MIN, at: NOW - 900 * MIN }
    ],
    wishes: ['Đi biển cùng nhau', 'Ngắm bình minh trên núi', 'Nấu lẩu Thái ở nhà', 'Đi Đà Lạt', 'Học làm bánh flan', 'Xem phim khuya', 'Nuôi một bé mèo', 'Chụp ảnh photobooth', 'Đi xe đạp đôi', 'Cắm trại một đêm', 'Đi xem pháo hoa', 'Tập yoga chung']
      .map((t, i) => ({ id: 'w' + i, couple_id: CID, slot: i % 2 ? 'p2' : 'p1', text: t, done: i < 3, done_at: i < 3 ? NOW - (i + 1) * 864e5 : null, at: NOW - (30 - i) * 864e5 })),
    games: [
      { id: 'g1', couple_id: CID, kind: 'caro', status: 'play', created_by: 'p1', turn: 'p1', winner: null, ver: 4,
        state: { n: 13, b: '.'.repeat(169).split('').map((c, i) => ({ 84: 'X', 85: 'O', 71: 'X', 97: 'O' })[i] || c).join(''), last: 97 }, at: NOW - 50 * MIN, updated_at: NOW - 10 * MIN },
      { id: 'g2', couple_id: CID, kind: 'ship', status: 'play', created_by: 'p2', turn: 'p2', winner: null, ver: 3,
        state: { f: { p1: [0, 1, 2, 14, 20, 33, 34], p2: [7, 8, 9, 23, 29, 30, 31] }, s: { p1: [8, 15], p2: [0, 35] } }, at: NOW - 70 * MIN, updated_at: NOW - 20 * MIN },
      { id: 'g3', couple_id: CID, kind: 'sudoku', status: 'play', created_by: 'p2', turn: null, winner: null, ver: 1,
        state: { seed: 12345, r: { p2: { t: 95400, at: NOW - 40 * MIN } } }, at: NOW - 45 * MIN, updated_at: NOW - 40 * MIN },
      { id: 'g4', couple_id: CID, kind: 'word', status: 'play', created_by: 'p2', turn: 'p1', winner: null, ver: 2,
        state: { w: 'DA LAT', d: 'ĐÀ LẠT', h: 'Nơi mình đi chơi lần đầu', g: 'AE', l: 5 }, at: NOW - 90 * MIN, updated_at: NOW - 80 * MIN },
      { id: 'g5', couple_id: CID, kind: 'dots', status: 'done', created_by: 'p1', turn: null, winner: 'p1', ver: 40,
        state: { h: '1'.repeat(10) + '2'.repeat(10), v: '2'.repeat(10) + '1'.repeat(10), bx: '1111111112222222' }, at: NOW - 3 * 864e5, updated_at: NOW - 3 * 864e5 },
      { id: 'g6', couple_id: CID, kind: 'numbers', status: 'done', created_by: 'p1', turn: null, winner: 'p2', ver: 2,
        state: { seed: 99, r: { p1: { t: 21800 }, p2: { t: 18300 } } }, at: NOW - 4 * 864e5, updated_at: NOW - 4 * 864e5 },
      { id: 'g7', couple_id: CID, kind: 'four', status: 'play', created_by: 'p1', turn: 'p1', winner: null, ver: 4,
        state: { b: '.'.repeat(42).split('').map((c, i) => ({ 38: 'a', 39: 'b', 31: 'a', 37: 'b' })[i] || c).join(''), last: 37 }, at: NOW - 30 * MIN, updated_at: NOW - 5 * MIN },
      { id: 'g8', couple_id: CID, kind: 'flip', status: 'play', created_by: 'p1', turn: 'p1', winner: null, ver: 0,
        state: { b: '.'.repeat(64).split('').map((c, i) => ({ 27: 'O', 36: 'O', 28: 'X', 35: 'X' })[i] || c).join(''), last: -1 }, at: NOW - 25 * MIN, updated_at: NOW - 25 * MIN },
      { id: 'g9', couple_id: CID, kind: 'nim', status: 'play', created_by: 'p2', turn: 'p1', winner: null, ver: 1,
        state: { n: 18, log: [{ s: 'p2', k: 2 }] }, at: NOW - 20 * MIN, updated_at: NOW - 6 * MIN },
      { id: 'g10', couple_id: CID, kind: 'rps', status: 'play', created_by: 'p2', turn: null, winner: null, ver: 3,
        state: { to: 3, r: { p1: { p: [0] }, p2: { p: [2, 1] } } }, at: NOW - 15 * MIN, updated_at: NOW - 3 * MIN },
      { id: 'g11', couple_id: CID, kind: 'memo', status: 'play', created_by: 'p2', turn: null, winner: null, ver: 0,
        state: { seed: 777, r: {} }, at: NOW - 12 * MIN, updated_at: NOW - 12 * MIN }
    ],
    game_msgs: [
      { id: 'gm1', game_id: 'g1', couple_id: CID, slot: 'p2', text: 'Nhanh lên nè', at: NOW - 9 * MIN },
      { id: 'gm2', game_id: 'g1', couple_id: CID, slot: 'p1', text: 'Đang nghĩ mà', at: NOW - 8 * MIN }
    ],
    closet: [
      { couple_id: CID, slot: 'p1', coins: 120, owned: ['noel', 'tron', 'aodai', 'kinhtim', 'keomut'], wear: { hat: 'noel', body: 'aodai', eyes: 'kinhtim', hand: 'keomut', _g: [] } },
      { couple_id: CID, slot: 'p2', coins: 65, owned: ['khan', 'no'], wear: { neck: 'khan', hat: 'no' } }
    ]
  };
  window.__db = DB;
  window.__log = []; // các lệnh ghi (insert/upsert/update/rpc) để test kiểm tra
  let seq = 0;
  function q(t) {
    const tab = DB[t] || (DB[t] = []);
    const conds = [];
    let single = false, op = 'sel', payload = null;
    const match = r => conds.every(([k, v]) => r[k] === undefined || r[k] === v);
    const b = {
      select() { return b }, eq(k, v) { conds.push([k, v]); return b },
      order() { return b }, limit() { return b }, in() { return b }, gte() { return b }, lte() { return b },
      single() { single = true; return b }, maybeSingle() { single = true; return b },
      update(p) { op = 'upd'; payload = p; return b },
      insert(p) { op = 'ins'; payload = p; window.__log.push([t, 'ins', p]); return b },
      upsert(p) { op = 'ups'; payload = p; window.__log.push([t, 'ups', p]); return b },
      delete() { op = 'del'; window.__log.push([t, 'del']); return b },
      then(res) {
        let rows;
        if (op === 'ups') {
          rows = (Array.isArray(payload) ? payload : [payload]).map(p => {
            const old = tab.find(r => ['id', 'couple_id', 'slot', 'date', 'user_id'].every(k => p[k] === undefined || r[k] === p[k]));
            if (old) return Object.assign(old, p);
            const n = { id: 'new' + (++seq), ...p }; tab.push(n); return n;
          });
        } else if (op === 'ins') {
          rows = (Array.isArray(payload) ? payload : [payload]).map(r => ({ id: 'new' + (++seq), ...r }));
          tab.push(...rows);
        } else if (op === 'upd') {
          rows = tab.filter(match); rows.forEach(r => Object.assign(r, payload)); window.__log.push([t, 'upd', payload]);
        } else if (op === 'del') {
          rows = tab.filter(match); rows.forEach(r => tab.splice(tab.indexOf(r), 1));
        } else rows = tab.filter(match).map(r => JSON.parse(JSON.stringify(r)));
        res({ data: single ? (rows[0] || null) : rows, error: null });
      }
    };
    return b;
  }
  const RPC = {
    my_recovery: () => 'KEY12345',
    my_membership: () => ({ couple_id: CID, slot: 'p1', device: false }),
    my_link_token: () => 'tok123abc',
    game_save: a => {
      const g = DB.games.find(x => x.id === a.p_id);
      if (!g || g.ver !== a.p_ver) return { error: { message: 'conflict' } };
      Object.assign(g, { state: a.p_state, status: a.p_status || g.status, turn: a.p_turn, winner: a.p_winner, ver: g.ver + 1, updated_at: Date.now() });
      return g.ver;
    },
    game_mine: a => {
      const g = DB.games.find(x => x.id === a.p_id);
      if (!g || g.status !== 'play') return { error: { message: 'Ván đã kết thúc' } };
      g.state = { ...g.state, r: { ...(g.state.r || {}), p1: a.p_data } }; g.ver++; g.updated_at = Date.now();
      return g.state;
    }
  };
  const NOFX = /[?&]nofx=1/.test(location.search);
  const NEWT = ['activity', 'moments', 'errands', 'wishes', 'games', 'game_msgs', 'closet'];
  const missing = t => { const err = { code: 'PGRST205', message: "Could not find the table 'public." + t + "' in the schema cache" }; const c = new Proxy({}, { get: (o, k) => k === 'then' ? (res, rej) => Promise.resolve({ data: null, error: err }).then(res, rej) : () => c }); return c; };
  window.supabase = {
    createClient() {
      return {
        auth: {
          getSession: async () => ({ data: { session: { user: { id: 'u1' } } } }),
          signInAnonymously: async () => ({ data: { session: { user: { id: 'u1' } } } })
        },
        // ?nofx=1: giả lập Supabase chưa chạy setup.sql mới (chưa có bảng của tính năng thêm)
        from: t => NOFX && NEWT.includes(t) ? missing(t) : q(t),
        rpc: async (f, args) => { window.__log.push(['rpc', f, args || null]); const v = f in RPC ? RPC[f](args || {}) : 'p1'; return v && v.error ? { data: null, error: v.error } : { data: v, error: null } },
        functions: { invoke: async (n, o) => { window.__log.push(['fn', n, o || null]); return { data: { key: 'BFAKE' }, error: null } } },
        channel() { let bad = false; const c = { on(e, f) { if (NOFX && f && NEWT.includes(f.table)) bad = true; return c }, subscribe(cb) { setTimeout(() => cb && cb(bad ? 'CHANNEL_ERROR' : 'SUBSCRIBED'), 50); return c } }; return c },
        removeChannel() {},
        storage: {
          from() {
            return {
              getPublicUrl: p => ({ data: { publicUrl: 'https://x.supabase.co/storage/v1/object/public/photos/' + p } }),
              upload: async () => ({ error: null }), remove: async () => ({})
            }
          }
        }
      };
    }
  };
})();
