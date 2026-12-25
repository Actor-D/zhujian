import { useState, useEffect, useRef } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Clock3,
  Copy,
  FileCheck2,
  Folder,
  Info,
  MapPin,
  Search,
  Undo2,
} from "lucide-react";
import {
  followUpTasks,
  scheduleText,
  isPriceTask,
  taskPlan,
} from "@/lib/deadline";
import { useDesk } from "./workspace";
import { Lake, Rov } from "./art";
import { Button } from "./ui/button";
import {
  tasks,
  tabs,
  format,
  riskHits,
  risks,
  people,
  fields,
  initialDrafts,
} from "@/lib/project";
export function Tabs({
  labels,
  value,
  onChange,
}: {
  labels: string[];
  value: number;
  onChange: (i: number) => void;
}) {
  return (
    <div className="tabs">
      {labels.map((t, i) => (
        <button key={i} aria-pressed={i === value} onClick={() => onChange(i)}>
          {t}
        </button>
      ))}
    </div>
  );
}
function Tick({ i }: { i: number }) {
  const { data, toggle } = useDesk();
  return (
    <input
      type="checkbox"
      aria-label={"完成任务 " + (i + 1)}
      checked={data.done.includes(i)}
      onChange={() => toggle(i)}
    />
  );
}
/** 主任务进度（U02）：看原话 → 定口径 → 复制清单 */
export function Steps() {
  const w = useDesk(),
    { data } = w;
  const copiedNow =
    w.copied?.target === 0 && w.copied.text === format(data.drafts[0]);
  const at = copiedNow ? 3 : data.reviewed ? 2 : w.page === 1 ? w.step : 0;
  return (
    <ol
      className="flex flex-wrap gap-x-3 gap-y-1 text-[13px] mt-2"
      aria-label="主任务进度"
    >
      {["看原话", "定口径", "复制清单"].map((x, i) => (
        <li
          key={x}
          aria-current={i === at ? "step" : undefined}
          className={
            i < at
              ? "text-teal-700"
              : i === at
                ? "font-bold text-slate-900"
                : "text-slate-400"
          }
        >
          {i < at ? "✓ " : i + 1 + ". "}
          {x}
        </li>
      ))}
    </ol>
  );
}
export function Overview() {
  const w = useDesk();
  const { data } = w;
  const items = taskList(w);
  const first = items.findIndex((_, i) => !data.done.includes(i));
  return (
    <>
      <div className="heading">
        <h1>砚湖水库</h1>
        <span className="tag">需求摸底</span>
        <small className="ml-auto flex items-center gap-2">
          <Clock3 size={16} />
          情境回放 · 12/22 17:45
        </small>
      </div>
      <div className="hero">
        <Lake />
        <span>
          <MapPin size={16} />
          坝面检查与进水口杂物确认
        </span>
      </div>
      <div className="priority">
        <Rov />
        <div>
          <b>{first < 0 ? "本轮跟进完成" : "优先任务"}</b>
          <h2>
            {first === 0
              ? "给邱主任准备资料清单"
              : items[first]?.title || "暂无待跟进事项"}
          </h2>
          <small className="flex items-center gap-2">
            <Clock3 size={17} />
            {first === 0
              ? "12 月 23 日下午前 · 交给业主邱主任"
              : items[first]
                ? scheduleText(items[first])
                : "查看完成记录"}
          </small>
          {first === 0 && <Steps />}
        </div>
        <Button
          onClick={() => {
            if (first === 0) {
              if (data.ready) w.compose(0);
              else w.jump("photos");
            } else {
              w.selectTask(Math.max(first, 0));
              w.go(3);
            }
          }}
        >
          {first === 0 ? (data.ready ? "继续编辑" : "核对并起草") : "查看任务"}
          <ArrowRight />
        </Button>
        {first === 0 && !data.reviewed && (
          <small className="priority-hint">
            先核对：旧照怎么拿、清理写不写
          </small>
        )}
      </div>
      <div className="section-title">
        <h2>跟进事项</h2>
        <button className="link" onClick={() => w.go(3)}>
          查看全部 <ArrowUpRight />
        </button>
      </div>
      <div className="gridrow head">
        <span>事项</span>
        <span>对接人</span>
        <span>时间 / 状态</span>
      </div>
      {items.map((t, i) =>
        first === i ? null : (
          <div key={i} className="gridrow">
            <div className="flex items-center gap-3">
              <Tick i={i} />
              <button
                className="text-left hover:text-teal-700"
                onClick={() => {
                  w.selectTask(i);
                  w.go(3);
                }}
              >
                {t.title}
              </button>
            </div>
            <span>{t.person}</span>
            <span>
              {data.done.includes(i) ? (
                "已完成"
              ) : i === 2 || i >= 4 ? (
                scheduleText(t)
              ) : (
                <span className="tag">{i === 1 ? "待核实" : t.state}</span>
              )}
            </span>
          </div>
        ),
      )}
      <h2 className="mt-7 mb-3">项目联系人</h2>
      <div className="contacts">
        {["邱主任 · 业主", "吕师傅 · 运行班", "贺旭 · 代理"].map((name, i) => (
          <button
            key={i}
            onClick={() =>
              w.jump(i === 2 ? "price" : i === 1 ? "compare" : "list")
            }
          >
            <i>{name[0]}</i>
            {name}
          </button>
        ))}
      </div>
    </>
  );
}
export function Review() {
  const w = useDesk(),
    { ref, sources } = w;
  const [filter, search] = useState(""),
    [expanded, expand] = useState(false);
  const rows = sources.filter(
    (s) => s.tab === ref.tab && (s.text + s.who + s.at).includes(filter),
  );
  useEffect(() => {
    search("");
    requestAnimationFrame(() =>
      document.getElementById(w.source)?.scrollIntoView({ block: "nearest" }),
    );
  }, [w.source]);
  return (
    <>
      <div className="heading">
        <h1>拜访复盘</h1>
        <small className="ml-auto flex gap-1 items-center">
          <MapPin size={16} />
          砚湖水库
        </small>
      </div>
      <Tabs
        labels={tabs.slice(0, w.data.added.length ? 5 : 4)}
        value={ref.tab}
        onChange={(i) => {
          search("");
          w.focus(sources.find((s) => s.tab === i)!.id);
        }}
      />
      <div className="section-title">
        <b>
          {
            [
              "CT-26114 · 拜访前",
              "录音节选 · 相对时间",
              "林可 · 12 月 22 日",
              "微信记录 · 12 月 22 日",
              "补充材料",
            ][ref.tab]
          }
        </b>
        <Button
          variant="ghost"
          size="icon"
          aria-label="搜索材料"
          onClick={() => {
            expand(!expanded);
            search("");
          }}
        >
          <Search />
        </Button>
      </div>
      {expanded && (
        <input
          autoFocus
          className="field"
          value={filter}
          onChange={(e) => search(e.target.value)}
          placeholder="搜索当前材料"
        />
      )}
      {!rows.length && <p className="empty">没有匹配的原文</p>}
      {rows.map((s) => (
        <button
          key={s.id}
          id={s.id}
          className={"source " + (s === ref ? "selected" : "")}
          onClick={() => {
            w.focus(s.id);
            if (["photos", "clear"].includes(s.id))
              w.review(s.id === "photos" ? 0 : 1);
            w.openPanel();
          }}
        >
          <small>{s.at}</small>
          <div>
            <b>
              {s.who}
              {s.id === "bridge" && " · 其他项目"}
            </b>
            <p>
              {s.id === "photos" ? (
                <>
                  那套片子在资料室，你们来的时候我让人开门。
                  <strong className="underline underline-offset-4 text-teal-700">
                    整套不能往外发
                  </strong>
                </>
              ) : (
                s.text
              )}
            </p>
            {s.excluded && (
              <small className="block mt-1">
                原文保留供追溯。问答、草稿和任务只使用：“{s.scoped}”。已排除：
                <span className="line-through">{s.excluded}</span>
              </small>
            )}
            {s.status && <small className="block mt-1">{s.status}</small>}
          </div>
        </button>
      ))}
      <Button className="mobile-action" onClick={w.openPanel}>
        核对依据 <ArrowRight />
      </Button>
    </>
  );
}
export function Card() {
  const w = useDesk(),
    { pending, data, checked } = w;
  return (
    <>
      <small>项目卡</small>
      <h1 className="mb-5">砚湖水库</h1>
      <Tabs
        labels={["当前记录", "变更预览"]}
        value={Number(w.diff)}
        onChange={(i) => w.showDiff(!!i)}
      />
      {!w.diff ? (
        <>
          <div className="section-title">
            <h2>CT-26114 · 需求摸底</h2>
            <button className="link" onClick={() => w.jump("card")}>
              原项目卡 <ArrowUpRight />
            </button>
          </div>
          {[
            ["业主单位", "砚湖水库运行中心 · 邱主任、吕师傅"],
            ["代理单位", "沅砺工程服务有限公司 · 贺旭"],
            ["金额", "16 万元 · 代理口头估算，业主未确认"],
            ...Object.entries(data.values).filter(([k]) => k !== "沟通草稿"),
          ].map(([k, v]) => (
            <div key={k} className="record">
              <small>{k}</small>
              <span>{v}</span>
            </div>
          ))}
          <div className="section-title">
            <h3>变更记录</h3>
            {w.undo && (
              <button
                className="link"
                onClick={() => {
                  if (
                    confirm(
                      "恢复到最近一次更新前？之后的任务和草稿修改也会撤销。",
                    )
                  )
                    w.undo?.();
                }}
              >
                <Undo2 />
                撤销最近更新
              </button>
            )}
          </div>
          {data.history.length ? (
            data.history.map((x, i) => (
              <button
                className="block my-2 text-teal-700"
                key={i}
                onClick={() =>
                  w.jump(data.added[data.added.length - 1 - i].id, true)
                }
              >
                {x} ↗
              </button>
            ))
          ) : (
            <small>暂无变更 · 新增材料后可逐项核对</small>
          )}
          {data.history.length > 0 && !pending && (
            <Button variant="outline" className="mt-4" onClick={w.add}>
              用自己写的消息再试一次
            </Button>
          )}
        </>
      ) : !pending ? (
        <div className="empty">
          <h3>还没有待确认的变更</h3>
          <p>粘贴新消息，或使用贺工的模拟消息查看影响。</p>
          <Button onClick={w.add}>新增材料</Button>
        </div>
      ) : (
        <PendingView />
      )}
    </>
  );
}
/** 变更预览（C01–C03）：先说明来源、数量和不会改变的内容，再逐项选择 */
function PendingView() {
  const w = useDesk(),
    { data, checked } = w,
    pending = w.pending!;
  const s = pending.source,
    idx = s.who === "贺旭" ? 1 : 0;
  const selected = pending.changes.filter((_, i) => checked.includes(i));
  const fieldsChanged = new Set(selected.map((c) => c.field));
  const unchanged = fields
    .filter((f) => f !== "沟通草稿" && !fieldsChanged.has(f))
    .map((f) =>
      f === "业主需求" && s.who !== "邱主任"
        ? "业主需求（" + s.who + "不能代表业主）"
        : f,
    );
  const draftNames = ["业主清单", "贺工回复", "研发询问"];
  const untouchedDrafts = draftNames.filter(
    (_, k) => !(fieldsChanged.has("沟通草稿") && k === idx),
  );
  const reopen =
    data.done.includes(2) &&
    selected.some((c) => c.field === "跟进任务" && isPriceTask(s.who, c.value));
  const overwrite =
    fieldsChanged.has("沟通草稿") &&
    format(data.drafts[idx]) !== format(initialDrafts[idx]);
  const editedSince =
    format(data.drafts[idx]) !== format(pending.base[idx] ?? []);
  return (
    <>
      <div className="quote">
        <small>
          {pending.demo ? "模拟新增消息" : "新增材料"}　 |　{s.who} · {s.at}
        </small>
        <p>“{s.scoped ?? s.text}”</p>
        {s.excluded && (
          <small className="block mt-2" data-testid="excluded">
            已排除，未交给模型：
            <span className="line-through">{s.excluded}</span>
          </small>
        )}
      </div>
      <div className="blocktext mb-4" data-testid="change-summary">
        <p>
          共 {pending.changes.length} 项建议，当前勾选 {checked.length} 项。
          {!!pending.filtered?.length &&
            "另有 " + pending.filtered.length + " 项未通过校验。"}
        </p>
        <small className="block">
          不会改变：{[...unchanged, ...untouchedDrafts].join("、")}
        </small>
        {reopen && (
          <p className="warn">将重新打开已完成的任务「{tasks[2].title}」。</p>
        )}
        {overwrite && (
          <p className="warn">
            将影响已有的{draftNames[idx]}
            {editedSince ? "（分析后你又修改过）" : ""}
            ，确认时可选择保留、追加或替换。
          </p>
        )}
      </div>
      {pending.changes.length > 0 && (
        <>
          <h2 className="mb-4">选择要更新的内容</h2>
          <div className="diff head">
            <span>事项</span>
            <span>当前记录</span>
            <span />
            <span>建议更新</span>
          </div>
        </>
      )}
      {pending.changes.map((c, i) => {
        const plan =
          c.field === "跟进任务" ? taskPlan(c, s, data.priceUpdate) : undefined;
        const blocked =
          c.field === "沟通草稿" ? risks(c.value, idx) : ([] as string[]);
        return (
          <div
            key={i}
            className={"diff " + (checked.includes(i) ? "selected" : "")}
          >
            <label className="flex gap-2 items-center">
              <input
                type="checkbox"
                checked={checked.includes(i)}
                disabled={!!blocked.length && !checked.includes(i)}
                onChange={() =>
                  w.check(
                    checked.includes(i)
                      ? checked.filter((x) => x !== i)
                      : [...checked, i],
                  )
                }
              />
              {c.field}
            </label>
            <span>
              {c.field === "沟通草稿" ? "保留原稿" : data.values[c.field]}
            </span>
            <ArrowRight size={17} />
            <div>
              <textarea
                rows={1}
                aria-label={"编辑" + c.field}
                title={c.value}
                value={c.value}
                onChange={(e) =>
                  w.preview({
                    ...pending,
                    changes: pending.changes.map((x, k) =>
                      i === k ? { ...x, value: e.target.value } : x,
                    ),
                  })
                }
              />
              <small className="block text-slate-500">依据“{c.quote}”</small>
              {plan && (
                <small
                  className="block mt-1 text-teal-800"
                  data-testid="task-deadline"
                >
                  {plan.old && <>原期限 {scheduleText(plan.old)} → </>}
                  采纳后 {scheduleText(plan.schedule)}
                </small>
              )}
              {blocked.map((x) => (
                <p key={x} className="warn">
                  {x}
                </p>
              ))}
            </div>
          </div>
        );
      })}
      {!pending.changes.length && (
        <p data-testid="no-change">
          {pending.filtered?.length
            ? "模型提出的建议都未通过校验，项目记录不会变化。"
            : "模型认为这条消息没有需要更新的字段。"}
          {pending.answer}
        </p>
      )}
      {!!pending.filtered?.length && (
        <div className="mt-4" data-testid="filtered">
          <h3>未通过校验的建议</h3>
          {pending.filtered.map((f, i) => (
            <small key={i} className="block my-1">
              {f.field}：{f.value} —— {f.reason}
            </small>
          ))}
        </div>
      )}
      <small className="flex items-center gap-2 mt-4">
        <Info size={16} />
        建议可编辑，未选中的内容保持不变。确认前不会写入项目记录。
      </small>
      <div className="foot flex-wrap">
        <span>已选 {checked.length} 项</span>
        <Button variant="ghost" onClick={w.backToEdit}>
          返回修改
        </Button>
        <Button variant="ghost" onClick={w.discard}>
          放弃本批
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            w.check([]);
            w.acceptNone();
          }}
        >
          仅保存材料
        </Button>
        <Button
          disabled={
            !checked.length ||
            selected.some(
              (c) => c.field === "沟通草稿" && risks(c.value, idx).length > 0,
            )
          }
          onClick={() => w.accept()}
        >
          确认所选更新
        </Button>
      </div>
    </>
  );
}
export function taskList(w: ReturnType<typeof useDesk>) {
  return followUpTasks(w.data.work, w.data.priceUpdate);
}
export function Tasks() {
  const w = useDesk(),
    items = taskList(w);
  const [finished, filter] = useState(Number(w.data.done.includes(w.task)));
  const list = items
    .map((t, i) => ({ ...t, i }))
    .filter((t) => +w.data.done.includes(t.i) === finished);
  const next = list.find((t) => t.i === w.task)?.i ?? list[0]?.i ?? -1;
  useEffect(() => {
    w.selectTask(next);
  }, [next, w.selectTask]);
  return (
    <>
      <div className="heading">
        <h1>跟进中心</h1>
        <span className="tag">砚湖水库</span>
      </div>
      <Tabs
        labels={[
          "待跟进 " + (items.length - w.data.done.length),
          "已完成 " + w.data.done.length,
        ]}
        value={finished}
        onChange={(i) => {
          filter(i);
          w.selectTask(
            items.findIndex((_, k) => +w.data.done.includes(k) === i),
          );
        }}
      />
      {!list.length && (
        <p className="empty">
          {finished ? "暂无已完成事项" : "全部跟进事项已完成"}
        </p>
      )}
      {Array.from(new Set(list.map((t) => t.day))).map((day) => (
        <section className="mt-7" key={day}>
          <h2 className="flex gap-3 items-center mb-3">
            <Calendar size={21} />
            {day}
          </h2>
          {list
            .filter((t) => t.day === day)
            .map((t) => (
              <div
                key={t.i}
                className={"task " + (w.task === t.i ? "selected" : "")}
              >
                <Tick i={t.i} />
                <button
                  onClick={() => {
                    w.selectTask(t.i);
                    w.setChat(false);
                    w.openPanel();
                  }}
                >
                  {t.title}
                  <small>
                    {t.i === 0
                      ? w.data.ready
                        ? "下午 · 已起草"
                        : "下午"
                      : t.person + (t.i === 3 ? "" : " · " + t.state)}
                  </small>
                </button>
              </div>
            ))}
        </section>
      ))}
      <div className="foot">
        <button className="link" onClick={() => w.popup("其他项目")}>
          <Folder />
          其他项目　 望桐桥 · 修正表格缺列 <ArrowUpRight />
        </button>
      </div>
    </>
  );
}
export function Draft() {
  const w = useDesk(),
    parts = w.data.drafts[w.target],
    text = format(parts);
  const hits = riskHits(text, w.target);
  const blocks = hits.filter((h) => h.level === "block"),
    reviews = hits.filter((h) => h.level === "review");
  const warnings = [...new Set(blocks.map((h) => h.message))];
  const notes = [...new Set(reviews.map((h) => h.message))];
  const empty = parts.findIndex((p) => !p.trim());
  const copiedHere = w.copied?.target === w.target ? w.copied : null;
  const editable = useRef<HTMLDivElement>(null);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      w.setCopied({ target: w.target, text });
    } catch {
      w.popup("微信预览");
      w.notify("剪贴板不可用，请在预览中全选并手动复制");
    }
  }
  return (
    <>
      <div className="heading">
        <h1>沟通助手</h1>
        <small className="ml-auto flex gap-2 items-center">
          <FileCheck2 size={16} />
          本地草稿
        </small>
      </div>
      <div className="recipient">
        收件人
        <select
          aria-label="收件人"
          value={w.target}
          onChange={(e) => w.compose(+e.target.value)}
        >
          {people.map((x, i) => (
            <option key={x} value={i}>
              {x}
            </option>
          ))}
        </select>
        <b className="ml-auto">{w.target === 2 ? "内部沟通" : "微信草稿"}</b>
      </div>
      {w.target === 0 && (
        <p className="text-[13px] mt-2" data-testid="draft-status">
          草稿状态：{w.draftStatus()}
          {w.draftStatus() === "默认稿，尚未核对" && (
            <button className="link ml-2" onClick={() => w.jump("photos")}>
              先核对
            </button>
          )}
          {w.draftStatus() === "保留旧稿，与最新选择不同" && (
            <button
              className="link ml-2"
              onClick={() => w.popup("替换业主草稿")}
            >
              查看与最新选择的差异
            </button>
          )}
        </p>
      )}
      <div className="tools">
        <button
          onClick={() => editable.current?.querySelector("textarea")?.focus()}
        >
          编辑正文
        </button>
        <button
          disabled={!w.oldDraft}
          onClick={() => {
            if (w.oldDraft) w.updateDraft(w.oldDraft);
            w.remember(null);
          }}
        >
          <Undo2 size={16} />
          撤销更改
        </button>
        <button
          disabled={!!w.busy || !text.trim()}
          onClick={w.rewrite}
          title="会把当前草稿发送给 DeepSeek 精简，结果需你确认后才替换"
        >
          {w.busy === "rewrite" ? "精简中…" : "AI 精简（发送至 DeepSeek）"}
        </button>
      </div>
      <div className="paper" ref={editable}>
        <h1>
          {["现场资料准备清单", "给贺工的回复", "工具评估需求"][w.target]}
        </h1>
        {parts.map((p, i) => (
          <div
            key={w.target + "-" + i}
            className={i % 2 ? "subtitle" : i ? "paragraph" : ""}
          >
            {!!(i % 2) && <b>0{Math.ceil(i / 2)}</b>}
            <textarea
              aria-label={"草稿段落 " + (i + 1)}
              rows={1}
              value={p}
              onFocus={() => w.remember(parts)}
              onChange={(e) =>
                w.updateDraft(
                  parts.map((x, k) => (k === i ? e.target.value : x)),
                )
              }
            />
          </div>
        ))}
      </div>
      {[
        ...warnings.map((x) => [x, blocks] as const),
        ...notes.map((x) => [x, reviews] as const),
      ].map(([x, list]) => (
        <p
          key={x}
          className={list === blocks ? "warn" : "warn review"}
          data-level={list === blocks ? "block" : "review"}
        >
          {list === blocks ? "需修改后才能复制：" : "请人工复核："}
          {x}
          <small className="block">
            问题句：
            {list
              .filter((h) => h.message === x)
              .map((h) => "“" + h.clause + "”")
              .join(" ")}
          </small>
        </p>
      ))}
      {empty >= 0 && (
        <p className="warn">
          第 {empty + 1} 段为空，请补写或删去整项后再复制。
          <button
            className="link ml-2"
            onClick={() =>
              editable.current?.querySelectorAll("textarea")[empty]?.focus()
            }
          >
            定位
          </button>
        </p>
      )}
      {copiedHere && (
        <p className="blocktext mt-3" role="status" data-testid="copied">
          {copiedHere.text === text ? (
            <>
              已复制，尚未发送。发送后可到
              <button className="link mx-1" onClick={() => w.go(3)}>
                跟进中心
              </button>
              记录实际沟通，复制不会自动标记完成。
            </>
          ) : (
            "复制后正文已修改，需要重新复制。"
          )}
        </p>
      )}
      <div className="foot">
        <small>尚未发送</small>
        <Button variant="outline" onClick={() => w.popup("微信预览")}>
          预览
        </Button>
        <Button disabled={!!warnings.length || empty >= 0} onClick={copy}>
          <Copy />
          复制{w.target === 2 ? "文字" : "微信"}
        </Button>
      </div>
    </>
  );
}
