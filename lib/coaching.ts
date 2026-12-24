import type { Material, Project, Report } from "./portfolio.ts";

const prompts = [
  "沟通时间",
  "客户及参与人员",
  "沟通背景",
  "客户主要需求",
  "客户原话",
  "当前存在的问题",
  "预算及商务信息",
  "已确认",
  "待确认",
  "下一步",
  "补充",
];
export const template = prompts.map((label) => label + "：").join("\n");

export const samples = [
  {
    industry: "设备采购",
    name: "青林工厂设备更新",
    who: "周经理（采购）",
    needs: "需要两套低噪声风机，安装不能影响夜班",
    risk: "预算还没批，交期要等生产部确认",
    task: "提供两种选型对比",
  },
  {
    industry: "软件服务",
    name: "云栖门店系统试用",
    who: "陈主管（运营）",
    needs: "希望三家门店先试用排班功能，不能导出员工手机号",
    risk: "报价仍待财务审批，试用不代表签约",
    task: "安排一次脱敏数据演示",
  },
  {
    industry: "工程服务",
    name: "松桥园区照明改造",
    who: "许工（物业）",
    needs: "需要分区更换照明，白天不能封路",
    risk: "预算上限尚未确定，施工要等园区批准",
    task: "提交分区勘察计划",
  },
].map((s) => ({
  ...s,
  when: "6 月 10 日 14:30",
  text:
    s.who +
    "在需求会上说：“" +
    s.needs +
    "。" +
    s.risk +
    "。请在周四前" +
    s.task +
    "。”\n销售记录：我负责跟进，具体实施日期待确认。",
}));

// 只检查有没有线索，不判断对方是否承诺或批准。
export function missingClues(m: Pick<Material, "text" | "who" | "when">) {
  const text = m.text
    .split("\n")
    .filter((line) => !prompts.some((key) => line.trim() === key + "："))
    .join("\n");
  const checks: [string, boolean][] = [
    [
      "沟通对象",
      !!m.who.trim() ||
        /客户|经理|主管|主任|采购|[\u4e00-\u9fa5]{2,5}[：:]/.test(text),
    ],
    ["具体需求", /需要|需求|想要|希望|要求|计划采购|目标/.test(text)],
    ["限制条件", /限制|必须|不能|不得|只允许|前提|审批|条件/.test(text)],
    ["预算或报价", /预算|报价|费用|价格|成本|[\d万]元/.test(text)],
    [
      "时间",
      !!m.when.trim() ||
        /今天|明天|下周|周[一二三四五六日]|\d+\s*[年月日号点]|\d+:\d+/.test(
          text,
        ),
    ],
    ["下一步", /下一步|跟进|负责|安排|提交|提供|发送|回复|确认后/.test(text)],
  ];
  return checks.filter(([, ok]) => !ok).map(([name]) => name);
}

export function practiceReport(p: Project): Report | undefined {
  const [m] = p.materials;
  if (p.materials.length !== 1 || p.pending || p.report) return;
  const example = samples.find(
    (s) =>
      s.text === m.text &&
      s.who === m.who &&
      s.when === m.when &&
      m.name === s.name + " · 虚构练习",
  );
  if (!example) return;
  const refs = (quote: string) => [{ id: m.id, quote }];
  return {
    summary:
      "预设练习报告 · 未调用 AI。请对照原话区分需求、审批条件和行动期限。",
    ids: [m.id],
    time: new Date().toISOString(),
    rejected: 0,
    fields: [{ key: "needs", value: example.needs, refs: refs(example.needs) }],
    risks: [{ text: example.risk, refs: refs(example.risk) }],
    tasks: [
      {
        title: example.task,
        owner: "销售",
        due: "周四前",
        done: false,
        refs: refs("请在周四前" + example.task),
      },
    ],
  };
}

export function guidance(p: Project) {
  if (p.pending)
    return "展开引文，先核查发言人的权限和审批条件，再勾选可信的更新。";
  if (!p.materials.length)
    return "先导入一次沟通记录。可以直接粘贴聊天内容，暂时不清楚的信息留空。";
  if (!p.report)
    return "材料已保存。可以分析全部材料，也可以直接到「跟进任务」手工记录下一步。";
  if (p.materials.some((m) => !p.report?.ids.includes(m.id)))
    return "有新增材料尚未纳入该报告，请重新分析。";
  const remaining = p.tasks.filter((t) => !t.done).length;
  const risk = p.report.risks.length
    ? "报告提示 " + p.report.risks.length + " 处风险，先核对原话。"
    : "";
  return (
    risk +
    (remaining
      ? "还有 " + remaining + " 项待办，请到「跟进任务」核对负责人和期限。"
      : !p.tasks.length
        ? "尚未安排跟进。可到「跟进任务」补充下一步。"
        : Object.values(p.drafts).some(Boolean)
          ? "任务已完成。发送前请核实草稿中的承诺，记录下一次沟通。"
          : "任务已完成。可以到「跟进文案」准备回复。")
  );
}
