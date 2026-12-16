// Yêu ơi – Edge Function "notify": gửi thông báo đẩy tới điện thoại người kia: tin nhắn mới (note_id) và hoạt động mới (activity_id: nhớ, tâm trạng, khoảnh khắc, nhờ mua, điều muốn làm, lời mời chơi).
// Khoá VAPID do hàm tự tạo lần đầu và cất trong bảng app_secrets (chỉ service role đọc được) – không cần đặt secret thủ công.
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });

async function vapid(admin: ReturnType<typeof createClient>) {
  const read = async () => {
    const { data } = await admin.from("app_secrets").select("name,value").in("name", ["vapid_public", "vapid_private"]);
    const m = Object.fromEntries((data ?? []).map((r) => [r.name, r.value]));
    return m.vapid_public && m.vapid_private ? { publicKey: m.vapid_public as string, privateKey: m.vapid_private as string } : null;
  };
  let k = await read();
  if (!k) {
    const g = webpush.generateVAPIDKeys();
    await admin.from("app_secrets").upsert([{ name: "vapid_public", value: g.publicKey }, { name: "vapid_private", value: g.privateKey }], { onConflict: "name", ignoreDuplicates: true });
    k = await read();
  }
  return k!;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const body = await req.json().catch(() => ({}));
    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    if (body.action === "key") return json({ publicKey: (await vapid(createClient(url, service))).publicKey });
    const { note_id, activity_id } = body;
    if (!note_id && !activity_id) return json({ error: "note_id or activity_id required" }, 400);
    const authz = req.headers.get("Authorization") ?? "";
    const asUser = createClient(url, anon, { global: { headers: { Authorization: authz } } });
    const { data: { user } } = await asUser.auth.getUser(authz.replace(/^Bearer\s+/i, ""));
    if (!user) return json({ error: "unauthorized" }, 401);

    // Đọc tin nhắn / hoạt động bằng quyền của người gửi (RLS đảm bảo họ thuộc cặp đôi đó)
    const { data: item } = note_id
      ? await asUser.from("notes").select("id,couple_id,slot,text").eq("id", note_id).maybeSingle()
      : await asUser.from("activity").select("id,couple_id,slot,kind,text,ref").eq("id", activity_id).maybeSingle();
    if (!item) return json({ error: "not found" }, 404);
    if (activity_id && item.kind === "seen") return json({ sent: 0 });

    const admin = createClient(url, service);
    const { data: members } = await admin.from("members").select("slot,name,user_id").eq("couple_id", item.couple_id);
    const sender = (members ?? []).find((m) => m.slot === item.slot);
    // người gửi: chủ hồ sơ hoặc một máy đã liên kết vào hồ sơ đó
    let isSender = !!sender && sender.user_id === user.id;
    if (!isSender && sender) {
      const { data: dev } = await admin.from("member_devices").select("slot").eq("user_id", user.id).eq("couple_id", item.couple_id).maybeSingle();
      isSender = !!dev && dev.slot === item.slot;
    }
    if (!isSender) return json({ error: "forbidden" }, 403);
    const target = item.slot === "p1" ? "p2" : "p1";
    const { data: subs } = await admin.from("push_subs").select("endpoint,p256dh,auth").eq("couple_id", item.couple_id).eq("slot", target);
    const who = sender!.name || "Người ấy";
    const t = String(item.text || "").slice(0, 180);
    let msg: { title: string; body: string; url: string; tag: string };
    if (note_id) msg = { title: who + " nhắn cho bạn", body: t, url: "./#loi-nhan", tag: "yeu-note" };
    else {
      const k = item.kind as string;
      msg = k === "miss" ? { title: who + (t === "back" ? " cũng đang nhớ bạn" : " đang nhớ bạn"), body: "Chạm để nhớ lại nha", url: "./#dem-ngay", tag: "yeu-miss" }
        : k === "mood" ? { title: who + " vừa cập nhật tâm trạng", body: t, url: "./#dem-ngay", tag: "yeu-mood" }
        : k === "moment" ? { title: who + " gửi một khoảnh khắc", body: t || "Một tấm ảnh mới", url: "./#khoanh-khac", tag: "yeu-moment" }
        : k === "errand" ? { title: who + " nhờ bạn mua", body: t, url: "./#nho-mua", tag: "yeu-errand" }
        : k === "wish" ? { title: who + " thêm một điều muốn làm cùng nhau", body: t, url: "./#muon-lam", tag: "yeu-wish" }
        : k === "game" ? { title: who + " mời bạn chơi " + (t || "một ván"), body: "Vào chơi nha", url: item.ref ? "./#game:" + item.ref : "./#cung-nhau", tag: "yeu-game" }
        : { title: who, body: t, url: "./", tag: "yeu-act" };
    }

    const keys = await vapid(admin);
    webpush.setVapidDetails("https://tuidayne-222.github.io/yeu-oi/", keys.publicKey, keys.privateKey);
    const payload = JSON.stringify(msg);
    let sent = 0;
    for (const s of subs ?? []) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 86400, urgency: "high" });
        sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await admin.from("push_subs").delete().eq("endpoint", s.endpoint);
      }
    }
    return json({ sent });
  } catch (e) {
    return json({ error: String((e as Error).message || e) }, 500);
  }
});
