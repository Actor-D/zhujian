import { useState, useEffect } from "react";
import { ChevronRight, Pause, Play, X } from "lucide-react";
import type { Project } from "@/lib/portfolio";
import { practiceReport } from "@/lib/coaching";

const storageKey = "qianhang.walk.v1";
export type Path = "practice" | "own";
type Progress = { path: Path; project: string; step: number; paused: boolean };
export const steps = [
  [
    "",
    "创建项目",
    "为这次客户机会取个易辨认的名字，再点「创建项目」。不同客户请分开建档。",
  ],
  [
    "项目卡",
    "记录已知情况",
    "点「编辑项目卡」，写下客户单位或联系人角色，保存后进入材料页。不确定的内容可以留空。",
  ],
  [
    "拜访材料",
    "添加沟通原文",
    "粘贴对话或上传文件，校对发言人、日期和否定词，再点「仅保存材料」。可展开模板查漏。",
  ],
  [
    "全项目分析",
    "分析全部材料",
    "确认材料已经脱敏，再点分析按钮。DeepSeek 会读取本项目的校对文本、项目卡和任务并计费。可跳到任务手工处理。",
  ],
  [
    "全项目分析",
    "查证和采纳",
    "展开建议下的引文，检查谁说的、谁能拍板。只勾选可信内容，再点「采纳所选」，也可以仅保存报告。",
  ],
  [
    "跟进任务",
    "明确下一步",
    "检查负责人和期限。可以新增任务，已有待办可直接进下一步。实际办完才勾选。",
  ],
  [
    "跟进文案",
    "起草与复核",
    "选择对象，手写回复或付费使用 AI。核实报价、日期和承诺，处理风险后保存草稿。复制不会发送。",
  ],
];
export function useWalk() {
  const [state, set] = useState<Progress | null>(null);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
      if (
        saved &&
        ["practice", "own"].includes(saved.path) &&
        typeof saved.project === "string" &&
        Number.isInteger(saved.step) &&
        steps[saved.step] &&
        (!saved.step || saved.project)
      )
        set({ ...saved, paused: true });
    } catch {
      /* 私密浏览仍可在本页练习 */
    }
  }, []);
  function update(next: Progress | null) {
    set(next);
    try {
      if (next) localStorage.setItem(storageKey, JSON.stringify(next));
      else localStorage.removeItem(storageKey);
    } catch {
      /* 无持久存储时保留内存进度 */
    }
  }
  function start(path: Path) {
    update({ path, step: 0, project: "", paused: false });
  }
  return { state, update, start };
}
export type Walk = ReturnType<typeof useWalk>;
export function Coach({
  walk,
  active,
  move,
  busy,
  project,
  finished,
  close,
}: {
  walk: Walk;
  active: boolean;
  move: (step: number) => void;
  busy: boolean;
  project?: Project;
  finished: boolean;
  close: () => void;
}) {
  const s = walk.state;
  if (finished && !s)
    return (
      <section className="coach compact" role="status">
        <b>实操完成 · 草稿已保存在本机</b>
        <span>发送前请再核对收件人和承诺。可从「使用教程」重新练习。</span>
        <button onClick={close}>知道了</button>
      </section>
    );
  if (!s) return null;
  const { step, path } = s;
  const [, title, copy] = steps[step];
  const practice = path === "practice";
  const preview = project && practiceReport(project);
  const missing = !!s.project && !project;
  let tip = copy;
  if (step === 0 && practice)
    tip =
      "新建独立练习项目，例如「首次拜访练习」。材料页会提供虚构示例，预设报告和手写回复全程免费。";
  if (step === 1 && practice)
    tip =
      "点「编辑项目卡」，在商务阶段填「初次沟通」，再保存。下一步可任选一个行业练习。";
  if (step === 2 && practice)
    tip =
      "在下方选一份虚构示例，阅读原话并点「仅保存材料」。保留单份原样示例可免费载入练习报告。";
  if (step === 3 && preview)
    tip =
      "点「载入练习报告」免费查看预设结果。「分析全部材料」会另行调用 DeepSeek 并计费。";
  else if (step === 3 && project?.pending)
    tip = "已有一轮结果。点「下一步」核对建议，重新分析将替换这一轮。";
  if (step === 3 && !project?.materials.length)
    tip = "还没有保存材料。请点「先添加材料」，或跳到任务手工记录。";
  if (step === 4 && !project?.pending)
    tip = "当前没有待采纳的建议。可以回上一步分析，也可直接去安排任务。";
  if (step === 6 && !project?.materials.length)
    tip = "起草前需先保存材料，点「添加材料」回到导入步骤。";
  return (
    <section
      aria-label="实操引导"
      className={"coach" + (active ? "" : " compact")}
    >
      <div aria-live="polite">
        <b>
          {active
            ? step + 1 + " / 7　" + title
            : missing
              ? "找不到原练习项目"
              : "实操进度 · " + (step + 1) + " / 7　" + title}
        </b>
        {active ? (
          <p>{tip}</p>
        ) : (
          project && <small>　{project.card.name}</small>
        )}
      </div>
      <div className="coach-ops">
        {active ? (
          <>
            {step > 0 && (
              <button disabled={busy} onClick={() => move(step - 1)}>
                上一步
              </button>
            )}
            <button
              disabled={busy}
              onClick={() => walk.update({ ...s, paused: true })}
            >
              <Pause size={13} />
              暂停
            </button>
            {step < 6 && (step > 0 || s.project) ? (
              <button
                className="advance"
                disabled={busy}
                onClick={() => move(step + 1)}
              >
                {step === 3 && !project?.pending ? "跳到任务" : "下一步"}
                <ChevronRight size={15} />
              </button>
            ) : null}
          </>
        ) : (
          !missing && (
            <button
              className="advance"
              disabled={busy}
              onClick={() => move(step)}
            >
              <Play size={14} />
              继续实操
            </button>
          )
        )}
        <button
          disabled={busy}
          aria-label="退出实操"
          title="结束引导，保留已保存的项目"
          onClick={() => walk.update(null)}
        >
          <X size={17} />
        </button>
      </div>
    </section>
  );
}
