"use client";
import { useState, useEffect, createContext, useContext, useRef } from "react";
import {
  draft,
  evidence,
  example,
  exampleChanges,
  initialDrafts,
  missingPoints,
  original,
  format,
  splitProjects,
  risks,
  type Group,
  type Source,
  type Change,
} from "@/lib/project";
import { taskPlan, type AddedTask } from "@/lib/deadline";
import { z } from "zod";
import { prepareRequest } from "@/lib/context";
export const pages = ["项目总览", "拜访材料", "项目卡", "跟进任务", "跟进文案"];
export type Popup =
  | ""
  | "新增材料"
  | "体验说明"
  | "重置体验"
  | "微信预览"
  | "其他项目"
  | "采用新稿"
  | "替换业主草稿"
  | "草稿冲突"
  | "查看原文";
type Pending = {
  assignment: Record<number, Group>;
  source: Source;
  answer: string;
  changes: Change[];
  demo: boolean;
  /** 模型给出但被校验排除的建议及原因 */
  filtered?: { field: string; value: string; reason: string }[];
  /** 分析时的草稿快照，用于发现分析后的手改 */
  base: string[][];
};
type RecordState = {
  values: typeof original;
  drafts: string[][];
  done: number[];
  ready: boolean;
  added: Source[];
  history: string[];
  choices: number[];
  work: AddedTask[];
  priceUpdate?: AddedTask;
  /** 已完成两步核对 */
  reviewed: boolean;
  /** 当前业主稿依据哪组选择生成；null 表示仍是默认稿或未按选择生成 */
  applied: number[] | null;
  /** 核对后选择保留旧稿 */
  kept: boolean;
};
const clean: RecordState = {
  values: original,
  drafts: initialDrafts,
  done: [],
  ready: false,
  added: [],
  history: [],
  choices: [0, 0],
  work: [],
  reviewed: false,
  applied: null,
  kept: false,
};
type Answer = {
  question: string;
  answer: string;
  refs: string[];
  points?: { text: string; kind: string; refs: string[] }[];
  local?: boolean;
};
const key = "qianhang.ct26114.v2";
const VERSION = 3;
const sourceSchema = z.object({
  id: z.string(),
  tab: z.number(),
  at: z.string(),
  who: z.string(),
  text: z.string(),
  scoped: z.string().optional(),
  excluded: z.string().optional(),
  status: z.string().optional(),
});
/** 本地记录结构校验（D02）。旧版数据缺少的字段用默认值补齐 */
const taskSchema = z.object({
  title: z.string(),
  source: sourceSchema,
  schedule: z
    .object({
      day: z.string(),
      state: z.string(),
      sourceId: z.string().optional(),
    })
    .optional(),
});
const stored = z.object({
  version: z.number().optional(),
  values: z.record(z.string(), z.string()).optional(),
  drafts: z.array(z.array(z.string())).length(3).optional(),
  done: z.array(z.number()).optional(),
  ready: z.boolean().optional(),
  added: z.array(sourceSchema).optional(),
  history: z.array(z.string()).optional(),
  choices: z.array(z.number().int().min(0).max(1)).length(2).optional(),
  work: z.array(taskSchema).optional(),
  priceUpdate: taskSchema.optional(),
  reviewed: z.boolean().optional(),
  applied: z.array(z.number()).nullable().optional(),
  kept: z.boolean().optional(),
});
export type DraftStatus =
  | "默认稿，尚未核对"
  | "已按最新选择生成"
  | "已手改，基于最新选择"
  | "保留旧稿，与最新选择不同";
export function useWorkspace() {
  const [data, set] = useState(clean),
    [loaded, load] = useState(false),
    [undo, saveUndo] = useState<RecordState | null>(null);
  const [page, setPage] = useState(0),
    [panel, setPanel] = useState(true),
    [drawer, setDrawer] = useState(""),
    [mini, collapse] = useState(false),
    [chat, setChat] = useState(false);
  const [modal, popup] = useState<Popup>(""),
    [notice, notify] = useState(""),
    [busy, loading] = useState(""),
    [error, fail] = useState("");
  const [source, focus] = useState("photos"),
    [step, review] = useState(0),
    [task, selectTask] = useState(2),
    [target, setTarget] = useState(0);
  const [pending, preview] = useState<Pending | null>(null),
    [diff, showDiff] = useState(false),
    [checked, check] = useState<number[]>([]);
  const [question, ask] = useState(""),
    [answers, answer] = useState<Answer[]>([]),
    [input, enter] = useState(""),
    [who, author] = useState("贺旭"),
    [stamp, time] = useState(""),
    [sample, sampleMode] = useState(false);
  const [replacement, replace] = useState(""),
    [localTrim, setLocalTrim] = useState(false),
    [oldDraft, remember] = useState<string[] | null>(null);
  /** 本次会话复制过的正文；不持久化，刷新后不宣称仍在剪贴板 */
  const [copied, setCopied] = useState<{ target: number; text: string } | null>(
    null,
  );
  /** 新增材料中各片段的人工归属，键为片段序号 */
  const [assign, setAssign] = useState<Record<number, Group>>({});
  /** 本地存储问题：损坏的原始数据或写入失败，常驻提示 */
  const [storage, setStorage] = useState<{
    kind: "corrupt" | "write";
    raw?: string;
  } | null>(null);
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(key);
    } catch {
      setStorage({ kind: "write" });
    }
    if (raw) {
      try {
        const parsed = stored.parse(JSON.parse(raw));
        if ((parsed.version ?? 2) > VERSION) throw Error("newer");
        set({
          ...clean,
          ...parsed,
          values: { ...original, ...parsed.values },
        } as RecordState);
      } catch {
        // 不用默认值覆盖：保留原数据，等用户导出或确认重置
        setStorage({ kind: "corrupt", raw });
      }
    }
    load(true);
  }, []);
  useEffect(() => {
    if (loaded && storage?.kind !== "corrupt")
      try {
        localStorage.setItem(
          key,
          JSON.stringify({ ...data, version: VERSION }),
        );
        if (storage?.kind === "write") setStorage(null);
      } catch {
        setStorage({ kind: "write" });
      }
  }, [data, loaded, storage?.kind]);
  useEffect(() => {
    if (notice) {
      const t = setTimeout(() => notify(""), 3200);
      return () => clearTimeout(t);
    }
  }, [notice]);
  const patch = (p: Partial<RecordState>) => set((d) => ({ ...d, ...p }));
  const sources = [...evidence, ...data.added];
  const ref = sources.find((s) => s.id === source) ?? sources[0];
  function go(p: number) {
    setPage(p);
    setDrawer("");
    setChat(false);
    popup("");
    fail("");
    main.current?.scrollTo(0, 0);
  }
  function openPanel() {
    setPanel(true);
    if (window.matchMedia("(max-width: 1040px)").matches)
      setDrawer("assistant");
  }
  function jump(id: string, stay = false) {
    focus(id);
    if (stay) {
      popup("查看原文");
      return;
    }
    go(1);
    setPanel(true);
    review(["clear", "pool", "frame"].includes(id) ? 1 : 0);
  }
  function toggle(i: number) {
    patch({
      done: data.done.includes(i)
        ? data.done.filter((x) => x !== i)
        : [...data.done, i],
    });
  }
  function compose(i: number) {
    setTarget(i);
    remember(null);
    go(4);
    if (i === 0) patch({ ready: true });
  }
  function updateDraft(parts: string[], i = target) {
    patch({
      drafts: data.drafts.map((d, k) => (i === k ? parts : d)),
      ready: data.ready || i === 0,
    });
  }
  const sameChoice = (a: number[] | null, b: number[]) =>
    !!a && a[0] === b[0] && a[1] === b[1];
  /** 业主稿状态（U03）：区分默认稿、按最新选择生成、手改、保留旧稿 */
  function draftStatus(): DraftStatus {
    if (!sameChoice(data.applied, data.choices))
      return data.reviewed || data.kept || data.applied
        ? "保留旧稿，与最新选择不同"
        : "默认稿，尚未核对";
    return format(data.drafts[0]) === format(draft(...data.choices))
      ? "已按最新选择生成"
      : "已手改，基于最新选择";
  }
  /** 按最新选择生成业主稿 */
  function applyChoices() {
    patch({
      drafts: data.drafts.map((d, k) => (k ? d : draft(...data.choices))),
      ready: true,
      reviewed: true,
      applied: [...data.choices],
      kept: false,
    });
    setTarget(0);
    remember(null);
    go(4);
  }
  function keepOld() {
    patch({ kept: true, reviewed: true, ready: true });
    setTarget(0);
    remember(null);
    go(4);
  }
  function startReview(id: "photos" | "clear" = "photos") {
    jump(id);
    openPanel();
  }
  function applyReview() {
    if (!step) {
      startReview("clear");
      return;
    }
    if (
      data.ready &&
      format(data.drafts[0]) !== format(draft(...data.choices))
    ) {
      patch({ reviewed: true });
      popup("替换业主草稿");
      return;
    }
    applyChoices();
  }
  function reset() {
    set(clean);
    saveUndo(null);
    preview(null);
    showDiff(false);
    answer([]);
    ask("");
    enter("");
    time("");
    sampleMode(false);
    author("贺旭");
    focus("photos");
    review(0);
    setPanel(true);
    collapse(false);
    selectTask(2);
    setTarget(0);
    remember(null);
    setCopied(null);
    setAssign({});
    go(0);
    notify("已恢复初始回放");
  }
  async function ai(mode: string, text: string, keep?: string) {
    let r: Response;
    const { body, notice } = prepareRequest(
      { mode, text, who, target, keep },
      data.values,
      data.added,
    );
    try {
      r = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });
    } catch {
      throw Error("网络连接失败，输入已保留。请检查网络后重试。");
    }
    const result = await r.json().catch(() => null);
    if (!r.ok || !result)
      throw Error(
        result?.error ||
          "服务返回异常（" + r.status + "），输入已保留，可稍后重试。",
      );
    if (notice) result.answer += "\n" + notice;
    return result as {
      answer: string;
      refs: string[];
      changes: Change[];
      points?: Answer["points"];
      localTrim?: boolean;
      filtered?: Pending["filtered"];
    };
  }
  async function run(mode: string, fn: () => Promise<void>) {
    if (busy) return;
    loading(mode);
    fail("");
    try {
      await fn();
    } catch (e) {
      fail(e instanceof Error ? e.message : "网络请求失败，请重试");
    } finally {
      loading("");
    }
  }
  /** 演示内置问题：直接给出带原话引用的预置答案，不调用模型 */
  function preset() {
    setChat(true);
    answer((a) => [
      ...a,
      {
        question: "为什么不能报 16 万？",
        local: true,
        answer:
          "16 万只是代理贺工对检查和清理两项的口头估算，业主没有确认。检查与清理应分开核算。",
        refs: ["amount", "budget"],
        points: [
          {
            kind: "推断",
            text: "16 万只是代理的口头估算，业主没有确认，不能写进对外清单。",
            refs: ["amount", "budget"],
          },
          { kind: "原话", text: "我都没听过十六万。", refs: ["budget"] },
        ],
      },
    ]);
  }
  function query(q: string) {
    if (!q.trim() || busy) return;
    setChat(true);
    ask("");
    run("ask", async () => {
      try {
        const res = await ai("ask", q);
        answer((a) => [...a, { question: q, ...res }]);
      } catch (e) {
        if (/报\s*(16|十六)\s*万/.test(q))
          answer((a) => [
            ...a,
            {
              question: q,
              local: true,
              answer:
                "16 万仅是代理对两项工作的口头估算，业主未确认。检查与清理应分开核算。",
              refs: ["amount", "budget", "clear"],
            },
          ]);
        else {
          ask(q);
          throw e;
        }
      }
    });
  }
  function add() {
    if (pending) {
      go(2);
      showDiff(true);
      notify("请先确认或放弃上一批变更");
      return;
    }
    fail("");
    popup("新增材料");
  }
  /** 新增材料按项目拆分，叠加人工归属（E01） */
  function inputParts(text = input) {
    return splitProjects(text.trim()).map((p, i) => ({
      ...p,
      group: assign[i] ?? p.group,
    }));
  }
  function analyze() {
    const text = input.trim();
    if (!text) return;
    if (sources.some((s) => s.text === text && s.who === who)) {
      fail("该消息已在项目材料中");
      return;
    }
    const parts = inputParts(text);
    const keep = parts
      .filter((p) => p.group === "current")
      .map((p) => p.text)
      .join("")
      .trim();
    const excluded = parts
      .filter((p) => p.group !== "current")
      .map((p) => p.text)
      .join("")
      .trim();
    if (!keep) {
      fail("没有确认属于砚湖的片段，未调用模型。请把要分析的片段标为“砚湖”。");
      return;
    }
    run("analyze", async () => {
      const demo = sample && text === example && who === "贺旭";
      const result = demo
        ? {
            answer: "贺工代表代理单位，不能替邱主任确认取消清理。",
            changes: exampleChanges,
            filtered: [],
          }
        : await ai("analyze", text, keep);
      const changes = result.changes.filter((c) => keep.includes(c.quote));
      preview({
        assignment: assign,
        source: {
          id: "added-" + Date.now(),
          tab: 4,
          who,
          at: stamp.trim() || (demo ? "模拟" : "未标时"),
          text,
          ...(excluded ? { scoped: keep, excluded } : {}),
        },
        demo,
        base: data.drafts,
        answer: result.answer,
        changes,
        filtered: result.filtered ?? [],
      });
      check(
        changes.flatMap((c, i) =>
          ["代理意向", "跟进任务"].includes(c.field) ? [i] : [],
        ),
      );
      showDiff(true);
      go(2);
      setPanel(true);
      enter("");
      time("");
      sampleMode(false);
      setAssign({});
    });
  }
  /** 采纳的草稿要写到哪位收件人 */
  const draftIndex = (p: Pending) => (p.source.who === "贺旭" ? 1 : 0);
  /**
   * 采纳所选更新。草稿与已有内容冲突时先询问（C03）：
   * keep 保留现稿、append 追加到现稿末尾、replace 明确替换。
   */
  function accept(mode?: "keep" | "append" | "replace", none = false) {
    if (!pending) return;
    const selected = none
      ? []
      : pending.changes.filter((_, i) => checked.includes(i));
    if (selected.some((c) => !c.value.trim())) {
      notify("请补全选中的更新内容");
      return;
    }
    const idx = draftIndex(pending);
    const draftChange = selected.find((c) => c.field === "沟通草稿");
    if (draftChange && mode !== "keep") {
      const proposed =
        mode === "append"
          ? format(data.drafts[idx]) + "\n" + draftChange.value
          : draftChange.value;
      const blocked = risks(proposed, idx);
      if (blocked.length) {
        popup("");
        notify("未更新草稿：" + blocked[0]);
        return;
      }
    }
    if (
      draftChange &&
      !mode &&
      format(data.drafts[idx]) !== format(initialDrafts[idx])
    ) {
      popup("草稿冲突");
      return;
    }
    const next = structuredClone(data);
    for (const change of selected) {
      const { field, value } = change;
      if (field === "沟通草稿") {
        if (mode === "keep") continue;
        if (mode === "append") {
          const parts = [...next.drafts[idx]];
          parts[parts.length - 1] = parts[parts.length - 1] + "\n" + value;
          next.drafts[idx] = parts;
        } else next.drafts[idx] = [value];
        if (!idx) {
          next.ready = true;
          next.applied = null;
        }
      } else next.values[field] = value;
      if (field === "跟进任务") {
        const { price, schedule } = taskPlan(
          change,
          pending.source,
          data.priceUpdate,
        );
        const job = { title: value, source: pending.source, schedule };
        if (price) {
          next.priceUpdate = job;
          next.done = next.done.filter((x) => x !== 2);
        } else next.work.push(job);
      }
    }
    const applied = selected
      .filter((c) => !(c.field === "沟通草稿" && mode === "keep"))
      .map((c) => c.field);
    next.added.push({
      ...pending.source,
      status: applied.length
        ? "已采纳：" + applied.join("、")
        : "仅保存材料，未更新项目记录",
    });
    next.history.unshift(
      pending.source.who + " · " + (applied.join("、") || "仅保存材料"),
    );
    saveUndo(data);
    set(next);
    remember(null);
    preview(null);
    showDiff(false);
    popup("");
    notify(
      applied.length
        ? "已保存材料，更新 " + applied.length + " 项"
        : "已保存材料，项目记录未变更",
    );
  }
  /** 放弃本批建议，材料不保存 */
  function discard() {
    preview(null);
    showDiff(false);
    notify("已放弃本批建议，材料未保存");
  }
  /** 回到编辑状态，保留原文、发送人和时间 */
  function backToEdit() {
    if (!pending) return;
    const s = pending.source;
    enter(s.text);
    setAssign(pending.assignment);
    author(s.who);
    time(["模拟", "未标时"].includes(s.at) ? "" : s.at);
    sampleMode(pending.demo);
    preview(null);
    showDiff(false);
    popup("新增材料");
  }
  function exportRaw() {
    const blob = new Blob([storage?.raw ?? JSON.stringify(data)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "qianhang-ct26114-backup.json";
    a.click();
    URL.revokeObjectURL(a.href);
  }
  function discardStorage() {
    setStorage(null);
    set(clean);
    notify("已用初始案例替换无法读取的本地记录");
  }
  const activeDraft = useRef({ target, page, parts: data.drafts[target] });
  activeDraft.current = { target, page, parts: data.drafts[target] };
  function rewrite() {
    const current = format(data.drafts[target]);
    run("rewrite", async () => {
      const r = await ai("rewrite", current);
      const active = activeDraft.current;
      if (
        active.target !== target ||
        active.page !== 4 ||
        format(active.parts) !== current
      ) {
        notify("草稿已变化，未应用旧建议");
        return;
      }
      replace(r.answer);
      setLocalTrim(!!r.localTrim);
      popup("采用新稿");
    });
  }
  const template = format(
    target === 0 ? draft(...data.choices) : initialDrafts[target],
  );
  return {
    template,
    missing: missingPoints(template, format(data.drafts[target]), target),
    preset,
    draftStatus,
    applyChoices,
    keepOld,
    copied,
    setCopied,
    assign,
    setAssign,
    inputParts,
    storage,
    exportRaw,
    discardStorage,
    discard,
    backToEdit,
    acceptNone: () => accept(undefined, true),
    data,
    patch,
    page,
    go,
    panel,
    setPanel,
    drawer,
    setDrawer,
    mini,
    collapse,
    chat,
    setChat,
    modal,
    popup,
    notice,
    notify,
    busy,
    error,
    fail,
    source,
    ref,
    sources,
    focus,
    jump,
    step,
    review,
    task,
    selectTask,
    target,
    compose,
    updateDraft,
    applyReview,
    pending,
    preview,
    diff,
    showDiff,
    checked,
    check,
    question,
    ask,
    answers,
    query,
    input,
    enter,
    who,
    author,
    stamp,
    time,
    sample,
    sampleMode,
    replacement,
    localTrim,
    oldDraft,
    remember,
    add,
    analyze,
    accept,
    rewrite,
    reset,
    toggle,
    main,
    openPanel,
    startReview,
    undo: undo
      ? () => {
          set(undo);
          saveUndo(null);
          remember(null);
          selectTask(2);
          notify("已撤销，恢复到更新前的记录");
        }
      : null,
  };
}
export const Workspace = createContext<ReturnType<typeof useWorkspace> | null>(
  null,
);
export function useDesk() {
  return useContext(Workspace)!;
}
