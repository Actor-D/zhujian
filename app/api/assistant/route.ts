import { assistant } from "@/lib/assistant";
export const maxDuration = 90;
export function POST(req: Request) {
  return assistant(req, {
    DEEPSEEK_API_KEY: process.env.DEEPSEEK_API_KEY,
    DEEPSEEK_MODEL: process.env.DEEPSEEK_MODEL,
    AI_DAILY_LIMIT: process.env.AI_DAILY_LIMIT,
  });
}
