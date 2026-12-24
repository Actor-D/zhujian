export const tabs = [
  "原项目卡",
  "现场录音",
  "销售随记",
  "微信记录",
  "新增材料",
];
export type Source = {
  id: string;
  tab: number;
  at: string;
  who: string;
  text: string;
};
function group(tab: number, rows: string[][]): Source[] {
  return rows.map(([id, at, who, text]) => ({ id, tab, at, who, text }));
}
export const evidence = [
  ...group(0, [
    ["card", "12/15", "CT-26114", "砚湖大坝水下检查及进水口杂物清理"],
    ["owner", "05", "业主单位", "砚湖水库运行中心　邱主任、吕师傅（运行班）"],
    ["agent", "06", "代理单位", "沅砺工程服务有限公司　贺旭（工程部）"],
    ["amount", "08", "预估金额", "16 万元（贺工口头估算）"],
    [
      "scope",
      "12/09",
      "跟进记录",
      "贺工说水库要看一下坝面，进水口那边还缠了些旧网和塑料袋，问能不能一次做完。他们跟水库有个维修框架，想按次结算。",
    ],
    [
      "demo",
      "12/15",
      "跟进记录",
      "贺工约了运行中心，下周二下午过去。他可能赶不回来，到时打电话。让我带段机械爪抓东西的视频，说他们有人在展会上看过。",
    ],
  ]),
  ...group(1, [
    ["net", "00:51", "发言人 C", "是个网，网还是袋子这个我就不晓得了哈。"],
    [
      "depth",
      "01:16",
      "发言人 C",
      "十六米？哪有，你说的是不是那年放水那个，那个是……等下我问一下。",
    ],
    [
      "budget",
      "01:43",
      "发言人 A",
      "我都没听过十六万。还有那个你先听我讲完哈，我们这次一个就是坝，迎水面那段。原来的片我们有一套，有几个接缝的地方，想再看一下，现在有没有变。",
    ],
    [
      "clear",
      "02:42",
      "发言人 A",
      "检查是检查，清是清。说句实话，看一眼你跟我说能整我也不敢点头。我先要知道那是个什么，扯到哪里了。",
    ],
    ["pool", "03:09", "发言人 B", "今天带的是演示的一个不是实际在水库的。"],
    [
      "split",
      "04:11",
      "发言人 D",
      "你先各自写一个多少钱，底下再一共，能做你们做，不能做就叫人过来，反正我来对他们嘛。",
    ],
    [
      "frame",
      "04:25",
      "发言人 A",
      "咱那框架是维修那边，我们查坝子走的哪一个还不一定，这个话我不能在这儿说是你们接了。先写检查能给我什么，再有旁边那个，我们要看清楚。你别让人家先写保证清干净。",
    ],
    [
      "compare",
      "05:01",
      "发言人 C",
      "目前只要能跟我之前那几个点，那个每个点上次长什么样，这次长什么样。",
    ],
    [
      "plan",
      "05:37",
      "发言人 A",
      "方案价格往后放。缺什么，哪几张图，别要我整套图纸搬过来，带不走。",
    ],
    [
      "promise",
      "05:54",
      "发言人 B",
      "没问题，明天下午我列个清单发您，吕师傅这边我们加一个。",
    ],
  ]),
  ...group(2, [
    [
      "note",
      "16:39",
      "林可 · 手机便签",
      "砚湖，坝上那几条接缝，老吕要跟上次的照片对着看\n旧照片标位置了没？\n明天下午发邱主任，要哪几张图，谁到场。公司介绍别发了\n进水口那团东西，网还是袋子？水深没问到\n夹瓶子那个爪子能用吗，找研发问下\n16万邱主任都没听过\n周四的会要我去吗？贺工说的7号表，是桥上那张？",
    ],
  ]),
  ...group(3, [
    [
      "list",
      "17:09",
      "邱主任",
      "小林，明天下午那个单子你直接发我，我好分给他们几个去找",
    ],
    ["meet", "17:10", "邱主任", "周四我们交接班碰一下，你不用专门跑过来"],
    [
      "request",
      "17:13",
      "林可",
      "好的邱主任。上次拍接缝那几张，方便让吕师傅先发我看看吗？",
    ],
    [
      "photos",
      "17:18",
      "邱主任",
      "那套片子在资料室，你们来的时候我让人开门。整套不能往外发",
    ],
    [
      "price",
      "17:31",
      "贺旭",
      "小林，周五中午前能不能先给个大概的数？我下午得出去",
    ],
    ["empty", "17:32", "贺旭", "清东西那项实在估不了就先空着"],
    [
      "bridge",
      "17:33",
      "贺旭",
      "还有望桐7号墩那张表，许工说打出来最右边一列没了，你调一下再发我个 PDF 吧",
    ],
    [
      "ask",
      "17:42",
      "林可",
      "好，我看下。砚湖你们之前那个维修框架，具体能做哪些有清单吗？",
    ],
  ]),
];
export const people = [
  "邱主任 · 砚湖水库运行中心",
  "贺旭 · 沅砺工程",
  "研发团队 · 内部",
];
export const tasks = [
  {
    title: "给邱主任发资料清单",
    person: "邱主任",
    day: "12 月 23 日",
    state: "下午",
    refs: ["list", "photos"],
    tip: "请列明资料、图页与现场对接人，旧照现场查阅。",
  },
  {
    title: "确认工具适用性",
    person: "研发团队",
    day: "12 月 23 日",
    state: "建议安排",
    refs: ["pool", "clear"],
    tip: "核实水深、缠绕情况和工具限制，暂不承诺清理。",
  },
  {
    title: "反馈检查费用估算",
    person: "贺旭",
    day: "12 月 25 日",
    state: "中午前",
    refs: ["price", "empty"],
    tip: "先核算坝面检查费用，清理暂不计价。",
  },
  {
    title: "确认维修框架范围",
    person: "贺旭",
    day: "等待回复",
    state: "等待回复",
    refs: ["frame", "ask"],
    tip: "请贺工提供清单，暂不认定坝面检查可以按框架结算。",
  },
];
export const options = [
  ["到资料室查阅", "先确认可提供范围"],
  ["先观察，再评估工具", "暂缓，留作内部跟进"],
];
export function draft(photo = 0, clear = 0) {
  return [
    "邱主任，您好！为方便周四交接班分工，麻烦您帮忙协调三件事。资料按贵中心规定现场查阅，不用外发整套照片或图纸。",
    "备好历史照片",
    photo
      ? "请先确认迎水面接缝旧照及对应图页能否查阅、在哪里查阅，我们收到回复后再约时间现场核对。"
      : "请资料室找出迎水面这次要复看的几处接缝旧照，看看拍摄年份和有无点号。如有接缝布置图，只备标出这些点的几页，到访时现场核对。",
    "确认现场点位",
    clear
      ? "请吕师傅或熟悉现场的同事协助指认需要复看的接缝，方便按点对照新旧影像。"
      : "请吕师傅或熟悉现场的同事指认要复看的接缝，以及进水口拦污栅外侧杂物的大致位置。如有近期照片或水位、水深记录请一并备查，杂物是什么、缠在哪里先留待确认。",
    "协调对接人员",
    "请确认运行班和资料室的对接人，到访时间另约。坝面检查拟按点整理新旧影像并附位置索引，方便以后查找对照。" +
      (clear ? "" : "进水口先看清情况，再单独评估能否清理。") +
      "您先回我哪些资料能找到、哪位同事方便对接就好，谢谢！",
  ];
}
/** 某一步换成另一选项时，成稿中逐句的增删 */
export function choiceDiff(choices: number[], step: number) {
  const other = choices.map((x, k) => (k === step ? 1 - x : x));
  const split = (parts: string[]) =>
    parts.flatMap((p) => p.split(/(?<=[。！？])/).filter(Boolean));
  const now = split(draft(...choices)),
    alt = split(draft(...other));
  return {
    added: now.filter((x) => !alt.includes(x)),
    removed: alt.filter((x) => !now.includes(x)),
  };
}
export const initialDrafts = [
  draft(),
  [
    "贺工，您好！砚湖先按坝面检查核算，清理等现场条件和工具评估有结果再补。方便把维修框架覆盖的项目清单发我一下吗？",
  ],
  [
    "麻烦评估砚湖进水口工具适用性。杂物形态、缠绕情况和水深待核。请列一下还需哪些资料，以及坝面点位对照的拍摄条件。",
  ],
];
export function format(parts: string[]) {
  return parts
    .map((s, i) => (i % 2 ? Math.ceil(i / 2) + "、" + s : s))
    .join("\n");
}
export const fields = [
  "代理意向",
  "跟进任务",
  "业主需求",
  "现场条件",
  "待核事项",
  "沟通草稿",
] as const;
export type Field = (typeof fields)[number];
export const original: Record<Field, string> = {
  代理意向: "分项估价",
  跟进任务: "分项核价",
  业主需求: "按接缝点位对照影像，先看清杂物",
  现场条件: "水深、材质及缠绕情况待核",
  待核事项: "维修框架是否适用",
  沟通草稿: "保留原稿",
};
export const example = "清理先不做了，先把坝面检查的费用给我。";
/** 可编辑的实时分析示例，不走预生成结果，依次轮换 */
export const liveExamples = [
  {
    who: "邱主任",
    text: "资料室周五上午有人在，可以过来看片子。吕师傅说进水口那团像是旧渔网，水深他回头查下记录。",
  },
  {
    who: "吕师傅",
    text: "我上周在拦污栅那边看了一眼，东西挂在外侧偏左，水浅的时候能看到一截绳子。",
  },
  {
    who: "贺旭",
    text: "维修框架那个清单我找到了，里面只有闸门和启闭机，没写坝面检查。",
  },
];
export type Change = { field: Field; value: string; quote: string };
export const exampleChanges: Change[] = [
  { field: "代理意向", value: "暂缓清理", quote: "清理先不做了" },
  {
    field: "跟进任务",
    value: "优先核算检查费",
    quote: "先把坝面检查的费用给我",
  },
  {
    field: "沟通草稿",
    value:
      "贺工，收到。坝面检查费用我先核算。清理按您的反馈暂缓，业主那边的安排还需另行确认。",
    quote: example,
  },
];
export type RiskHit = { message: string; clause: string };
const NUM = "[一二两三四五六七八九十百千]+";
const RISK = {
  bridge: "混入桥梁项目，请移除相关内容",
  depth: "16 米未获确认，请改为水深待核",
  amount: "费用未经核定，请移除具体金额",
  scope: "清理范围尚未确认，请勿写成已包含清理",
  promise: "清理能力或承接范围未确认，请改成单独评估",
  photos: "整套旧片不能外发，请安排现场查阅",
};
function isAmount(c: string) {
  const t = c.replace(/千万(?=[别不要记注])/g, "");
  return (
    /\d[\d,.]*(?:万|元|块)|[¥￥]\d|人民币/.test(t) ||
    new RegExp(NUM + "(?:万|元|块钱)").test(t) ||
    new RegExp(
      "[一二两三四五六七八九]*[十百千][一二两三四五六七八九十百千]*块",
    ).test(t) ||
    (new RegExp(NUM + "块").test(t) &&
      /费用|报价|预算|价格|价钱|收费|多少钱|成本|大概|左右|差不多/.test(t))
  );
}
/** 按分句判断清理相关表述：询问、否定放行，评估在无强保证词时放行 */
function cleaningRisk(c: string): string | null {
  if (
    /[？?]$/.test(c) ||
    /吗|是否|能否|可否|能不能|可不可以|有没有|请确认|麻烦确认|请问/.test(c)
  )
    return null;
  if (
    /不(?:包括|包含|含|涵盖|保证|承诺|确保|负责)|不能保证|无法|暂不|并非|未包括|没有包括/.test(
      c,
    )
  )
    return null;
  const strong = /保证|确保|承诺|一定|肯定|必定/.test(c);
  if (!strong && /评估|待核|待确认|再定|看情况|研究/.test(c)) return null;
  const t = c.replace(/看清|清楚|清晰|清单|清点|澄清/g, "");
  if (
    /(?:包括|包含|含有?|涵盖|纳入|附带|顺带|连同)[^，。]{0,8}(?:清理|清除|清走|打捞|捞)/.test(
      t,
    )
  )
    return RISK.scope;
  if (
    /(?:确保|保证|包(?![括含])|一定|肯定|能够|可以|必定|承诺|负责)[^，。]{0,10}(?:清|捞|移除)|清理干净|清干净|已经承接|已按维修框架|已签约/.test(
      t,
    )
  )
    return RISK.promise;
  return null;
}
export function riskHits(input: string, target: number): RiskHit[] {
  const clauses =
    input
      .normalize("NFKC")
      .replace(/[ \t]/g, "")
      .match(/[^，,。；;！!？?\n]+[，,。；;！!？?\n]?/g) ?? [];
  const hits: RiskHit[] = [];
  for (const raw of clauses) {
    const c = raw.replace(/\s/g, "");
    const clause = c.replace(/[，,；;]$/, "");
    const add = (message: string) => hits.push({ message, clause });
    if (/望桐|王桐|南渡|号墩|CT-26110/i.test(c)) add(RISK.bridge);
    if (target === 2) continue;
    if (/(?:16|十六)米|水深(?:为|约)?16m/i.test(c)) add(RISK.depth);
    if (isAmount(c)) add(RISK.amount);
    const clean = cleaningRisk(c);
    if (clean) add(clean);
    if (
      /(整套|全部|全套|所有).{0,10}(发|传|寄|拷|带走)|(发|传|寄|拷).{0,10}(整套|全部|全套|所有)/.test(
        c.replace(
          /(?:不能|不用|无需|不必|请勿|不可|禁止|不允许|不准|别|不要)(?:往外|外|转|上)?[发传寄拷]/g,
          "",
        ),
      )
    )
      add(RISK.photos);
  }
  return hits;
}
export function risks(input: string, target: number) {
  return [...new Set(riskHits(input, target).map((h) => h.message))];
}
export function separateProjects(text: string) {
  const sections = text.split(
    /(?<=[。；！？\n])|(?=(?:还有|另外|顺便)(?:望桐|南渡|桥梁))/u,
  );
  const other: string[] = [],
    current: string[] = [];
  for (const part of sections) {
    if (/望桐|王桐|号墩|南渡|CT-26110|桥梁/i.test(part)) other.push(part);
    else current.push(part);
  }
  return { current: current.join("").trim(), other: other.join("").trim() };
}
