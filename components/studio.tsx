"use client";
import { useEffect, useState } from "react";
import {
  ChevronLeft,
  FolderOpen,
  Files,
  History,
  Pencil,
  Plus,
  ArrowUpRight,
} from "lucide-react";
import { Button } from "./ui/button";
import { Art } from "./art";
import { Materials } from "./materials";
import { Compose } from "./compose";
import { Analysis, Tasks, Sources } from "./analysis";
import { requestProject, type Report } from "@/lib/portfolio";
import {
  createProject,
  checkpoint,
  labels,
  keys,
  type Project,
  type Card,
} from "@/lib/portfolio";
import { readProjects, writeProject } from "@/lib/project-store";
import { guidance } from "@/lib/coaching";
import { Coach, steps, type Walk } from "./walk";
import { useTutorial } from "./tutorial";

export type Space = {
  p: Project;
  save: (p: Project) => Promise<Project>;
  go: (s: string) => void;
};
const date = (s: string) =>
  new Date(s).toLocaleString("zh-CN", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
export default function Studio({
  demo,
  walk,
}: {
  demo: () => void;
  walk: Walk;
}) {
  function canLeave() {
    return (
      !document.querySelector('.studio [data-dirty="yes"]') ||
      confirm("本页有尚未保存的内容，离开会丢失。确认离开？")
    );
  }
  const [list, set] = useState<Project[]>([]),
    [ready, loaded] = useState(false),
    [error, fail] = useState(""),
    [name, type] = useState(""),
    [id, open] = useState(""),
    [tab, go] = useState("项目卡"),
    [saving, busy] = useState(false);
  useEffect(() => {
    readProjects()
      .then((rows) => {
        set(rows);
        loaded(true);
      })
      .catch((e) => fail(e.message));
  }, []);
  const p = list.find((row) => row.id === id);
  const [finished, finish] = useState(false);
  const progress = walk.state;
  const linked = list.find((row) => row.id === progress?.project);
  const active =
    !!progress &&
    !progress.paused &&
    (progress.step === 0
      ? !p
      : progress.project === id && steps[progress.step][0] === tab);
  const index = active ? progress.step : -1;
  function move(step: number) {
    if (!progress) return;
    const same = progress.project === id && steps[step][0] === tab;
    if (!same && !canLeave()) return;
    if (index === 3 && step === 4 && !p?.pending) step = 5;
    if (index === 5 && step === 4 && !p?.pending) step = 3;
    if (step > 0 && !linked) return;
    select(step ? progress.project : "");
    if (step) go(steps[step][0]);
    walk.update({ ...progress, step, paused: false });
  }
  function advance(step: number, project: string) {
    if (!progress) return;
    if (step >= steps.length) {
      walk.update(null);
      finish(true);
      return;
    }
    walk.update({ ...progress, project, step });
    go(steps[step][0]);
  }

  const tutorial = useTutorial(
    true,
    p ? tab : "我的项目",
    (label) => {
      if (analyzing || saving || !canLeave()) return false;
      if (label === "砚湖演示") demo();
      else if (label === "我的项目") {
        select("");
        requestAnimationFrame(() =>
          document
            .querySelector<HTMLInputElement>(".studio-new input")
            ?.focus(),
        );
      } else go(label);
      return true;
    },
    (path) => {
      if (analyzing || saving || !canLeave()) return false;
      select("");
      walk.start(path);
      return true;
    },
  );
  useEffect(() => {
    document.querySelector(".studio")?.scrollTo(0, 0);
  }, [id, tab, index]);
  function select(id: string) {
    finish(false);
    open(id);
    go("项目卡");
    fail("");
  }
  async function save(row: Project) {
    busy(true);
    fail("");
    try {
      const saved = await writeProject(row);
      set((prev) => [saved, ...prev.filter((r) => r.id !== row.id)]);
      if (active && p && p.id === row.id) {
        if (row.pending && row.pending !== p.pending) advance(4, row.id);
        else if (index === 1 && row.card !== p.card) advance(2, row.id);
        else if (index === 2 && row.materials !== p.materials)
          advance(3, row.id);
        else if (index === 4 && row.report && row.report === p.pending)
          advance(5, row.id);
        else if (index === 5 && row.tasks.length > p.tasks.length)
          advance(6, row.id);
        else if (
          index === 6 &&
          row.drafts !== p.drafts &&
          Object.entries(row.drafts).some(
            ([k, v]) => v.trim() && v !== p.drafts[k],
          )
        )
          advance(7, row.id);
      }
      return saved;
    } catch (e) {
      fail((e as Error).message);
      throw e;
    } finally {
      busy(false);
    }
  }
  async function create(sample = false) {
    const title = sample ? "砚湖水库 · 练习副本" : name.trim();
    if (!title || saving) return;
    const next = await save(createProject(title, sample)).catch(() => null);
    if (next) {
      type("");
      select(next.id);
      if (index === 0 && !sample) advance(1, next.id);
    }
  }
  const [analyzing, run] = useState(false);
  async function analyze(row: Project) {
    if (analyzing) return;
    go("全项目分析");
    run(true);
    fail("");
    try {
      const pending = await requestProject<Report>(row, { mode: "overview" });
      await save({ ...row, pending });
    } catch (e) {
      fail((e as Error).message);
    } finally {
      run(false);
    }
  }
  const tabs = [
    "项目卡",
    "拜访材料",
    "全项目分析",
    "跟进任务",
    "跟进文案",
    "版本记录",
  ];
  return (
    <div className="studio" data-guiding={active || undefined}>
      <div className="studio-head">
        <div className="brand">
          <Art box={[26, 26, 58, 28]} />
          潜航 AI
        </div>
        <button
          disabled={analyzing || saving}
          onClick={() => {
            if (canLeave()) {
              if (p) select("");
              else demo();
            }
          }}
        >
          <ChevronLeft size={17} />
          {p ? "我的项目" : "返回砚湖演示"}
        </button>
        {tutorial.entry}
        <span className="text-sm">{saving ? "正在保存…" : "本机工作区"}</span>
      </div>
      <div className="studio-body">
        {tutorial.modal}
        {!p && !progress && tutorial.welcome}
        {ready && (
          <Coach
            walk={walk}
            active={active}
            move={move}
            busy={analyzing || saving}
            project={linked}
            finished={finished}
            close={() => finish(false)}
          />
        )}
        {error && (
          <p role="alert" className="warn">
            {error}
          </p>
        )}
        {!p ? (
          <>
            <div className="studio-title">
              <h1>我的项目</h1>
              <small>记录只保存在当前浏览器。请使用虚构或脱敏材料。</small>
            </div>
            <form
              className="studio-new"
              onSubmit={(e) => {
                e.preventDefault();
                void create();
              }}
            >
              <input
                aria-label="新项目名称"
                maxLength={80}
                placeholder="输入客户或项目名称"
                value={name}
                onChange={(e) => type(e.target.value)}
              />
              <Button disabled={!name.trim() || saving || !ready}>
                <Plus size={17} />
                创建项目
              </Button>
            </form>
            <section className="studio-list">
              {list.map((row) => (
                <button key={row.id} onClick={() => select(row.id)}>
                  <FolderOpen />
                  <span>
                    <b>{row.card.name}</b>
                    <small>
                      {row.card.stage || "阶段待定"} · {row.materials.length}{" "}
                      份材料
                    </small>
                  </span>
                  <small>{date(row.updated)}</small>
                  <ArrowUpRight />
                </button>
              ))}
              <button onClick={demo}>
                <History />
                <span>
                  <b>砚湖水库</b>
                  <small>内置演示 · 跟随教程核对原话、起草清单</small>
                </span>
                <ArrowUpRight />
              </button>
              <button disabled={!ready || saving} onClick={() => create(true)}>
                <Files />
                <span>
                  <b>用砚湖材料创建练习副本</b>
                  <small>从原始记录开始，独立保存，不改动演示案例</small>
                </span>
                <Plus />
              </button>
            </section>
          </>
        ) : (
          <>
            <div className="studio-title">
              <h1>{p.card.name}</h1>
              <small>
                {p.materials.length} 份材料 · 最近更新 {date(p.updated)}
              </small>
            </div>
            <div className="studio-tabs">
              {tabs.map((t) => (
                <button
                  disabled={saving || analyzing}
                  key={t}
                  aria-pressed={tab === t}
                  onClick={() => {
                    if (tab === t) return;
                    const next = steps.findIndex(([label]) => label === t);
                    if (active && next > 0)
                      move(next === 3 && p.pending ? 4 : next);
                    else if (canLeave()) go(t);
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
            <section key={p.id} className="studio-sheet">
              {tab === "拜访材料" && (
                <Materials
                  practice={index === 2 && progress?.path === "practice"}
                  p={p}
                  save={save}
                  analyze={analyze}
                  go={go}
                />
              )}
              {tab === "全项目分析" && (
                <Analysis
                  afterApply={index === 4 ? "跟进任务" : "项目卡"}
                  key={p.pending?.time ?? p.report?.time ?? "blank"}
                  p={p}
                  go={(t) => (active && t === "拜访材料" ? move(2) : go(t))}
                  save={save}
                  analyze={analyze}
                  busy={analyzing || saving}
                />
              )}
              {tab === "跟进任务" && <Tasks p={p} go={go} save={save} />}
              {tab === "跟进文案" && (
                <Compose
                  p={p}
                  go={(t) =>
                    index === 6 && t === "拜访材料" ? move(2) : go(t)
                  }
                  save={save}
                />
              )}
              {tab === "项目卡" && (
                <ProjectCard
                  p={p}
                  save={save}
                  go={(t) =>
                    active
                      ? move(t === "拜访材料" ? 2 : p.pending ? 4 : 3)
                      : go(t)
                  }
                />
              )}
              {tab === "版本记录" && (
                <>
                  <h2>项目卡与任务快照</h2>
                  <p>
                    保留最近 30
                    次改动前的状态。恢复会回退项目卡、报告和任务，并清除待采纳建议。材料和草稿不受影响。
                  </p>
                  {!p.history.length && (
                    <small>保存项目修改后，旧版本会出现在这里。</small>
                  )}
                  {p.history.map((h, i) => (
                    <details key={i + h.time}>
                      <summary>
                        {date(h.time)} · {h.reason}前 · {h.state.card.name}
                      </summary>
                      <CardValues card={h.state.card} />
                      {h.state.report && (
                        <>
                          <h3>当时的分析</h3>
                          <p>{h.state.report.summary}</p>
                        </>
                      )}
                      {h.state.tasks.map((t, j) => (
                        <p key={j}>
                          {t.done ? "已完成" : "待办"} · {t.title}
                        </p>
                      ))}
                      <Button
                        disabled={saving}
                        onClick={() => {
                          if (confirm("恢复此版本的项目卡、已采纳分析和任务？"))
                            save(
                              checkpoint(
                                p,
                                {
                                  ...h.state,
                                  report: h.state.report,
                                  pending: undefined,
                                },
                                "恢复版本",
                              ),
                            )
                              .then(() => go("项目卡"))
                              .catch(() => {});
                        }}
                      >
                        恢复此版本
                      </Button>
                    </details>
                  ))}
                </>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
function CardValues({ card }: { card: Card }) {
  return (
    <dl>
      {keys.map((k) => (
        <div key={k}>
          <dt>{labels[k]}</dt>
          <dd>{card[k] || "尚未记录"}</dd>
        </div>
      ))}
    </dl>
  );
}
function ProjectCard({ p, save, go }: Space) {
  const [editing, edit] = useState(false),
    [card, set] = useState(p.card);
  if (!editing)
    return (
      <>
        <div className="studio-row">
          <h2>当前记录</h2>
          <Button
            variant="outline"
            onClick={() => {
              set(p.card);
              edit(true);
            }}
          >
            <Pencil size={16} />
            编辑项目卡
          </Button>
        </div>
        <div className="studio-result">
          <b>
            {p.pending
              ? "有分析建议等待核对"
              : !p.materials.length
                ? "从一次拜访开始"
                : p.report
                  ? "已保存分析报告"
                  : "材料已就绪"}
          </b>
          {(p.pending || p.report) && (
            <p>{p.pending?.summary || p.report?.summary}</p>
          )}
          <p>{guidance(p)}</p>
          <Button
            onClick={() => go(p.materials.length ? "全项目分析" : "拜访材料")}
          >
            {p.materials.length ? "查看全项目分析" : "导入拜访材料"}
          </Button>
        </div>
        <CardValues card={p.card} />
        {keys
          .filter((k) => p.links[k])
          .map((k) => (
            <div key={k}>
              <b>{labels[k]}的依据</b>
              <Sources p={p} refs={p.links[k]!} />
            </div>
          ))}
      </>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const links = { ...p.links };
        for (const k of keys) if (card[k] !== p.card[k]) delete links[k];
        save(
          checkpoint(
            p,
            {
              card: { ...card, name: card.name.trim() },
              links,
              pending: undefined,
            },
            "编辑项目卡",
          ),
        )
          .then(() => edit(false))
          .catch(() => {});
      }}
    >
      <h2 data-dirty={card !== p.card ? "yes" : "no"}>编辑项目卡</h2>
      <p>
        联系人每行一位，可写明角色和决策权限。保存后将清除基于旧记录的待采纳建议。
      </p>
      <div className="studio-pair">
        {keys.map((k) => (
          <label key={k}>
            {labels[k]}
            <textarea
              maxLength={k === "name" ? 80 : 1200}
              rows={["name", "client", "stage"].includes(k) ? 1 : 3}
              value={card[k]}
              onChange={(e) => set({ ...card, [k]: e.target.value })}
            />
          </label>
        ))}
      </div>
      <div className="studio-actions">
        <Button disabled={!card.name.trim()}>保存项目卡</Button>
        <Button type="button" variant="ghost" onClick={() => edit(false)}>
          取消
        </Button>
      </div>
    </form>
  );
}
