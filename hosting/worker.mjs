import { assistant } from "../lib/assistant.ts";
const files = STATIC_FILES;
export default {
  async fetch(req, env) {
    const { pathname, origin } = new URL(req.url);
    if (pathname === "/api/assistant") {
      if (req.method !== "POST") return new Response(null, { status: 405 });
      if (req.headers.get("origin") !== origin)
        return Response.json({ error: "仅接受本站请求" }, { status: 403 });
      return assistant(req, env, async () => {
        const day = Math.floor((Date.now() + 8 * 3600000) / 86400000);
        const total = Number(env.AI_DAILY_LIMIT || 100);
        const perVisitor = Number(env.AI_VISITOR_DAILY_LIMIT || 20);
        // 只用当天加盐的 IP 摘要计数，Origin 可伪造，访问者上限防止单人耗尽全站额度
        const ip = req.headers.get("cf-connecting-ip") || "unknown";
        const digest = await crypto.subtle.digest(
          "SHA-256",
          new TextEncoder().encode(
            day + ":" + ip + ":" + (env.QUOTA_SALT || "qh"),
          ),
        );
        const visitor = [...new Uint8Array(digest).slice(0, 12)]
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("");
        const mine = await env.DB.prepare(
          "INSERT INTO visitor_quota(day, visitor, used) VALUES (?, ?, 1) ON CONFLICT(day, visitor) DO UPDATE SET used=used+1 WHERE used < ? RETURNING used",
        )
          .bind(day, visitor, perVisitor)
          .first();
        if (!mine) return false;
        const result = await env.DB.prepare(
          "INSERT INTO quota(day, used) VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET used=used+1 WHERE used < ? RETURNING used",
        )
          .bind(day, total)
          .first();
        return !!result;
      });
    }
    const file = files[pathname];
    if (!file) return new Response("Not found", { status: 404 });
    const headers = {
      "Content-Type": file[0],
      "Cache-Control": pathname.startsWith("/_next/static/")
        ? "public,max-age=31536000,immutable"
        : "no-cache",
      "X-Content-Type-Options": "nosniff",
    };
    return new Response(
      req.method === "HEAD"
        ? null
        : Uint8Array.fromBase64
          ? Uint8Array.fromBase64(file[1])
          : Uint8Array.from(atob(file[1]), (c) => c.charCodeAt(0)),
      { headers },
    );
  },
};
