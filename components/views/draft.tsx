import { useRef } from "react";
import { Practice } from "../tutorial";
import { Bill } from "../ui/bill";
import { Copy, FileCheck2, Undo2 } from "lucide-react";
import { useDesk } from "../workspace";
import { Button } from "../ui/button";
import { format, riskHits, people } from "@/lib/project";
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
        <h1>跟进文案</h1>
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
            <button className="link ml-2" onClick={() => w.startReview()}>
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
          {w.busy !== "rewrite" && <Bill />}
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
                跟进任务
              </button>
              记录实际沟通，复制不会自动标记完成。
            </>
          ) : (
            "复制后正文已修改，需要重新复制。"
          )}
        </p>
      )}
      {w.target !== 2 && (
        <details className="guide-more mt-4" data-testid="self-check">
          <summary>复制前自测：4 道风险判断题（本地练习，不计费）</summary>
          <Practice />
        </details>
      )}
      <div className="foot">
        <small>
          尚未发送
          {w.missing.length > 0 && (
            <span className="missing-note" role="status">
              请核对缺少的内容：{w.missing.join("、")}
            </span>
          )}
        </small>
        <Button variant="outline" onClick={() => w.popup("微信预览")}>
          预览
        </Button>
        <Button disabled={!!warnings.length || empty >= 0} onClick={copy}>
          <Copy />
          复制正文
        </Button>
      </div>
    </>
  );
}
