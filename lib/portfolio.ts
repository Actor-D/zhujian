import { evidence, tabs } from "./project.ts";
export const labels = {
  name: "项目名称",
  client: "客户单位",
  stage: "商务阶段",
  contacts: "联系人与角色",
  needs: "客户需求",
  budget: "预算与报价",
  conditions: "现场条件",
  unknowns: "冲突与待核事项",
  opportunity: "推进机会",
  constraints: "对外沟通限制",
  notes: "人工备注",
};
export type FieldKey = keyof typeof labels;
export type Card = Record<FieldKey, string>;
export const keys = Object.keys(labels) as FieldKey[];
export type Material = {
  id: string;
  name: string;
  who: string;
  when: string;
  text: string;
  original?: string;
};
export type Citation = { id: string; quote: string };
export type Finding = { key: FieldKey; value: string; refs: Citation[] };
export type Task = {
  title: string;
  owner: string;
  due: string;
  done: boolean;
  refs: Citation[];
};
export type Report = {
  summary: string;
  fields: Finding[];
  risks: { text: string; refs: Citation[] }[];
  tasks: Task[];
  time: string;
  ids: string[];
  rejected: number;
};
export type Snapshot = {
  card: Card;
  tasks: Task[];
  report?: Report;
  links: Partial<Record<FieldKey, Citation[]>>;
};
export type Project = Snapshot & {
  id: string;
  revision: number;
  materials: Material[];
  history: { time: string; reason: string; state: Snapshot }[];
  drafts: Record<string, string>;
  draftRefs?: Record<string, Citation[]>;
  pending?: Report;
  updated: string;
};
export async function requestProject<T>(
  p: Project,
  job: import("./visit-ai.ts").Job,
  signal?: AbortSignal,
): Promise<T> {
  const payload = {
    ...job,
    card: p.card,
    materials: p.materials.map(({ id, name, who, when, text }) => ({
      id,
      name,
      who,
      when,
      text,
    })),
    tasks: p.tasks.map(({ title, owner, due, done }) => ({
      title,
      owner,
      due,
      done,
    })),
  };
  const res = await fetch("/api/assistant", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal,
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw Error(data.error || "请求失败，请重试");
  return data;
}
export function createProject(name: string, sample = false): Project {
  const card = Object.fromEntries(keys.map((k) => [k, ""])) as Card;
  card.name = name.trim();
  if (sample)
    Object.assign(card, {
      client: "砚湖水库运行中心",
      stage: "需求摸底",
      contacts: "邱主任 · 业主\n吕师傅 · 运行班\n贺旭 · 代理",
      constraints:
        "整套旧片不能外发。水深、价格和清理能力未经确认，不对外承诺。",
    });
  const materials = sample
    ? evidence
        .filter((s) => s.id !== "bridge")
        .map((s) => ({
          id: s.id,
          name: tabs[s.tab],
          who: s.who,
          when: s.at,
          text: s.text,
        }))
    : [];
  return {
    id: crypto.randomUUID(),
    revision: 0,
    updated: new Date().toISOString(),
    card,
    materials,
    history: [],
    tasks: [],
    drafts: {},
    links: {},
  };
}
export function checkpoint(
  p: Project,
  change: Partial<Project>,
  reason: string,
): Project {
  const { card, tasks, links, report } = p;
  return {
    ...p,
    ...change,
    history: [
      {
        time: new Date().toISOString(),
        reason,
        state: { card, tasks, links, report },
      },
      ...p.history,
    ].slice(0, 30),
  };
}
export function applyReport(p: Project, fields: FieldKey[], add: number[]) {
  const r = p.pending;
  if (!r || r.ids.join("|") !== p.materials.map((m) => m.id).join("|"))
    throw Error("材料已变化，请重新分析");
  const card = { ...p.card },
    links = { ...p.links };
  for (const f of r.fields)
    if (fields.includes(f.key)) {
      card[f.key] = f.value;
      links[f.key] = f.refs;
    }
  const tasks = [...p.tasks];
  for (const i of add)
    if (!tasks.some((t) => t.title === r.tasks[i].title))
      tasks.push(r.tasks[i]);
  return checkpoint(
    p,
    { card, links, tasks, report: r, pending: undefined },
    "采纳全项目分析",
  );
}
