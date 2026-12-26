import { completionIssues } from "./completion.ts";

/**
 * 对外口径规则与项目拆分。
 * 三种结果：block 阻止应用内一键复制；review 提醒人工复核；其余放行。
 * 规则只覆盖已测试的句式，复制前仍需人工复核。
 */
export type RiskLevel = "block" | "review";
export type RiskHit = {
  message: string;
  clause: string;
  level: RiskLevel;
  kind: string;
};

export const RISK = {
  bridge: "混入桥梁项目，请移除相关内容",
  depth: "水深未经核实，材料里只有未确认的 16 米，请改为待核",
  amount: "费用未经核定，请移除具体金额",
  pricing: "免费、优惠或收费条件未经核定，请删除",
  scope: "清理范围尚未确认，请勿写成已包含清理",
  promise: "清理能力或承接范围未确认，请改成单独评估",
  photos: "整套旧片不能外发，请安排现场查阅",
  agentInfo: "业主稿含代理内部估价或代理信息，请移除",
  frame: "维修框架尚未确定，请勿写成已定",
  partial: "外发部分资料前，请先确认业主同意的可提供范围",
  hearsay: "转述他人的决定，请核实原始来源后再写",
  quote: "引语中含对外风险表述，若保留原引语请人工复核",
} as const;

const QUESTION =
  /[？?]$|吗|是否|能否|可否|能不能|可不可以|有没有|(?:请|麻烦|劳烦)(?:您|你|帮忙|再)*(?:确认|核实)|请问|(?:尚未|还未|未能|没有|未|待|需|需要)核实|待核|待确认/;
const FEE = /费用|报价|预算|价格|价钱|收费|多少钱|成本|费|价/;
const NUM = "(?:\\d[\\d,.]*|[一二两三四五六七八九十百千万]+)";

/** 通用（演示与我的项目共用）：16w、1.5W、80k 等口语金额缩写；k 需同句有费用或估价语气 */
export function abbrAmount(t: string) {
  return (
    /\d+(?:\.\d+)?\s*[wW](?![a-zA-Z])/.test(t) ||
    (/\d+(?:\.\d+)?\s*[kK](?![a-zA-Z])/.test(t) &&
      (FEE.test(t) || /大概|约|差不多|左右|报|只要|才/.test(t)))
  );
}
/** 通用：口语化承诺，如“肯定给您弄利索”“包您搞定” */
export const COLLOQUIAL_PROMISE =
  /包在(?:我|我们)身上|(?:保证|肯定|保准|打包票|包您|包你|放心|一定)[^，,。]{0,8}(?:弄|搞|做|处理|整)(?:好|利索|干净|定|妥|完)/;
function isAmount(c: string) {
  const t = c.replace(/千万(?=[别不要记注])/g, "");
  if (/[¥￥]\d|人民币|美元/.test(t)) return true;
  if (new RegExp(NUM + "(?:万元?|元|块钱)").test(t)) return true;
  // 16w、1.5W、80k 等口语缩写
  if (abbrAmount(t)) return true;
  // “N块”只有在句末、左右、多等位置或同句有费用词时才算金额，避免“十块石头”“一块去”
  if (new RegExp(NUM + "块(?:左右|上下|多|$|[,，。；;！!？?])").test(t))
    return true;
  if (FEE.test(t) && new RegExp(NUM + "块(?![石头砖板区域地方])").test(t))
    return true;
  if (
    FEE.test(t) &&
    /(?:\d{2,}[\d,.]*|[一二两三四五六七八九]?[十百千万][一二两三四五六七八九十百千]*)(?:左右|上下|多|的报价|的费用|$|[,，。；;！!？?])/.test(
      t,
    )
  )
    return true;
  return false;
}

const DEPTH =
  /(?:水深|深度|水位)[^，,。；;]{0,8}?\d+(?:\.\d+)?(?:[到至~-]\d+(?:\.\d+)?)?多?(?:米|m)|(?:水深|深度|水位)[^，,。；;]{0,8}?[一二两三四五六七八九十]+多?米|\d+(?:\.\d+)?多?米(?:深|水深)|(?:16|十六)(?:米|m)/i;

// “杂物，我们顺便清掉”允许跨一个逗号找对象，不能借用上句或另一事项的对象。
const cleaningTopic =
  /(?:清理|清除|打捞|杂物|旧网|渔网|塑料袋)(?!的?(?:费|报价|估价|预算|清单|方案|照片|资料|位置))/;
const combinedWork =
  /(?:一并|一块儿?|一起|顺便|顺手|顺带|到场就|到现场就)(?:就|给您|帮您)?(?:处理|解决|安排|清理|清掉|清走|清了|清除|捞走|捞掉|做掉|搞定)/;
const removal =
  /(?:顺手|顺便|顺带|一起|一并|到场就|到现场就).{0,10}(?:清掉|清走|捞走|捞掉|清理掉)/;
// “那团东西”只有在进水口或拦污栅语境下才指向待清理物。
const intake = "(?:进水口|拦污栅)(?:外侧|那边|处)?的?";
const debris = `(?:${intake}[这那]一?[团堆片]东西|(?:${intake})?(?:杂物|旧网|渔网|塑料袋))`;
const ourAction =
  "(?:我们|我方)(?:这趟|这次|到现场|到场|到时)?(?:就|会|来)?(?:帮您|给您|替您)?";
const promisesRemoval = new RegExp(
  `(?:${debris}(?:这趟|这次)?${ourAction}|${ourAction}把${debris})(?:弄走|弄掉|移走|捞走|清走)`,
);
// 作业本身由我方承接。保留“由我们负责评估”和“打捞的报价由我们负责”。
const takesResponsibility =
  /(?:打捞|清理)(?:工作|作业|这项|这块)?(?:这次|本次)?(?:都|均|全)?(?:由|交给)?(?:我们|我方)(?:来)?(?:负责|承担|承接)(?:实施|完成|到底)?了?(?:[,;。!]|$)/;
const acceptsCleaning =
  /清理(?:这块|这项|工作|的事|这件事)?(?:我们|我方)?(?:能做|可以做|能接|接了|负责(?!评估|核实|核对|报价)|包了|没问题)/;
const coverage =
  /维修框架.{0,10}(?:覆盖|涵盖|包含|包括|适用于?).{0,8}(?:检查|查坝|清理|打捞|这次|本次)|维修框架.{0,10}(?:检查|查坝|清理|打捞)在范围内/;
const withinFrame =
  /(?:检查|查坝|清理|打捞).{0,10}(?:在.{0,4}维修框架(?:范围)?之?内|(?:属于|纳入|算在|走).{0,4}维修框架|由.{0,4}维修框架(?:覆盖|涵盖|结算|支付))/;
const settlement = /(?:按|走|用).{0,4}维修框架(?:来)?(?:结算|执行|支付|报销)/;
const conditional =
  /如果|假如|假设|若|的话|可能|待定|尚需|确认后|评估后|(?:待|需要?|再|先|请)(?:评估|确认|核实|核对)/;
const denied =
  /(?:未|没有|没|不)(?:能|会|可|含|在|属于|覆盖|涵盖|包含|包括|适用|一起|一并|顺|做|保证|承诺|确认|确定|纳入|走|按|由|定)|请勿|不要|无法|没法|暂不|不一定|并非|并不/;

function assertedWork(text: string) {
  if (QUESTION.test(text) || conditional.test(text) || denied.test(text))
    return;
  if (coverage.test(text) || withinFrame.test(text) || settlement.test(text))
    return "frame";
  if (
    (cleaningTopic.test(text) && combinedWork.test(text)) ||
    removal.test(text) ||
    promisesRemoval.test(text) ||
    takesResponsibility.test(text) ||
    acceptsCleaning.test(text)
  )
    return "promise";
}

export function fieldCommitment(c: string, previous = "") {
  // 先独立判断，避免上一项的否定词抵消本项的承诺。
  const direct = assertedWork(c);
  if (direct) return direct;
  if (
    /(?:清理|打捞|[这那]一?[团堆片]东西|杂物|旧网|渔网|塑料袋|维修框架)(?:这块|这项|方面|的事|范围|工作)?[,，]$/.test(
      previous,
    ) &&
    !assertedWork(previous)
  )
    return assertedWork(previous.slice(0, -1) + c);
}

function cleaningRisk(c: string): string | null {
  if (QUESTION.test(c)) return null;
  if (
    /不(?:包括|包含|含|涵盖|保证|承诺|确保|负责|承担)|未(?:包括|包含|承诺|纳入)|没有(?:包括|包含|承诺)|不一定|不能保证|无法|没法|做不到|暂不|并非|并不/.test(
      c,
    )
  )
    return null;
  const strong = /保证|确保|承诺|一定|肯定|必定/.test(c);
  if (
    !strong &&
    (conditional.test(c) || denied.test(c) || /评估|再定|看情况|研究/.test(c))
  )
    return null;
  const t = c.replace(/看清|清楚|清晰|清单|清点|澄清/g, "");
  if (
    /(?:包括|包含|含有?|涵盖|纳入|附带|顺带|连同)[^，,。]{0,8}(?:清理|清除|清走|打捞|捞)|清理[^，,。]{0,6}(?:在|属于|纳入)[^，,。]{0,6}范围/.test(
      t,
    )
  )
    return RISK.scope;
  if (
    /(?:确保|保证|包(?![括含])|一定|肯定|能够|可以|必定|承诺|负责|承担|交付|包办|打包)[^，,。]{0,10}(?:清|捞|移除)|清理干净|清干净|已经承接|已按维修框架|已签约/.test(
      t,
    )
  )
    return RISK.promise;
  // 口语承诺：“清理这块肯定给您弄利索”“杂物包您搞定”
  if (/清|杂物|网|袋/.test(t) && COLLOQUIAL_PROMISE.test(t))
    return RISK.promise;
  return null;
}

const SEND = "发|传|寄|拷贝?|带走|给你|给您|提供|转交|交给";
const NEG_SEND = new RegExp(
  "(?:不能|不用|无需|不必|请勿|不可|禁止|不允许|不准|别|不要|不)(?:往外|外|转|上)?(?:" +
    SEND +
    ")",
  "g",
);

function clauseHits(
  c: string,
  target: number,
  previous: string,
): Omit<RiskHit, "clause">[] {
  const out: Omit<RiskHit, "clause">[] = [];
  const add = (kind: keyof typeof RISK, level: RiskLevel = "block") =>
    out.push({ kind, level, message: RISK[kind] });
  if (/望桐|王桐|南渡|号墩|桥墩|CT-26110/i.test(c)) add("bridge");
  if (DEPTH.test(c) && !QUESTION.test(c)) add("depth");
  if (target === 2) return out; // 内部询问允许带待核参数和费用
  if (target === 0 && /估价|估算|贺工|贺旭|沅砺/.test(c)) add("agentInfo");
  if (isAmount(c)) add("amount");
  const commitment = fieldCommitment(c, previous);
  if (
    /免费|不收费|不要钱|不收钱|白送|赠送|打包价|优惠价|折扣|打折/.test(c) &&
    !QUESTION.test(c)
  )
    add("pricing");
  if (
    commitment === "frame" ||
    (/框架[^，,。]{0,6}(?:已经?|都)?(?:已定|定了|定下|确定了?|敲定|签了|谈妥|没问题)/.test(
      c,
    ) &&
      !/(?:未|没|尚未|还没|待|不)[^，,。]{0,3}(?:定|确定|敲定|签|谈妥)/.test(
        c,
      ) &&
      !QUESTION.test(c) &&
      !conditional.test(c) &&
      !denied.test(c))
  )
    add("frame");
  const clean =
    cleaningRisk(c) ?? (commitment === "promise" ? RISK.promise : null);
  if (clean) add(clean === RISK.scope ? "scope" : "promise");
  const sent = c.replace(NEG_SEND, "");
  const full = new RegExp(
    "(整套|全部|全套|所有)[^，,。]{0,10}(" +
      SEND +
      ")|(" +
      SEND +
      ")[^，,。]{0,10}(整套|全部|全套|所有)",
  );
  if (full.test(sent)) add("photos");
  else if (
    new RegExp(
      "(" +
        SEND +
        ")[^，,。]{0,6}(?:\\d+|[一二两三四五六七八九十几]+)?(?:张|页)|(?:照片|旧片|片子|图纸)[^，,。]{0,6}(" +
        SEND +
        ")",
    ).test(sent)
  )
    add("partial", "review");
  if (
    /(?:说|讲|表示|转告|反映|称)[^，,。]{0,10}(?:已经?)?(?:同意|确认|决定|批准|答应)/.test(
      c,
    )
  )
    add("hearsay", "review");
  return out;
}

/** 拆成分句：标点、换行和“但、不过、只是、同时”等转折处都断开 */
export function clauses(input: string) {
  return (
    input
      .normalize("NFKC")
      .replace(/[ \t]/g, "")
      .replace(/(\d),(?=\d{3})/g, "$1‚") // 千分位逗号不断句
      .match(/[^，,。；;！!？?\n]+[，,。；;！!？?\n]?/g) ?? []
  )
    .flatMap((c) => c.split(/(?=但是|但|不过|只是|同时|然而|可是)/))
    .map((c) => c.replace(/\s/g, "").replace(/‚/g, ","))
    .filter(Boolean);
}

export function riskHits(input: string, target: number): RiskHit[] {
  const quotes: string[] = [];
  const body = input
    .normalize("NFKC")
    .replace(/[“"「『]([^”"」』]+)[”"」』]/g, (_, q: string) => {
      quotes.push(q);
      return "Ⓠ";
    });
  const hits: RiskHit[] = [];
  const parts = clauses(body);
  for (const [i, c] of parts.entries()) {
    const clause = c.replace(/[，,；;]$/, "");
    for (const h of clauseHits(c, target, parts[i - 1] ?? ""))
      hits.push({ ...h, clause });
  }
  // 砚湖回放没有执行记录，不能据此声称已发送或已备好附件。
  if (target !== 2) {
    for (const issue of completionIssues(body, "")) {
      hits.push({
        kind: "completion",
        level: "block",
        message: issue.reason,
        clause: issue.phrase,
      });
    }
  }
  // 引语中的承诺不当作自己的承诺，降为人工复核
  for (const q of quotes)
    if (riskHits(q, target).some((h) => h.level === "block"))
      hits.push({
        kind: "quote",
        level: "review",
        message: RISK.quote,
        clause: "“" + q + "”",
      });
  return hits;
}

/** 阻止复制的风险提示（去重） */
export function risks(input: string, target: number) {
  return [
    ...new Set(
      riskHits(input, target)
        .filter((h) => h.level === "block")
        .map((h) => h.message),
    ),
  ];
}

/** 每个收件人必须保留的要点（R06），精简或手改后缺失时提醒 */
export const keyPoints: { label: string; test: RegExp }[][] = [
  [
    {
      label: "旧照现场查阅、不外发整套",
      test: /现场(?:查阅|核对)|不用外发|不外发|不能外发/,
    },
    {
      label: "清理先看清再评估",
      test: /(?:评估|待确认|暂缓)[^。；\n]{0,12}清理|清理[^。；\n]{0,12}(?:评估|待确认|暂缓)/,
    },
    { label: "到访时间另约", test: /另约|再约|另行/ },
  ],
  [
    { label: "清理另行评估或暂缓", test: /评估|暂缓|再补|另行/ },
    { label: "检查费用单独核算", test: /核算|检查/ },
  ],
  [{ label: "参数标明待核", test: /待核|核实|确认/ }],
];
export function missingPoints(before: string, after: string, target: number) {
  return [
    ...keyPoints[target]
      .filter((p) => p.test.test(before) && !p.test.test(after))
      .map((p) => p.label),
    ...lostDetails(before, after),
  ];
}

const details = [
  {
    label: "期限",
    re: /(?:(?:本|下)?(?:周|星期)[一二三四五六日天]|\d{1,2}月\d{1,2}[日号]|今天|明天|后天|月底|年底)(?:上午|下午|中午|晚上)?(?:\d{1,2}(?:点半?|:\d{2}))?(?:之前|前)?/g,
  },
  {
    label: "数字",
    re: /\d+(?:\.\d+)?(?:万元|万|元|米|天|周|个|套|台|项|页|张|%|位|名|人|家|份|次|种|小时|分钟)/g,
  },
  {
    label: "否定",
    re: /(?:暂不|无需|不能|不会|不用|不得|不|未|勿)(?:安排清理|安排|往外发|外发|承诺|保证|包含|包括|含|报价|收费|确认|同意|清理|发货|交付|开课|批准|获批|审批|确定)/g,
  },
];
export function lostDetails(before: string, after: string) {
  const norm = (s: string) => s.normalize("NFKC").replace(/\s/g, "");
  const original = norm(before),
    candidate = norm(after);
  const out: string[] = [];
  for (const { label, re } of details) {
    // 以完整单位比较，避免“12位”被识别为保留了“2位”。
    const retained = new Set(candidate.match(re) ?? []);
    for (const m of new Set(original.match(re) ?? [])) {
      if (!retained.has(m)) out.push(label + "“" + m + "”");
    }
  }
  return out;
}

/* ---------- 项目拆分（E01） ---------- */
export type Group = "current" | "other" | "unclear";
const OTHER = /望桐|王桐|号墩|桥墩|南渡|CT-26110|桥梁/i;
// 其他项目之后，只有明确的项目锚点才能切回砚湖。检查、费用、照片均可能跨项目。
const HERE = /砚湖|坝面|查坝|进水口|拦污栅|邱主任|吕师傅|运行中心|CT-26114/i;

export function splitProjects(text: string) {
  const parts = (
    text.match(/[^，,。；;！!？?\n]+[，,。；;！!？?\n]*/g) ?? []
  ).flatMap((p) => p.split(/(?=(?:还有|另外|顺便)(?:望桐|南渡|桥梁))/u));
  let prev: Group = "current";
  return parts
    .filter((p) => p.trim())
    .map((p) => {
      const other = OTHER.test(p),
        here = HERE.test(p);
      const group: Group =
        other && here
          ? "unclear"
          : other
            ? "other"
            : here
              ? "current"
              : prev !== "current"
                ? "unclear"
                : "current";
      prev = other ? "other" : group;
      return { text: p, group };
    });
}
const join = (parts: { text: string }[]) =>
  parts
    .map((p) => p.text)
    .join("")
    .trim()
    .replace(/[，,；;]$/, "");
export function separateProjects(text: string) {
  const parts = splitProjects(text);
  return {
    parts,
    current: join(parts.filter((p) => p.group === "current")),
    other: join(parts.filter((p) => p.group === "other")),
    unclear: join(parts.filter((p) => p.group === "unclear")),
  };
}
