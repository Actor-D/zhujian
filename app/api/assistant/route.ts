import { assistant } from "@/lib/assistant";
export const maxDuration = 90;
export function POST(req: Request) {
  // 只传 DeepSeek 相关配置，含按任务覆盖模型的 DEEPSEEK_MODEL_<TASK>
  const settings = Object.fromEntries(
    Object.entries(process.env).filter(
      ([k]) => k.startsWith("DEEPSEEK_") || k === "AI_DAILY_LIMIT",
    ),
  );
  return assistant(req, settings);
}
