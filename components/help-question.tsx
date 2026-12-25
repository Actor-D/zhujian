import { useState, useRef } from "react";
import { Bill } from "./ui/bill";
import { chapters } from "@/lib/guide";
import { Button } from "./ui/button";
type Answer = { answer: string; chapter?: string; quote?: string };
export function HelpQuestion({ select }: { select: (i: number) => void }) {
  const [question, type] = useState("");
  const [answer, show] = useState<Answer>();
  const [busy, setBusy] = useState(false);
  const details = useRef<HTMLDetailsElement>(null);
  async function ask() {
    if (!question.trim() || busy) return;
    setBusy(true);
    show(undefined);
    try {
      const r = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "help", question: question.trim() }),
        signal: AbortSignal.timeout(35000),
      });
      const result = await r.json();
      show(
        r.ok
          ? result
          : { answer: result.error || "咨询暂时不可用，请先使用本地搜索。" },
      );
    } catch {
      show({ answer: "咨询暂时不可用，请使用上方本地搜索或稍后再试。" });
    } finally {
      setBusy(false);
    }
  }
  const source = chapters.findIndex((c) => c.label === answer?.chapter);
  return (
    <details className="help-ask" ref={details}>
      <summary>
        AI 使用咨询 <span>按次消耗额度</span>
      </summary>
      <p>
        提交后向 DeepSeek
        发送本次问题和使用文档。不会附带项目记录，请勿输入客户信息或密钥。
      </p>
      <textarea
        aria-label="产品使用问题"
        placeholder="例如，怎样只更新项目卡的部分内容？"
        rows={2}
        value={question}
        disabled={busy}
        maxLength={300}
        onChange={(e) => {
          type(e.target.value);
          show(undefined);
        }}
      />
      <Button
        variant="outline"
        disabled={!question.trim() || busy}
        onClick={ask}
      >
        {busy ? "正在查阅教程…" : "提交咨询"}
        {!busy && <Bill />}
      </Button>
      <div role="status">
        {answer && (
          <>
            <p>{answer.answer}</p>
            {source >= 0 && (
              <>
                <small>AI 回答仅供参考。文档原文为“{answer.quote}”</small>
                <button
                  onClick={() => {
                    if (details.current) details.current.open = false;
                    select(source);
                  }}
                >
                  阅读「{answer.chapter}」
                </button>
              </>
            )}
          </>
        )}
      </div>
    </details>
  );
}
