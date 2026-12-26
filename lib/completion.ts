import type { Audit } from "./visit-ai.ts";

type Material = { text: string; who?: string };
export type Sources = string | readonly Material[];
type Issue = Audit["issues"][number];

// 保守核对简短中文陈述。动作、对象和执行人必须同时来自同一句原文。
const done =
  /(?:已经?|均已经?|都已经?)(?:准备(?:好|完毕)?|整理(?:好|完成)?|备好|备妥|做好|完成|发送|发出|发给|发至|发(?=了|到|往|您|你|$)|寄出|提交审批|提交|上传|安排好?|附上)|请(?:您)?查收|见附件|附件中|随附|(?:准备好|整理好|做好|备好|发出|发送|寄出|提交|上传)了/;
const uncertain =
  /是否|有没有|能否|请问|[吗呢?]|不(?:能|可|要|是|代表|等于|确定)|尚未|未曾|并未|没[有能]|如果|假如|若|预计|待确认|假设|据说|拟于|^(?:我们?|我方)?计划(?:在|于|将|把|明|下|本|周)/;
const actor =
  /^(我们|我方|我司|本公司|销售|我|客户方?|对方|贵司|贵方|您方?|你们|业主|代理|[\u4e00-\u9fa5]{1,3}(?:经理|主管|主任|总监|老师|总))/;
function party(s: string) {
  if (/^(我们|我方|我司|本公司|销售|我)$/.test(s)) return "我方";
  if (/^(客户方?|对方|贵司|贵方|您方?|你们|业主)$/.test(s)) return "客户";
  return s;
}
function action(verb: string) {
  if (/准备|备好|备妥/.test(verb)) return "准备";
  if (/发送|发给|发出|发至|发$/.test(verb)) return "发送";
  if (/附|查收/.test(verb)) return "附件";
  return verb.replace(/^(?:均|都)?已经?|[好了]+$/g, "");
}
function clauses(text: string) {
  return text
    .normalize("NFKC")
    .split(/[，,。！；;!\n]|(?<=\?)|(?=但|不过|然而)|(?:并且|并|且|以及)(?=已)/)
    .map((s) => s.trim())
    .filter(Boolean);
}
function claim(phrase: string, who = "") {
  if (uncertain.test(phrase)) return;
  const clean = phrase.replace(/\s|[“”「」]/g, "");
  const statedBy = clean.match(/^([^:]{1,20}):/)?.[1] ?? who;
  const line = clean
    .replace(/^[^:]{1,20}:/, "")
    .replace(
      /已经?[把将](.{1,80}?)(准备好|整理好|发给|发送|发出|提交|上传|寄出|附上|发至)/,
      "$1已$2",
    );
  const match = done.exec(line);
  if (!match) return;
  const verb = match[0];
  const left = line.slice(0, match.index),
    right = line.slice(match.index + verb.length);
  if (!verb.includes("已") && /将|计划在|会在|请在|等到/.test(left)) return;
  const subject = left.match(actor)?.[0];
  const speaker =
    statedBy.match(/客户|业主|代理|销售/)?.[0] ?? statedBy.match(actor)?.[0];
  // 客户材料中的“我”不能用来证明销售方已经完成。
  const owner = party(
    !subject || /^(我|我们|我方|我司)$/.test(subject)
      ? speaker || "我方"
      : subject,
  );
  const before = left
    .slice(subject?.length ?? 0)
    .replace(/^(把|将|的)/, "")
    .replace(/(?:也|都|均|都已经)$/, "");
  const after = right
    .replace(/^了/, "")
    .replace(/^(?:给|至)?(?:您|你|贵司)(?:的)?/, "")
    .replace(/了$/, "");
  const item = (before || after).replace(/^(?:附件中?的?|相关的)/, "");
  const type = action(verb);
  // 多个动作不互相作证。无明确对象（例如“请查收附件”）始终需要人工改写。
  const ambiguous = done.test(right) || !!(before && after);
  const key =
    !ambiguous && item.length >= 2 && item !== "附件"
      ? JSON.stringify([owner, type, item])
      : null;
  return { key, type };
}

export function completionIssues(text: string, sources: Sources): Issue[] {
  const claims = clauses(text).flatMap((phrase) => {
    const c = claim(phrase);
    return c ? [{ ...c, phrase }] : [];
  });
  if (!claims.length) return [];
  const verified = new Set<string>();
  for (const m of typeof sources === "string"
    ? [{ text: sources, who: "" }]
    : sources) {
    for (const line of clauses(m.text)) {
      const c = claim(line, m.who);
      if (c?.key) verified.add(c.key);
    }
  }
  return claims
    .filter((c) => !c.key || !verified.has(c.key))
    .map((c) => ({
      phrase: c.phrase,
      level: "block",
      reason:
        c.type === "附件"
          ? "附件或发送状态缺少对应记录"
          : "写成已完成，但没有找到同一执行人完成该事项的记录",
      suggestion:
        c.type === "附件"
          ? "去掉附件和查收提示，发送前核实附件。"
          : "请核对原话，或改成计划，例如“我会在确认后提供”。",
    }));
}

// 服务端兜底和编辑器即时检查可能同时命中，不重复展示同一项。
export function mergeIssues(local: Issue[], remote: Issue[]) {
  const normalized = (phrase: string) =>
    phrase
      .normalize("NFKC")
      .replace(/[，,。；;!！?？\s]+$/, "")
      .trim();
  return [
    ...local,
    ...remote.filter(
      (issue) =>
        !local.some(
          (hit) =>
            normalized(hit.phrase) === normalized(issue.phrase) &&
            (hit.level === "block" || hit.level === issue.level),
        ),
    ),
  ];
}
