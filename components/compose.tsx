import { useState, useEffect, useRef } from "react";
import { Bill } from "./ui/bill";
import { Button } from "./ui/button";
import { Sources } from "./analysis";
import type { Space } from "./studio";
import { requestProject } from "@/lib/portfolio";
import { mergeIssues } from "@/lib/completion";
import { scanDraft, audiences } from "@/lib/draft-check";
import type { Composition, Audit, Job } from "@/lib/visit-ai";
function Issues({ items }: { items: Audit["issues"] }) {
  return (
    <>
      {items.map((item, i) => (
        <div
          className={item.level === "block" ? "warn" : "warn review"}
          key={i}
        >
          <b>
            {item.level === "block" ? "需修改" : "请复核"} · {item.reason}
          </b>
          <div>“{item.phrase}”</div>
          {item.suggestion}
        </div>
      ))}
    </>
  );
}
export function Compose({ p, save, go }: Space) {
  const [audience, choose] = useState(audiences[0]),
    [recipient, name] = useState(""),
    [tone, style] = useState("简洁专业"),
    [instruction, ask] = useState("");
  const [text, write] = useState(p.drafts[audiences[0]] ?? ""),
    [candidate, preview] = useState<Composition | null>(null);
  const [audit, check] = useState<Audit | null>(null),
    [auto, listen] = useState(false),
    [busy, work] = useState(false),
    [checking, wait] = useState(false),
    [message, tell] = useState("");
  const [refs, cite] = useState(p.draftRefs?.[audience] ?? []);
  const seq = useRef(0);
  const dirty = text !== (p.drafts[audience] ?? "");
  const issues = mergeIssues(
    scanDraft(text, audience, p.materials),
    audit?.issues ?? [],
  );
  const proposed = candidate
    ? mergeIssues(
        scanDraft(candidate.text, audience, p.materials),
        candidate.issues,
      )
    : [];
  const options = { audience, recipient, tone, instruction, draft: text };
  function invalidate() {
    seq.current++;
    check(null);
    wait(false);
    preview(null);
    tell("");
  }
  async function runAudit(signal?: AbortSignal) {
    const ticket = ++seq.current;
    wait(true);
    tell("");
    try {
      const data = await requestProject<Audit>(
        p,
        { ...options, mode: "audit", instruction: "" },
        signal,
      );
      if (ticket === seq.current) check(data);
    } catch (e) {
      if (ticket === seq.current && !signal?.aborted)
        tell("AI 未能完成复核。" + (e as Error).message);
    } finally {
      if (ticket === seq.current) wait(false);
    }
  }
  useEffect(() => {
    if (!auto || !text.trim() || !p.materials.length || audit) return;
    const abort = new AbortController();
    const handle = setTimeout(() => void runAudit(abort.signal), 1800);
    return () => {
      clearTimeout(handle);
      abort.abort();
      seq.current++;
      wait(false);
    };
  }, [auto, text, recipient, audience, audit]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  async function generate() {
    const job: Job = { ...options, mode: "compose" };
    work(true);
    tell("");
    preview(null);
    try {
      preview(await requestProject<Composition>(p, job));
    } catch (e) {
      tell((e as Error).message);
    } finally {
      work(false);
    }
  }
  async function persist(value: string, links: Composition["refs"]) {
    work(true);
    try {
      await save({
        ...p,
        drafts: { ...p.drafts, [audience]: value },
        draftRefs: { ...p.draftRefs, [audience]: links },
      });
      tell("已保存到当前项目");
      return true;
    } catch {
      return false;
    } finally {
      work(false);
    }
  }
  if (!p.materials.length)
    return (
      <>
        <h2>跟进文案</h2>
        <p>先导入原始材料，才能生成有依据的文案。</p>
        <Button onClick={() => go("拜访材料")}>添加材料</Button>
      </>
    );
  return (
    <div data-dirty={dirty || busy || candidate ? "yes" : "no"}>
      <h2>跟进文案</h2>
      <p>
        每类对象独立保存一份草稿。生成和 AI
        复核会将当前项目材料、卡片、任务和正文发送至 DeepSeek，按次消耗额度。
      </p>
      <fieldset disabled={busy}>
        <div className="studio-pair">
          <label>
            沟通对象
            <select
              value={audience}
              onChange={(e) => {
                if (dirty && !confirm("切换将放弃当前未保存的修改，继续吗？"))
                  return;
                const a = e.target.value;
                invalidate();
                choose(a);
                name("");
                ask("");
                write(p.drafts[a] ?? "");
                cite(p.draftRefs?.[a] ?? []);
                listen(false);
              }}
            >
              {audiences.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
          <label>
            收件人称谓
            <input
              list="people"
              placeholder="如 周经理"
              maxLength={100}
              value={recipient}
              onChange={(e) => {
                invalidate();
                name(e.target.value);
              }}
            />
            <datalist id="people">
              {p.card.contacts.split("\n").map((s, i) => (
                <option key={i} value={s.split(/[ ·，、]/)[0]} />
              ))}
            </datalist>
          </label>
        </div>
        <label>
          语气
          <select
            value={tone}
            onChange={(e) => {
              style(e.target.value);
              preview(null);
            }}
          >
            {["简洁专业", "正式邮件", "自然微信", "条目汇报"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          本次要求
          <input
            placeholder="例如：列出待确认问题，精简到 150 字以内"
            value={instruction}
            maxLength={1200}
            onChange={(e) => {
              ask(e.target.value);
              preview(null);
            }}
          />
        </label>
        <label className="mt-4">
          当前正文 · {audience}
          {p.drafts[audience] && (
            <small className="block">
              每类对象仅保存一份正文。保存新内容将替换此类别的原稿。
            </small>
          )}
          <textarea
            rows={7}
            maxLength={6000}
            value={text}
            placeholder="可以直接编辑，也可以让 DeepSeek 根据项目材料起草。"
            onChange={(e) => {
              invalidate();
              write(e.target.value);
            }}
          />
        </label>
        <Issues items={issues} />
        <label className="my-3">
          <input
            type="checkbox"
            checked={auto}
            onChange={(e) => listen(e.target.checked)}
          />{" "}
          自动 AI 复核（停止输入 1.8 秒后调用，可能产生多次费用）
        </label>
        <small>
          {checking
            ? "正在核对项目原文…"
            : audit
              ? "已完成 AI 复核，仍需自行确认。"
              : "本地规则实时检查中。语义风险需另做 AI 复核。"}
        </small>
        <div className="studio-actions">
          <Button variant="outline" onClick={generate}>
            {text ? "按要求重新生成" : "AI 生成文案"}
            <Bill />
          </Button>
          <Button
            variant="outline"
            disabled={!text.trim() || checking || auto}
            onClick={() => runAudit()}
          >
            AI 风险复核
            <Bill />
          </Button>
          <Button disabled={!dirty} onClick={() => persist(text, refs)}>
            保存草稿
          </Button>
          <Button
            variant="outline"
            disabled={
              !text.trim() ||
              checking ||
              (auto && !audit) ||
              issues.some((x) => x.level === "block")
            }
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(text);
                tell("已复制，尚未发送");
              } catch {
                tell("未能访问剪贴板，请手动选择正文复制。");
              }
            }}
          >
            复制正文
          </Button>
        </div>
        {dirty && <small>有未保存的修改</small>}
        {busy && <p role="status">处理中，请稍候…</p>}
        {message && <p role="status">{message}</p>}
        {refs.length > 0 && (
          <>
            <h3>起草时的依据</h3>
            <Sources p={p} refs={refs} />
          </>
        )}
        {candidate && (
          <div className="studio-result mt-6">
            <h3>AI 建议稿 · 尚未替换</h3>
            <p>{candidate.text}</p>
            <Issues items={proposed} />
            <Sources p={p} refs={candidate.refs} />
            <div className="studio-actions">
              <Button
                disabled={proposed.some((x) => x.level === "block")}
                onClick={async () => {
                  if (await persist(candidate.text, candidate.refs)) {
                    seq.current++;
                    wait(false);
                    write(candidate.text);
                    cite(candidate.refs);
                    check({ issues: candidate.issues });
                    preview(null);
                  }
                }}
              >
                采用并保存
              </Button>
              <Button variant="ghost" onClick={() => preview(null)}>
                保留当前正文
              </Button>
            </div>
          </div>
        )}
      </fieldset>
    </div>
  );
}
