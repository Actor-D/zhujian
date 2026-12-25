import { useState } from "react";
import { Bill } from "./ui/bill";
import { Button } from "./ui/button";
import {
  applyReport,
  checkpoint,
  labels,
  type Project,
  type FieldKey,
  type Citation,
} from "@/lib/portfolio";
import type { Space } from "./studio";
export function Sources({ p, refs }: { p: Project; refs: Citation[] }) {
  return (
    <>
      {refs.map((c, i) => {
        const s = p.materials.find((m) => m.id === c.id);
        const pos = s?.text.indexOf(c.quote) ?? -1;
        if (!s || pos < 0) return <small key={i}>原文已失效，请重新核查</small>;
        return (
          <details
            className="studio-cite"
            key={i}
            onToggle={(e) => {
              if (e.currentTarget.open) {
                const passage = e.currentTarget.querySelector("p");
                const hit = passage?.querySelector("mark");
                if (passage && hit)
                  passage.scrollTop =
                    hit.getBoundingClientRect().top -
                    passage.getBoundingClientRect().top -
                    60;
              }
            }}
          >
            <summary>
              {s.name}　{s.who} {s.when} · “{c.quote}”
            </summary>
            <p>
              {s.text.slice(0, pos)}
              <mark>{c.quote}</mark>
              {s.text.slice(pos + c.quote.length)}
            </p>
          </details>
        );
      })}
    </>
  );
}
import { practiceReport } from "@/lib/coaching";
export function Analysis({
  p,
  save,
  go,
  analyze,
  busy,
  afterApply,
}: Space & {
  afterApply: string;
  analyze: (p: Project) => void;
  busy: boolean;
}) {
  const r = p.pending ?? p.report;
  const preview = practiceReport(p);
  const [fields, select] = useState<FieldKey[]>([]),
    [tasks, pick] = useState<number[]>([]);
  return (
    <>
      <div className="studio-row">
        <h2>全项目分析</h2>
        <Button
          variant={preview ? "outline" : "default"}
          disabled={busy}
          onClick={() => (p.materials.length ? analyze(p) : go("拜访材料"))}
        >
          {!p.materials.length
            ? "先添加材料"
            : busy
              ? "正在分析…"
              : r
                ? "重新分析整个项目"
                : "分析全部材料"}
          {p.materials.length > 0 && !busy && <Bill />}
        </Button>
      </div>
      <p>
        点击分析会将当前项目卡、任务与全部 {p.materials.length}{" "}
        份校对后的材料发送至
        DeepSeek。会消耗模型额度，新结果会替换上次未采纳的建议。
      </p>
      {preview && (
        <div className="studio-result">
          <b>这份虚构材料可以免费练习</b>
          <p>
            使用预设内容练习对照原文和采纳建议。预设报告只展示示例中的信息。
          </p>
          <Button
            disabled={busy}
            onClick={() =>
              save({
                ...p,
                pending: { ...preview, time: new Date().toISOString() },
              }).catch(() => {})
            }
          >
            载入练习报告
          </Button>
        </div>
      )}
      {r && (
        <>
          <div className="studio-result">
            <b>
              {p.pending ? "待核对 · 未写入项目卡" : "已核对的分析版本"}　
              {new Date(r.time).toLocaleString("zh-CN")}
            </b>
            <p>{r.summary}</p>
            <small>
              模型概括，仅供参考。分析了 {r.ids.length} 份材料，已过滤{" "}
              {r.rejected} 条引用无效或字段不合规的建议。
            </small>
          </div>
          {r.ids.length !== p.materials.length && (
            <p className="warn">上次分析未覆盖全部材料，请重新分析。</p>
          )}
          <h3>业务风险与冲突</h3>
          {!r.risks.length && <p>未提取出有原文依据的风险，请人工确认。</p>}
          {r.risks.map((risk, i) => (
            <div key={i} className="studio-point">
              {risk.text}
              <Sources p={p} refs={risk.refs} />
            </div>
          ))}
          <h3 data-dirty={fields.length || tasks.length ? "yes" : "no"}>
            项目卡建议
          </h3>
          {p.pending && (
            <p>
              逐条打开引用核实，勾选才会写入。未选字段、已有任务与手改草稿保留。
            </p>
          )}
          {r.fields.map((f) => (
            <div key={f.key} className="studio-point">
              <label>
                {p.pending && (
                  <input
                    type="checkbox"
                    checked={fields.includes(f.key)}
                    onChange={(e) =>
                      select(
                        e.target.checked
                          ? [...fields, f.key]
                          : fields.filter((k) => k !== f.key),
                      )
                    }
                  />
                )}
                {labels[f.key]}
              </label>
              {p.pending && (
                <small className="block">
                  当前记录 · {p.card[f.key] || "空白"}
                </small>
              )}
              <div>{f.value}</div>
              <Sources p={p} refs={f.refs} />
            </div>
          ))}
          <h3>跟进建议</h3>
          {r.tasks.map((t, i) => {
            const exists = p.tasks.some((x) => x.title === t.title);
            return (
              <div key={i} className="studio-point">
                <label>
                  {p.pending && !exists && (
                    <input
                      type="checkbox"
                      checked={tasks.includes(i)}
                      onChange={(e) =>
                        pick(
                          e.target.checked
                            ? [...tasks, i]
                            : tasks.filter((k) => k !== i),
                        )
                      }
                    />
                  )}
                  {t.title}
                  {exists && " · 已在任务中"}
                </label>
                <small>
                  {t.owner || "负责人待定"} · {t.due || "期限待定"}
                </small>
                <Sources p={p} refs={t.refs} />
              </div>
            );
          })}
          {p.pending && (
            <div className="studio-actions">
              <Button
                disabled={busy}
                onClick={() =>
                  save(applyReport(p, fields, tasks))
                    .then(() => go(afterApply))
                    .catch(() => {})
                }
              >
                {fields.length + tasks.length
                  ? "采纳所选 " + (fields.length + tasks.length) + " 项"
                  : "仅保存分析报告"}
              </Button>
              <Button
                variant="outline"
                disabled={busy}
                onClick={() =>
                  save({ ...p, pending: undefined }).catch(() => {})
                }
              >
                放弃本轮建议
              </Button>
            </div>
          )}
        </>
      )}
    </>
  );
}
export function Tasks({ p, go, save }: Space) {
  const [title, type] = useState(""),
    [due, date] = useState(""),
    [owner, who] = useState("");
  return (
    <>
      <h2>跟进任务</h2>
      <p>
        已完成 {p.tasks.filter((t) => t.done).length} / {p.tasks.length}{" "}
        项。可从全项目分析中采纳建议，也可以手动补充。
      </p>
      {p.pending && (
        <p className="warn">
          还有待采纳的分析建议。新增或勾选任务将清除这些建议，请先到「全项目分析」核对。
        </p>
      )}
      {p.tasks.map((t, i) => (
        <div className="studio-point" key={i}>
          <label>
            <input
              type="checkbox"
              checked={t.done}
              onChange={() =>
                save(
                  checkpoint(
                    p,
                    {
                      tasks: p.tasks.map((x, j) =>
                        i === j ? { ...x, done: !x.done } : x,
                      ),
                      pending: undefined,
                    },
                    "切换任务状态",
                  ),
                ).catch(() => {})
              }
            />
            {t.title}
          </label>
          <small>
            {t.owner || "负责人待定"} · {t.due || "期限待定"}
          </small>
          <Sources p={p} refs={t.refs} />
        </div>
      ))}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save(
            checkpoint(
              p,
              {
                tasks: [
                  ...p.tasks,
                  { title: title.trim(), owner, due, refs: [], done: false },
                ],
                pending: undefined,
              },
              "新增跟进",
            ),
          )
            .then(() => {
              type("");
              date("");
              who("");
            })
            .catch(() => {});
        }}
      >
        <label>
          <span data-dirty={title || owner || due ? "yes" : "no"}>
            新增任务
          </span>
          <input
            maxLength={200}
            value={title}
            onChange={(e) => type(e.target.value)}
          />
        </label>
        <div className="studio-pair">
          <label>
            负责人
            <input
              maxLength={80}
              value={owner}
              onChange={(e) => who(e.target.value)}
            />
          </label>
          <label>
            期限
            <input
              maxLength={80}
              value={due}
              onChange={(e) => date(e.target.value)}
            />
          </label>
        </div>
        <div className="studio-actions">
          <Button disabled={!title.trim()}>添加任务</Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => go("全项目分析")}
          >
            查看分析建议
          </Button>
        </div>
      </form>
    </>
  );
}
