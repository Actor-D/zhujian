import { spawn } from "node:child_process";
import path from "node:path";
export const runtime = "nodejs";
const allowed = [
  "docx",
  "pdf",
  "png",
  "jpg",
  "jpeg",
  "webp",
  "wav",
  "m4a",
  "mp3",
  "ogg",
  "flac",
  "webm",
];
const limit = 16 * 1024 * 1024;
let running = false;
export async function POST(req: Request) {
  const host = req.headers.get("host");
  const origin = req.headers.get("origin");
  const fail = (error: string, status = 400) =>
    Response.json({ error }, { status });
  if (
    !host ||
    !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) ||
    origin !== new URL(req.url).protocol + "//" + host
  )
    return fail("文件识别仅供本机工作台使用", 403);
  const ext = new URL(req.url).searchParams.get("format") || "";
  if (!allowed.includes(ext)) return fail("不支持的文件类型");
  const size = Number(req.headers.get("content-length"));
  if (!size || size > limit) return fail("请选择 16 MB 以内的文件", 413);
  if (running) return fail("另一个文件正在解析，请稍后重试", 429);
  running = true;
  try {
    const data = Buffer.from(await req.arrayBuffer());
    if (data.length > limit) return fail("文件过大", 413);
    const root = process.cwd();
    const executable = path.join(
      root,
      ".visit-env",
      process.platform === "win32" ? "Scripts/python.exe" : "bin/python",
    );
    const result = await new Promise<string>((resolve, reject) => {
      const child = spawn(executable, ["-I", "tools/read-visit.py", ext], {
        windowsHide: true,
        timeout: 180000,
        stdio: ["pipe", "pipe", "ignore"],
        env: { ...process.env, DEEPSEEK_API_KEY: "" },
      });
      let out = "";
      child.stdout.setEncoding("utf8").on("data", (chunk) => {
        out += chunk;
        if (out.length > 1500000) child.kill();
      });
      child.on("error", reject);
      child.stdin.on("error", () => {});
      child.on("close", (code) => (code === 0 ? resolve(out) : reject()));
      child.stdin.end(data);
    });
    const answer = JSON.parse(result.trim().split("\n").at(-1)!);
    return answer.error ? fail(answer.error) : Response.json(answer);
  } catch {
    return fail(
      "本机解析器尚未安装、超时或文件过大，请检查依赖或拆分文件。",
      503,
    );
  } finally {
    running = false;
  }
}
