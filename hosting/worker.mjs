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
        const result = await env.DB.prepare(
          "INSERT INTO quota(day, used) VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET used=used+1 WHERE used < 100 RETURNING used",
        )
          .bind(day)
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
        : Uint8Array.from(atob(file[1]), (c) => c.charCodeAt(0)),
      { headers },
    );
  },
};
