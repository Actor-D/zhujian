import {
  abbrAmount,
  clauses,
  COLLOQUIAL_PROMISE,
  fieldCommitment,
} from "./rules.ts";
import { commitmentIssues } from "./commitments.ts";
import { completionIssues, type Sources } from "./completion.ts";
import type { Audit } from "./visit-ai.ts";
export const audiences = [
  "业主 / 客户",
  "代理 / 合作方",
  "研发团队",
  "公司领导",
  "销售本人",
];
export function externalClaims(
  text: string,
  audience: string,
  sources: Sources,
) {
  if (!audiences.slice(0, 2).includes(audience)) return [];
  const issues = [
    ...completionIssues(text, sources),
    ...commitmentIssues(text, sources),
  ];
  const parts = clauses(text.replace(/[“"「『][^”"」』]+[”"」』]/g, "Ⓠ"));
  for (const [i, part] of parts.entries()) {
    const kind = fieldCommitment(part, parts[i - 1]);
    if (!kind) continue;
    issues.push({
      phrase: part.replace(/[,。;!]$/, ""),
      level: "block",
      reason:
        kind === "frame"
          ? "把维修框架的适用范围写成了定论"
          : "对外承诺了现场清理",
      suggestion:
        kind === "frame"
          ? "请先核对框架覆盖的具体项目。"
          : "请先确认现场条件，再评估清理范围。",
    });
  }
  return issues;
}
export function scanDraft(
  text: string,
  audience: string,
  sources: Sources = "",
): Audit["issues"] {
  if (!audiences.slice(0, 2).includes(audience)) return [];
  const findings = externalClaims(text, audience, sources);
  for (const phrase of text
    .normalize("NFKC")
    .split(/[，,。！；;!?？\n]|(?=但|不过|然而)/)
    .filter(Boolean)) {
    const add = (
      reason: string,
      suggestion: string,
      level: "block" | "review" = "block",
    ) => findings.push({ phrase, reason, suggestion, level });
    if (
      /(?:内部成本|利润率|底价|返佣|内部折扣).{0,10}(?:\d|[一二三四五六七八九十]+[万千百元])/.test(
        phrase,
      )
    )
      add("可能披露内部商务信息", "删去内部数据，改为对外确认口径。");
    if (
      (/(?:一定|保证|确保|承诺|肯定|百分之百|100%).{0,16}(?:完成|免费|到货|交付|解决|清理|清干净|上线|通过|无故障|发货)/.test(
        phrase,
      ) ||
        COLLOQUIAL_PROMISE.test(phrase)) &&
      !/(?:不能|无法|尚未|不|未|暂不)(?:作出)?(?:保证|确保|承诺|一定|肯定)/.test(
        phrase,
      )
    )
      add("对外作出确定承诺", "改成需核实的条件与下一步安排。");
    if (
      /(?:整套|全部|全套).{0,6}(?:照片|图纸|旧片|资料)?.{0,4}(?:外发|发给|转交)/.test(
        phrase,
      ) &&
      !/(?:不能|无法|不|禁止|勿|无需)(?:往外发|外发|发给|转交)/.test(phrase)
    )
      add("可能超出资料提供范围", "先核对外发授权。");
    if (
      /[¥￥]\s*\d|[\d一二三四五六七八九十百千]+\s*(?:元|万)|(?:预算|报价|价格).{0,6}\d/.test(
        phrase,
      ) ||
      abbrAmount(phrase)
    )
      add("出现具体金额", "核对审批记录及收件人权限。", "review");
  }
  return findings;
}
