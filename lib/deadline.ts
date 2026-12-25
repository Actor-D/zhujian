import { tasks, type Source, type Change } from "./project.ts";

export type Schedule = { day: string; state: string; sourceId?: string };
export type AddedTask = { title: string; source: Source; schedule?: Schedule };

const when =
  /(?:\d{4}[-年/.])?\d{1,2}月\d{1,2}[日号]|(?:\d{4}[-/.]\d{1,2}[-/.]|\d{1,2}\/)\d{1,2}|(?:本|这|下)?(?:周|星期|礼拜)[一二三四五六日天]|今天|明天|后天|月底|下周末|本周末/g;
const suffix =
  /^(?:上午|中午|下午|傍晚|晚上|早上|下班)?(?:(?:\d{1,2}[:：]\d{2}|[一二三四五六七八九十两\d]{1,3}[点时]半?))?(?:之前|以前|前|截止)?/;
const uncertain: Schedule = { day: "期限待确认", state: "待跟进" };
const initial: Schedule = {
  day: tasks[2].day,
  state: tasks[2].state,
  sourceId: "price",
};

export function isPriceTask(who: string, title: string) {
  return who === "贺旭" && /检查费|核算|估价|报价|费用/.test(title);
}

function validDate(y: number, m: number, d: number) {
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d
    ? date
    : undefined;
}
function formatDay(date: Date, year: boolean) {
  return (
    (year ? date.getUTCFullYear() + " 年 " : "") +
    (date.getUTCMonth() + 1) +
    " 月 " +
    date.getUTCDate() +
    " 日"
  );
}
// 相对日期只以用户提供的消息日期为锚点，绝不使用查看页面的当天。
function resolve(label: string, tail: string, stamp: string): Schedule {
  const absolute = label.match(
    /^(?:(\d{4})[-年/.])?(\d{1,2})[-月/.](\d{1,2})[日号]?$/,
  );
  if (absolute) {
    const date = validDate(
      Number(absolute[1] || 2000),
      +absolute[2],
      +absolute[3],
    );
    return date
      ? { day: formatDay(date, !!absolute[1]), state: tail || "待跟进" }
      : uncertain;
  }
  const raw = label + tail;
  const unknown = { day: raw, state: "日期待确认" };
  const anchor = stamp.match(
    /^(\d{4})[-年/.](\d{1,2})[-月/.](\d{1,2})(?:[日号]|\s|T|$)/,
  );
  if (!anchor) return unknown;
  const date = validDate(+anchor[1], +anchor[2], +anchor[3]);
  if (!date) return unknown;
  let days = ["今天", "明天", "后天"].indexOf(label);
  if (days < 0) {
    const dow = "一二三四五六日".indexOf(label.replace(/天$/, "日").slice(-1));
    if (dow < 0) return unknown;
    days =
      dow - ((date.getUTCDay() + 6) % 7) + (label.startsWith("下") ? 7 : 0);
    if (days < 0) return unknown;
  }
  date.setUTCDate(date.getUTCDate() + days);
  return {
    day: formatDay(date, date.getUTCFullYear() !== +anchor[1]),
    state: raw,
  };
}

// 只在任务引文所在的本项目语句中找时间，防止把另一事项或项目的日期带入。
function fromQuote(source: Source, quote: string): Schedule | undefined {
  const text = source.scoped ?? source.text;
  const start = text.indexOf(quote);
  if (!quote || start < 0) return;
  if (start !== text.lastIndexOf(quote) && text.match(when)) return uncertain;
  const preceding = (
    text
      .slice(0, start)
      .split(/[。；;！？\n]/)
      .at(-1) ?? ""
  ).split(/[，,]/);
  let before = preceding.pop() ?? "";
  const last = preceding.at(-1);
  if (
    last &&
    /^(?:请|最迟|麻烦|务必|改到)?(?:下?周[一二三四五六日天]|明天|今天|后天)(?:上午|中午|下午)?前$/.test(
      last,
    )
  )
    before = last + before;
  const after = text.slice(start + quote.length).split(/[，,。；;！？\n]/)[0];
  const clause = before + quote + after;
  const dates = [...clause.matchAll(when)];
  if (!dates.length)
    return /另约|另行通知|日期待定|期限待定|时间待定|取消期限|延期|暂不定/.test(
      clause,
    )
      ? uncertain
      : undefined;
  if (
    dates.length > 1 ||
    /不再|并非|不是|取消|改期|作废|不用|无需|别在/.test(
      clause.split(/[，,。；;！？\n]/).find((part) => part.match(when)) ?? "",
    )
  )
    return uncertain;
  const match = dates[0];
  const tail =
    clause.slice(match.index + match[0].length).match(suffix)?.[0] ?? "";
  return { ...resolve(match[0], tail, source.at), sourceId: source.id };
}

export function savedSchedule(
  job: AddedTask | undefined,
  price = false,
): Schedule {
  if (!job) return initial;
  // 旧记录没有保存引文，不能用其他任务的时间补齐。
  if (job.schedule) return job.schedule;
  const scoped = job.source.scoped ?? job.source.text;
  const candidates = scoped
    .split(/[。；;！？\n]/)
    .filter((line) =>
      price
        ? /费用|核算|估价|报价|检查费/.test(line)
        : line.includes(job.title),
    );
  if (candidates.length === 1) {
    const due = fromQuote(job.source, candidates[0]);
    if (due) return due;
  }
  return price ? initial : { day: "待安排", state: "待跟进" };
}
export function taskPlan(change: Change, source: Source, previous?: AddedTask) {
  const price = isPriceTask(source.who, change.value);
  const old = price ? savedSchedule(previous, true) : undefined;
  const schedule = fromQuote(source, change.quote) ??
    old ?? { day: "待安排", state: "待跟进" };
  return { price, old, schedule };
}
export function scheduleText({ day, state }: Schedule) {
  return state === "待跟进" ? day : day + " · " + state;
}
export function followUpTasks(work: AddedTask[], priceUpdate?: AddedTask) {
  const base = tasks.map((t, i) => {
    if (i !== 2 || !priceUpdate) return t;
    const schedule = savedSchedule(priceUpdate, true);
    const refs = new Set([priceUpdate.source.id, "empty"]);
    if (schedule.sourceId) refs.add(schedule.sourceId);
    return { ...t, ...schedule, title: priceUpdate.title, refs: [...refs] };
  });
  return [
    ...base,
    ...work.map((job) => ({
      title: job.title,
      person: job.source.who,
      ...savedSchedule(job),
      refs: [job.source.id],
      tip: "由新增材料确认的任务。",
    })),
  ];
}
