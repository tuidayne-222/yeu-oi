// Yêu ơi – Edge Function "notify": gửi thông báo đẩy tin nhắn mới tới điện thoại người kia.
// Secrets cần đặt: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY. (SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY có sẵn.)
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const { note_id } = await req.json();
    if (!note_id) return json({ error: "note_id required" }, 400);
    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const authz = req.headers.get("Authorization") ?? "";
    const asUser = createClient(url, anon, { global: { headers: { Authorization: authz } } });
    const { data: { user } } = await asUser.auth.getUser(authz.replace(/^Bearer\s+/i, ""));
    if (!user) return json({ error: "unauthorized" }, 401);

    // Đọc tin nhắn bằng quyền của người gửi (RLS đảm bảo họ thuộc cặp đôi đó)
    const { data: note } = await asUser.from("notes").select("id,couple_id,slot,text").eq("id", note_id).maybeSingle();
    if (!note) return json({ error: "not found" }, 404);

    const admin = createClient(url, service);
    const { data: members } = await admin.from("members").select("slot,name,user_id").eq("couple_id", note.couple_id);
    const sender = (members ?? []).find((m) => m.slot === note.slot);
    if (!sender || sender.user_id !== user.id) return json({ error: "forbidden" }, 403);
    const target = note.slot === "p1" ? "p2" : "p1";
    const { data: subs } = await admin.from("push_subs").select("endpoint,p256dh,auth").eq("couple_id", note.couple_id).eq("slot", target);

    webpush.setVapidDetails("https://tuidayne-222.github.io/yeu-oi/", Deno.env.get("VAPID_PUBLIC_KEY")!, Deno.env.get("VAPID_PRIVATE_KEY")!);
    const payload = JSON.stringify({
      title: (sender.name || "Người ấy") + " nhắn cho bạn",
      body: String(note.text).slice(0, 180),
      url: "./#loi-nhan",
      tag: "yeu-note",
    });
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
