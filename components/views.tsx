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
import { useDesk } from "./workspace";
import { Lake, Rov } from "./art";
import { Button } from "./ui/button";
import { tasks, tabs, format, riskHits, people } from "@/lib/project";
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
              ? "12 月 23 日下午"
              : items[first]?.day || "查看完成记录"}
          </small>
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
              ) : i === 2 ? (
                "12/25 中午前"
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
        <>
          <div className="quote">
            <small>
              {pending.demo ? "模拟新增消息" : "新增材料"}　 |　
              {pending.source.who} · {pending.source.at}
            </small>
            <p>“{pending.source.text}”</p>
          </div>
          <h2 className="mb-4">选择要更新的内容</h2>
          <div className="diff head">
            <span>事项</span>
            <span>当前记录</span>
            <span />
            <span>建议更新</span>
          </div>
          {pending.changes.map((c, i) => (
            <div
              key={i}
              className={"diff " + (checked.includes(i) ? "selected" : "")}
            >
              <label className="flex gap-2 items-center">
                <input
                  type="checkbox"
                  checked={checked.includes(i)}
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
            </div>
          ))}
          {!pending.changes.length && <p>{pending.answer}</p>}
          <small className="flex items-center gap-2 mt-4">
            <Info size={16} />
            建议可编辑，未选中的内容保持不变。
          </small>
          <div className="foot">
            <span>已选 {checked.length} 项</span>
            <Button
              variant="ghost"
              onClick={() => {
                w.enter(pending.source.text);
                w.preview(null);
                w.showDiff(false);
              }}
            >
              取消
            </Button>
            <Button onClick={w.accept}>
              {checked.length ? "确认更新" : "仅保存材料"}
            </Button>
          </div>
        </>
      )}
    </>
  );
}
export function taskList(w: ReturnType<typeof useDesk>) {
  const { work, priceUpdate } = w.data;
  const base = tasks.map((t, i) =>
    i === 2 && priceUpdate
      ? {
          ...t,
          title: priceUpdate.title,
          refs: [priceUpdate.source.id, ...t.refs],
        }
      : t,
  );
  return [
    ...base,
    ...work.map(({ source, title }) => ({
      title,
      person: source.who,
      day: "待安排",
      state: "待跟进",
      refs: [source.id],
      tip: "由新增材料确认的任务。",
    })),
  ];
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
  const warnings = [...new Set(hits.map((h) => h.message))];
  const editable = useRef<HTMLDivElement>(null);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      w.notify("已复制，尚未发送");
    } catch {
      w.popup("微信预览");
      w.notify("请全选并手动复制");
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
        <button disabled={!!w.busy || !text.trim()} onClick={w.rewrite}>
          {w.busy === "rewrite" ? "精简中…" : "AI 精简"}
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
      {warnings.map((x) => (
        <p key={x} className="warn">
          {x}
          <small className="block">
            问题句：
            {hits
              .filter((h) => h.message === x)
              .map((h) => "“" + h.clause + "”")
              .join(" ")}
          </small>
        </p>
      ))}
      <div className="foot">
        <small>尚未发送</small>
        <Button variant="outline" onClick={() => w.popup("微信预览")}>
          预览
        </Button>
        <Button
          disabled={!!warnings.length || parts.some((p) => !p.trim())}
          onClick={copy}
        >
          <Copy />
          复制{w.target === 2 ? "文字" : "微信"}
        </Button>
      </div>
    </>
  );
}
