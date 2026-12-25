import { modelFor, type ModelSettings, type Task } from "./models.ts";

export class ModelError extends Error {
  status: number;
  constructor(status: number) {
    super("DeepSeek " + status);
    this.status = status;
  }
}

/** 统一的 DeepSeek JSON 调用：按任务选模型，关闭思考，超时中止，返回解析后的对象。 */
export async function callJSON(
  task: Task,
  settings: ModelSettings & { DEEPSEEK_API_KEY?: string },
  opts: { system: string; user: string; maxTokens: number; timeout: number },
): Promise<unknown> {
  const res = await fetch("https://api.deepseek.com/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + settings.DEEPSEEK_API_KEY,
    },
    signal: AbortSignal.timeout(opts.timeout),
    body: JSON.stringify({
      model: modelFor(task, settings),
      thinking: { type: "disabled" },
      temperature: 0.1,
      max_tokens: opts.maxTokens,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: opts.system },
        { role: "user", content: opts.user },
      ],
    }),
  });
  if (!res.ok) throw new ModelError(res.status);
  const data = await res.json();
  return JSON.parse(data.choices[0].message.content);
}
