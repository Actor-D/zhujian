import { ArrowRight, ArrowUpRight, Info, Undo2 } from "lucide-react";
import {
  isPriceTask,
  taskPlan,
  scheduleText as formatSchedule,
} from "@/lib/deadline";
import { useDesk } from "../workspace";
import { Button } from "../ui/button";
import { tasks, format, risks, fields, initialDrafts } from "@/lib/project";
import { Tabs } from "./shared";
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
                  {plan.old && <>原期限 {formatSchedule(plan.old)} → </>}
                  采纳后 {formatSchedule(plan.schedule)}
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
          采纳所选更新
        </Button>
      </div>
    </>
  );
}
