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

function cleaningRisk(c: string): string | null {
  if (QUESTION.test(c)) return null;
  if (
    /不(?:包括|包含|含|涵盖|保证|承诺|确保|负责|承担)|未(?:包括|包含|承诺|纳入)|没有(?:包括|包含|承诺)|不一定|不能保证|无法|没法|做不到|暂不|并非|并不/.test(
      c,
    )
  )
    return null;
  const strong = /保证|确保|承诺|一定|肯定|必定/.test(c);
  if (!strong && /评估|再定|看情况|研究/.test(c)) return null;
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

function clauseHits(c: string, target: number): Omit<RiskHit, "clause">[] {
  const out: Omit<RiskHit, "clause">[] = [];
  const add = (kind: keyof typeof RISK, level: RiskLevel = "block") =>
    out.push({ kind, level, message: RISK[kind] });
  if (/望桐|王桐|南渡|号墩|桥墩|CT-26110/i.test(c)) add("bridge");
  if (DEPTH.test(c) && !QUESTION.test(c)) add("depth");
  if (target === 2) return out; // 内部询问允许带待核参数和费用
  if (target === 0 && /估价|估算|贺工|贺旭|沅砺/.test(c)) add("agentInfo");
  if (isAmount(c)) add("amount");
  if (
    /免费|不收费|不要钱|不收钱|白送|赠送|打包价|优惠价|折扣|打折/.test(c) &&
    !QUESTION.test(c)
  )
    add("pricing");
  if (
    /框架[^，,。]{0,6}(?:已经?|都)?(?:已定|定了|定下|确定了?|敲定|签了|谈妥|没问题)/.test(
      c,
    ) &&
    !/(?:未|没|尚未|还没|待|不)[^，,。]{0,3}(?:定|确定|敲定|签|谈妥)/.test(c) &&
    !QUESTION.test(c)
  )
    add("frame");
  const clean = cleaningRisk(c);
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
  for (const c of clauses(body)) {
    const clause = c.replace(/[，,；;]$/, "");
    for (const h of clauseHits(c, target)) hits.push({ ...h, clause });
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
    { label: "清理先看清再评估", test: /(?:评估|待确认|暂缓)[^。；\n]{0,12}清理|清理[^。；\n]{0,12}(?:评估|待确认|暂缓)/ },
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
