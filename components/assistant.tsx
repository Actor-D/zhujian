import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  AudioLines,
  CheckCircle2,
  ChevronsLeft,
  FileText,
  MessageCircle,
  MessageSquare,
  Paperclip,
  Sparkle,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { useDesk } from "./workspace";
import { Tabs, taskList } from "./views";
import { Button } from "./ui/button";
import {
  choiceDiff,
  riskHits,
  format,
  options,
  draft,
  initialDrafts,
  keyPoints,
  missingPoints,
  people,
} from "@/lib/project";
function Citation({ id, label }: { id: string; label?: string }) {
  const w = useDesk(),
    s = w.sources.find((s) => s.id === id);
  if (!s) return null;
  const Icon =
    s.tab === 1 ? AudioLines : s.tab === 3 ? MessageSquare : FileText;
  return (
    <button className="link citation" onClick={() => w.jump(id, w.page !== 0)}>
      <Icon />
      {label ||
        (s.tab === 1 ? "现场录音" : s.tab === 3 ? "微信" : s.who) +
          " · " +
          s.at}
      <ArrowUpRight />
    </button>
  );
}
function Insights() {
  const w = useDesk(),
    { step, data, pending, checked } = w;
  const t = taskList(w)[w.task];
  if (w.page === 1)
    return (
      <>
        <div className="progress">
          依据核对　{step + 1} / 2
          <div style={{ width: step ? "100%" : "50%" }} />
        </div>
        <div className="idea">
          <h3>{step ? "如何处理清理需求？" : "旧照片如何获取？"}</h3>
          <small className="block my-1" data-testid="why-check">
            {step
              ? "为什么核对：现场有人想“一次做完”，但邱主任要求检查和清理分开，水池演示也不能代表水库现场。"
              : "为什么核对：林可 17:13 想先要旧照，邱主任 17:18 回复整套不能外发。两条立场不同，清单要按业主的决定写。"}
          </small>
          {(step
            ? [
                ["业主判断", "clear"],
                ["演示条件", "pool"],
              ]
            : [
                ["销售请求", "request"],
                ["业主决定", "photos"],
              ]
          ).map(([role, id]) => {
            const s = w.sources.find((x) => x.id === id)!;
            return (
              <div key={id} className="my-2 text-[13px]">
                <span className="tag mr-1">{role}</span>
                <button className="link" onClick={() => w.jump(id)}>
                  {(s.tab === 1 ? "现场录音" : s.who) + " · " + s.at}
                  <ArrowUpRight />
                </button>
                <p className="mt-1">“{s.text}”</p>
              </div>
            );
          })}
        </div>
        <div className="blocktext">
          <b>
            {step
              ? "先看清杂物，再评估工具。水池演示不能证明现场能力。"
              : "整套旧片不能外发，建议到访时现场核对。"}
          </b>
          {options[step].map((o, i) => (
            <label key={o}>
              <input
                type="radio"
                name="choice"
                checked={data.choices[step] === i}
                onChange={() =>
                  w.patch({
                    choices: data.choices.map((x, k) => (k === step ? i : x)),
                  })
                }
              />
              {o}
            </label>
          ))}
        </div>
        <div className="blocktext" data-testid="choice-preview">
          {(() => {
            const d = choiceDiff(data.choices, step);
            return (
              <>
                <small>将写入清单</small>
                {d.added.map((x) => (
                  <p
                    key={x}
                    className="text-[13px] leading-snug my-1 text-teal-800"
                  >
                    + {x}
                  </p>
                ))}
                {d.removed.length > 0 && (
                  <>
                    <small className="block mt-3">
                      相比“{options[step][1 - data.choices[step]]}”，不再写入
                    </small>
                    {d.removed.map((x) => (
                      <p
                        key={x}
                        className="text-[13px] leading-snug my-1 line-through text-slate-400"
                      >
                        − {x}
                      </p>
                    ))}
                  </>
                )}
              </>
            );
          })()}
        </div>
        <Button
          className="w-full sticky bottom-0 z-10 shadow-[0_-12px_12px_-4px_white]"
          onClick={w.applyReview}
        >
          {step ? "采纳并起草" : "采纳，核对下一项"}
          <ArrowRight />
        </Button>
        {step === 1 && (
          <button className="link mt-4" onClick={() => w.jump("photos")}>
            上一步
          </button>
        )}
      </>
    );
  if (w.page === 2 && w.diff && pending)
    return (
      <>
        <div className="idea">
          <h3>
            {pending.source.who === "贺旭"
              ? "业主意向仍待核实"
              : pending.demo
                ? "预生成案例"
                : "实时分析"}
          </h3>
          <p>{pending.answer}</p>
          {pending.source.who === "贺旭" && <Citation id="frame" />}
        </div>
        <div className="blocktext">
          <h3>本次将更新</h3>
          {pending.changes.map(
            (c, i) =>
              checked.includes(i) && (
                <div className="my-3" key={i}>
                  <b>{c.field}</b>
                  <p>依据 “{c.quote}”</p>
                  {c.field === "沟通草稿" && <p>{c.value}</p>}
                </div>
              ),
          )}
          {!checked.some((i) => pending.changes[i].field === "沟通草稿") && (
            <small>保留已编辑的草稿。</small>
          )}
        </div>
      </>
    );
  if (w.page === 2)
    return (
      <>
        <div className="idea">
          <h3>16 万不是业主预算</h3>
          <p>仅有代理口头估算，不能作为对外报价。</p>
          <Citation id="budget" />
        </div>
        <div className="idea">
          <h3>维修框架范围待核</h3>
          <p>检查、清理需分别确认。</p>
          <Citation id="frame" />
        </div>
        <Button className="mt-6" onClick={w.add}>
          分析新增材料
        </Button>
      </>
    );
  if (w.page === 3)
    return t ? (
      <>
        <h3 className="mt-6">{t.person} · 相关材料</h3>
        {t.refs.map((id) => {
          const s = w.sources.find((x) => x.id === id);
          return (
            s && (
              <div className="blocktext" key={id}>
                <Citation id={id} label={s.who + " · " + s.at} />
                <p>“{s.scoped ?? s.text}”</p>
              </div>
            )
          );
        })}
        <h3>跟进建议</h3>
        <p className="my-3">{t.tip}</p>
        <Button
          onClick={() =>
            w.compose(w.task === 1 ? 2 : t.person === "贺旭" ? 1 : 0)
          }
        >
          起草回复
          <ArrowRight />
        </Button>
      </>
    ) : (
      <p className="empty">请选择一项任务</p>
    );
  if (w.page === 4) {
    const text = format(data.drafts[w.target]);
    const hits = riskHits(text, w.target);
    const group = (level: string) => {
      const list = hits.filter((h) => h.level === level);
      return [...new Set(list.map((h) => h.message))].map((m) => ({
        m,
        clauses: list.filter((h) => h.message === m).map((h) => h.clause),
      }));
    };
    const blocks = group("block"),
      reviews = group("review");
    const template = format(
      w.target === 0 ? draft(...data.choices) : initialDrafts[w.target],
    );
    const missing = missingPoints(template, text, w.target);
    const points = keyPoints[w.target].filter((p) => p.test.test(template));
    return (
      <>
        <small className="block mt-4" data-testid="check-target">
          收件人：{people[w.target]}
        </small>
        {(blocks.length > 0 || reviews.length > 0) && (
          <p
            className={blocks.length ? "warn" : "warn review"}
            data-testid="check-summary"
          >
            {blocks.length > 0 && "需修改 " + blocks.length + " 处"}
            {blocks.length > 0 && reviews.length > 0 && "，"}
            {reviews.length > 0 && "请复核 " + reviews.length + " 处"}
            。问题句已在正文下方标出。
          </p>
        )}
        {!blocks.length && (
          <>
            <h3 className="mt-6">
              {w.target === 2 ? "内部草稿" : "3 项规则检查通过"}
            </h3>
            {(w.target === 2
              ? ["请核对工具与现场条件"]
              : ["未要求外发整套旧片", "未发现具体报价", "未发现清理保证"]
            ).map((x, i) => (
              <div className="checkline" key={x}>
                <CheckCircle2 size={19} color="#087e70" />
                <div>
                  <b>{x}</b>
                  <Citation
                    id={
                      w.target === 2 ? "pool" : ["photos", "budget", "frame"][i]
                    }
                  />
                </div>
              </div>
            ))}
          </>
        )}
        {points.length > 0 && (
          <div className="mt-4" data-testid="key-points">
            <h3>必留要点</h3>
            {points.map((p) => (
              <small key={p.label} className="block my-1">
                {missing.includes(p.label) ? "⚠ 缺少：" : "✓ "}
                {p.label}
              </small>
            ))}
          </div>
        )}
        {missing.some((m) => !points.some((p) => p.label === m)) && (
          <div className="mt-4" data-testid="lost-details">
            <h3>改动后缺少</h3>
            {missing
              .filter((m) => !points.some((p) => p.label === m))
              .map((m) => (
                <small key={m} className="block my-1">
                  ⚠ {m}
                </small>
              ))}
          </div>
        )}
        <small className="block mt-3">
          规则只覆盖已知句式，请在复制前人工复核收件人和内容。
        </small>
      </>
    );
  }
  return (
    <>
      <div className="idea">
        <h3>整套旧片不能外发</h3>
        <p>建议到资料室现场查阅。</p>
        <Citation id="photos" label="邱主任 · 微信 17:18" />
      </div>
      <div className="idea">
        <h3>清理能力尚未确认</h3>
        <p>先确认杂物位置，再评估工具。</p>
        <Citation id="clear" />
      </div>
      <small className="mt-4 block">首次分析 · 内置示例，不计费</small>
    </>
  );
}
export function Assistant() {
  const w = useDesk(),
    bottom = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (w.chat) bottom.current?.scrollIntoView({ block: "nearest" });
  }, [w.answers, w.chat, w.busy]);
  return (
    <>
      <div className="bar">
        <Sparkle color="#00776c" />
        <h2>项目助手</h2>
        <Button
          className="ml-auto"
          size="icon"
          variant="ghost"
          aria-label="收起助手"
          onClick={() => {
            w.setPanel(false);
            w.setDrawer("");
          }}
        >
          <ChevronsLeft />
        </Button>
      </div>
      <div className="scroll">
        {(w.page !== 1 || w.chat) && (
          <Tabs
            labels={[
              [
                w.data.reviewed ? "已核对 2" : "待核对 2",
                "依据核对",
                "影响分析",
                "任务依据",
                "发送前检查",
              ][w.page],
              "项目问答",
            ]}
            value={Number(w.chat)}
            onChange={(i) => w.setChat(!!i)}
          />
        )}
        {!w.chat ? (
          <Insights />
        ) : (
          <>
            <small className="block mt-4">
              提问会把问题、项目材料摘录和已保存的新增材料发送给
              DeepSeek。问答不会修改记录，请只用虚构资料。不用模型也能完成清单主流程。
            </small>
            {w.answers.map((a, i) => (
              <div key={i}>
                <div className="question">{a.question}</div>
                <small>
                  {a.local ? "预置答案 · 不计费" : "DeepSeek · 实时回答"}
                </small>
                <p className="whitespace-pre-line">{a.answer}</p>
                {a.points?.map((pt, k) => (
                  <div key={k} className="my-2 text-[13px]" data-kind={pt.kind}>
                    <span className="tag mr-1">
                      {{ 未知: "材料未说明", 待核: "待核实" }[
                        pt.kind as "未知" | "待核"
                      ] ?? pt.kind}
                    </span>
                    {pt.text}
                    {pt.kind === "待核" && (
                      <small className="block">
                        引用不足以支持这条结论，请回看原话。
                      </small>
                    )}
                    {pt.refs.map((id) => (
                      <Citation key={id} id={id} />
                    ))}
                  </div>
                ))}
                {!a.points?.length &&
                  a.refs.map((id) => <Citation key={id} id={id} />)}
              </div>
            ))}
            {w.busy === "ask" && (
              <p className="my-4 animate-pulse">正在核对项目材料…</p>
            )}
            <div ref={bottom} />
          </>
        )}
      </div>
      <div className="bottomchat">
        {!w.chat && w.page !== 4 && (
          <button
            className="link suggestion"
            disabled={!!w.busy}
            onClick={w.preset}
          >
            <MessageCircle />
            为什么不能报 16 万？
            <span className="free-tag">预置答案 · 不计费</span>
          </button>
        )}
        {w.error && !w.modal && <p className="warn">{w.error}</p>}
        <div className="composer">
          <textarea
            placeholder="询问当前项目（发送至 DeepSeek，计费）…"
            aria-label="询问当前项目"
            rows={2}
            value={w.question}
            maxLength={1200}
            onChange={(e) => w.ask(e.target.value)}
            onKeyDown={(e) => {
              if (
                !e.nativeEvent.isComposing &&
                e.key === "Enter" &&
                !e.shiftKey
              ) {
                e.preventDefault();
                w.query(w.question);
              }
            }}
          />
          <div className="flex justify-between">
            <Button
              aria-label="补充材料"
              size="icon"
              variant="ghost"
              onClick={w.add}
            >
              <Paperclip />
            </Button>
            <Button
              aria-label="提问"
              size="icon"
              disabled={!!w.busy}
              onClick={() =>
                w.question.trim() ? w.query(w.question) : w.setChat(true)
              }
            >
              <ArrowUp />
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
