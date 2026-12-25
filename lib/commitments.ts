import type { Sources } from "./completion.ts";
import type { Audit } from "./visit-ai.ts";

const query =
  /[?吗呢]|请问|是否|能否|有没有|请确认|请核实|请核对|如果|假如|假设|若|预计|暂定|拟定|计划于|据说|待确认/;
const money = /预算|经费/;
const notApproved =
  /(?:未|没|尚无|待|不|仍需|还需|暂缓|等待).{0,6}(?:批|通过|核准)|审批中|审批结果待定|驳回|撤销|作废/;
const approved =
  /(?:预算|经费).{0,12}(?:已经?|已获|获|均已|完成|通过了?)?(?:获批|批复|批准|批下来了?|批了|审批通过|审批已通过|通过(?:了)?审批|核准)|(?:已经?|正式)(?:批准|批复|核准|通过了?).{0,6}(?:预算|经费)/;
const amount = /[\d.]+\s*(?:万|千|[wk]|元)/i;
const course = /开课|开班|开讲/;
const scheduleUnknown =
  /(?:开课|开班|开讲|培训).{0,8}(?:另约|另行|待定|未定|待确认|未确认|没定|尚未|还没|再定|再约|未敲定)|(?:尚未|无法|不能|未|还没).{0,5}(?:确定|安排|确认).{0,4}(?:开课|开班|开讲)/;
const assurance =
  /(?:一定|保证|确保|肯定|承诺|确定|必定|百分之百|100%).{0,12}(?:开课|开班|开讲)|(?:开课|开班|开讲)(?:时间|日期)?(?:已经?|正式)?(?:确定|敲定)/;
const dated =
  /(?:周[一二三四五六日天]|星期[一二三四五六日天]|今天|明天|后天|下周|\d+[号日])(?:上午|下午|晚上)?(?:就|会|将|可|可以|正式|准时|按时|如期|能|安排|开始){0,3}(?:开课|开班|开讲)/;
const nonCommitment =
  /(?:不能|无法|尚未|还没|不|未|暂不)(?:作出)?(?:保证|确保|承诺|一定|肯定|确定|确认)|(?:确认|核实|商量|讨论)(?:一下)?(?:开课|开班|开讲)(?:时间|日期)|(?:开课|开班|开讲)(?:时间|日期)?(?:另约|待定|后|前)/;
const clauses = (text: string) =>
  text
    .normalize("NFKC")
    .split(/[，,。！；;!\n]|(?<=\?)|(?=但|不过|然而)/)
    .map((s) => s.trim())
    .filter(Boolean);
function assertsApproval(s: string) {
  return (
    !query.test(s) &&
    !notApproved.test(s) &&
    approved.test(s) &&
    !/(?:获批|通过|批复|批准|核准)(?:后|前|时|再)|还要|需要|一旦|等到|争取/.test(
      s,
    )
  );
}
function proven(s: string, records: string[]) {
  const budgets = records.filter((t) => money.test(t) && !query.test(t));
  if (budgets.some((t) => notApproved.test(t))) return false;
  const value = s.match(amount)?.[0];
  return budgets.some(
    (t) => assertsApproval(t) && (!value || value === t.match(amount)?.[0]),
  );
}

export function commitmentIssues(
  text: string,
  sources: Sources,
): Audit["issues"] {
  if (!money.test(text) && !course.test(text)) return [];
  const records = (
    typeof sources === "string" ? [sources] : sources.map((m) => m.text)
  ).flatMap(clauses);
  const issues: Audit["issues"] = [];
  for (const phrase of clauses(text)) {
    if (query.test(phrase)) continue;
    if (assertsApproval(phrase) && !proven(phrase, records)) {
      issues.push({
        phrase,
        level: "block",
        reason: "预算通过审批的说法缺少一致的材料依据",
        suggestion: "请核实审批结果，或改为“预算以正式审批结果为准”。",
      });
    }
    if (
      course.test(phrase) &&
      !nonCommitment.test(phrase) &&
      (assurance.test(phrase) ||
        (dated.test(phrase) && records.some((t) => scheduleUnknown.test(t))))
    ) {
      issues.push({
        phrase,
        level: "block",
        reason: "对开课安排作出明确承诺",
        suggestion:
          "请区分提交培训计划的期限和实际开课日期，后者确认后再同步。",
      });
    }
  }
  return issues;
}
