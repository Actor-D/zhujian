/**
 * 按任务选择 DeepSeek 模型。默认值来自 2026-12-25 的同题对比：
 * pro 在问答、注入防护和改写保留期限上更稳；flash 在整项目分析、风险审核和帮助上更快且误报更少。
 * 覆盖顺序：DEEPSEEK_MODEL_<TASK> > DEEPSEEK_MODEL（全局锁定）> 默认分工。
 */
export type Task =
  "ask" | "analyze" | "rewrite" | "overview" | "compose" | "audit" | "help";

export const routing: Record<Task, { model: string; why: string }> = {
  ask: { model: "deepseek-v4-pro", why: "结论更简洁，少带无关原话" },
  analyze: { model: "deepseek-v4-pro", why: "抗注入，较少编造变更" },
  rewrite: { model: "deepseek-v4-pro", why: "精简时保留期限与限制" },
  overview: { model: "deepseek-flash", why: "长材料快约 4 倍，字段完整" },
  compose: {
    model: "deepseek-flash",
    why: "速度快，事实由服务端与本地规则把关",
  },
  audit: { model: "deepseek-flash", why: "安全稿误报少" },
  help: { model: "deepseek-flash", why: "简单检索，延迟低" },
};

export type ModelSettings = Record<string, string | undefined>;

export function modelFor(task: Task, settings: ModelSettings) {
  return (
    settings["DEEPSEEK_MODEL_" + task.toUpperCase()]?.trim() ||
    settings.DEEPSEEK_MODEL?.trim() ||
    routing[task].model
  );
}
