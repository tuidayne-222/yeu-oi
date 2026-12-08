// Supabase giả cho test: thay vendor/supabase.js khi chạy Playwright.
// Dữ liệu mẫu, không phải dữ liệu thật. Tên p2 cố tình dài để thử cắt chữ.
(function () {
  const CID = '11111111-1111-1111-1111-111111111111';
  const today = new Date().toISOString().slice(0, 10);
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
    ]
  };
  window.__log = []; // các lệnh ghi (insert/upsert/update/rpc) để test kiểm tra
  function q(t) {
    let rows = (DB[t] || []).slice(), single = false, op = 'sel', payload = null;
    const b = {
      select() { return b }, eq(k, v) { rows = rows.filter(r => r[k] === undefined || r[k] === v); return b },
      order() { return b }, limit() { return b }, in() { return b }, gte() { return b }, lte() { return b },
      single() { single = true; return b }, maybeSingle() { single = true; return b },
      update(p) { op = 'upd'; payload = p; return b },
      insert(p) { op = 'ins'; payload = p; window.__log.push([t, 'ins', p]); return b },
      upsert(p) { op = 'ups'; payload = p; window.__log.push([t, 'ups', p]); return b },
      delete() { op = 'del'; window.__log.push([t, 'del']); return b },
      then(res) {
        if (op === 'upd') { rows.forEach(r => Object.assign(r, payload)); window.__log.push([t, 'upd', payload]) }
        res({ data: single ? (rows[0] || null) : rows, error: null })
      }
    };
    return b;
  }
  const RPC = {
    my_recovery: 'KEY12345',
    my_membership: { couple_id: CID, slot: 'p1', device: false },
    my_link_token: 'tok123abc'
  };
  window.supabase = {
    createClient() {
      return {
        auth: {
          getSession: async () => ({ data: { session: { user: { id: 'u1' } } } }),
          signInAnonymously: async () => ({ data: { session: { user: { id: 'u1' } } } })
        },
        from: q,
        rpc: async (f, args) => { window.__log.push(['rpc', f, args || null]); return { data: f in RPC ? RPC[f] : 'p1', error: null } },
        functions: { invoke: async (n, o) => { window.__log.push(['fn', n, o || null]); return { data: { key: 'BFAKE' }, error: null } } },
        channel() { const c = { on() { return c }, subscribe(cb) { setTimeout(() => cb && cb('SUBSCRIBED'), 50); return c } }; return c },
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
