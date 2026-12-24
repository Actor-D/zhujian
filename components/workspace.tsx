"use client";
import { useState, useEffect, createContext, useContext, useRef } from "react";
import {
  draft,
  evidence,
  example,
  exampleChanges,
  initialDrafts,
  original,
  format,
  type Source,
  type Change,
} from "@/lib/project";
export const pages = ["项目总览", "拜访复盘", "项目卡", "跟进中心", "沟通助手"];
export type Popup =
  | ""
  | "新增材料"
  | "体验说明"
  | "重置体验"
  | "微信预览"
  | "其他项目"
  | "采用新稿"
  | "替换业主草稿"
  | "查看原文";
type Pending = {
  source: Source;
  answer: string;
  changes: Change[];
  demo: boolean;
};
type RecordState = {
  values: typeof original;
  drafts: string[][];
  done: number[];
  ready: boolean;
  added: Source[];
  history: string[];
  choices: number[];
  work: { title: string; source: Source }[];
  priceUpdate?: { title: string; source: Source };
  reviewed: boolean;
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
};
type Answer = {
  question: string;
  answer: string;
  refs: string[];
  local?: boolean;
};
const key = "qianhang.ct26114.v2";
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
    [oldDraft, remember] = useState<string[] | null>(null);
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) set({ ...clean, ...JSON.parse(raw) });
    } catch {
      notify("本地数据无法读取");
    }
    load(true);
  }, []);
  useEffect(() => {
    if (loaded)
      try {
        localStorage.setItem(key, JSON.stringify(data));
      } catch {
        notify("浏览器未保存本次修改");
      }
  }, [data, loaded]);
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
  function applyReview() {
    if (!step) {
      jump("clear");
      return;
    }
    patch({ reviewed: true });
    if (
      data.ready &&
      format(data.drafts[0]) !== format(draft(...data.choices))
    ) {
      popup("替换业主草稿");
      return;
    }
    updateDraft(draft(...data.choices), 0);
    compose(0);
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
    go(0);
    notify("已恢复初始回放");
  }
  async function ai(mode: string, text: string) {
    const r = await fetch("/api/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode,
        text,
        who,
        target,
        context: JSON.stringify(data.values).slice(0, 2400),
      }),
    });
    const result = await r.json();
    if (!r.ok) throw Error(result.error);
    return result as { answer: string; refs: string[]; changes: Change[] };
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
      notify("请先确认或取消上一批变更");
      return;
    }
    fail("");
    popup("新增材料");
  }
  function analyze() {
    const text = input.trim();
    if (!text) return;
    if (sources.some((s) => s.text === text && s.who === who)) {
      fail("该消息已在项目材料中");
      return;
    }
    run("analyze", async () => {
      const demo = sample && text === example && who === "贺旭";
      const result = demo
        ? {
            answer: "贺工代表代理单位，不能替邱主任确认取消清理。",
            changes: exampleChanges,
          }
        : await ai("analyze", text);
      preview({
        source: {
          id: "added-" + Date.now(),
          tab: 4,
          who,
          at: stamp.trim() || (demo ? "模拟" : "未标时"),
          text,
        },
        demo,
        ...result,
      });
      check(
        result.changes.flatMap((c, i) =>
          ["代理意向", "跟进任务"].includes(c.field) ? [i] : [],
        ),
      );
      showDiff(true);
      go(2);
      setPanel(true);
      enter("");
      time("");
      sampleMode(false);
    });
  }
  function accept() {
    if (!pending) return;
    const selected = pending.changes.filter((_, i) => checked.includes(i));
    if (selected.some((c) => !c.value.trim())) {
      notify("请补全选中的更新内容");
      return;
    }
    const next = structuredClone(data);
    next.added.push(pending.source);
    for (const { field, value } of selected) {
      if (field === "沟通草稿") {
        const idx = pending.source.who === "贺旭" ? 1 : 0;
        next.drafts[idx] = [value];
        if (!idx) next.ready = true;
      } else next.values[field] = value;
      if (field === "跟进任务") {
        const job = { title: value, source: pending.source };
        if (
          pending.source.who === "贺旭" &&
          /检查费|核算|估价|报价|费用/.test(value)
        ) {
          next.priceUpdate = job;
          next.done = next.done.filter((x) => x !== 2);
        } else next.work.push(job);
      }
    }
    next.history.unshift(
      pending.source.who +
        " · " +
        (selected.map((c) => c.field).join("、") || "仅保存材料"),
    );
    saveUndo(data);
    set(next);
    remember(null);
    preview(null);
    showDiff(false);
    notify("已保存材料，更新 " + selected.length + " 项");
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
      popup("采用新稿");
    });
  }
  return {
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
