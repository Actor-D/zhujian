import * as D from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useDesk } from "./workspace";
import { Button } from "./ui/button";
import {
  example,
  liveExamples,
  format,
  draft,
  evidence,
  riskHits,
  missingPoints,
  people,
} from "@/lib/project";
export function Dialogs() {
  const w = useDesk(),
    used = (e: { text: string; who: string }) =>
      w.sources.some((s) => s.text === e.text.trim() && s.who === e.who),
    current = liveExamples.findIndex((e) => e.text === w.input.trim()),
    // 从当前示例之后开始轮换，跳过当前这条和已保存过的
    nextExample = [
      ...liveExamples.slice(current + 1),
      ...liveExamples.slice(0, Math.max(current, 0)),
    ].find((e) => !used(e)),
    duplicate = !!w.input.trim() && used({ text: w.input, who: w.who }),
    m = w.modal,
    close = () => {
      w.popup("");
      w.fail("");
    };
  return (
    <D.Root
      open={!!m}
      onOpenChange={(open) => {
        if (!open && !w.busy) close();
      }}
    >
      <D.Portal>
        <D.Overlay className="shade" />
        <D.Content aria-describedby={undefined} className="dialog">
          <div className="flex items-center justify-between mb-4">
            <D.Title>{m}</D.Title>
            <D.Close aria-label="关闭" disabled={!!w.busy}>
              <X size={19} />
            </D.Close>
          </div>
          {m === "新增材料" && (
            <>
              <p>
                仅输入虚构资料。实时分析会把标为“砚湖”的片段、发送人和项目材料摘录发送给
                DeepSeek，模型只给建议，确认后才写入本地记录。
              </p>
              <p className="text-sm text-teal-700">
                “填入模拟消息”使用预生成结果。想看模型现场判断，可点“试一条实时消息”后自行改写，或粘贴自己编的消息。
              </p>
              <div className="flex gap-3 my-4">
                <select
                  className="field"
                  aria-label="消息来源"
                  disabled={!!w.busy}
                  value={w.who}
                  onChange={(e) => {
                    w.author(e.target.value);
                    w.sampleMode(false);
                  }}
                >
                  {["贺旭", "邱主任", "吕师傅", "林可", "其他"].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <input
                  className="field"
                  placeholder="时间（选填）"
                  maxLength={25}
                  value={w.stamp}
                  onChange={(e) => w.time(e.target.value)}
                />
              </div>
              <textarea
                className="field"
                rows={6}
                maxLength={4000}
                value={w.input}
                disabled={!!w.busy}
                placeholder="粘贴微信消息或拜访记录…"
                onChange={(e) => {
                  w.enter(e.target.value);
                  w.sampleMode(false);
                  w.setAssign({});
                  w.fail("");
                }}
              />
              {(() => {
                const parts = w.inputParts();
                if (
                  !Object.keys(w.assign).length &&
                  !parts.some((p) => p.group !== "current")
                )
                  return null;
                return (
                  <div className="blocktext mt-2" data-testid="split-preview">
                    <small className="block">
                      这条消息可能涉及其他项目。只有标为“砚湖”的片段会交给模型，原文整体保留供追溯。
                    </small>
                    {parts.map((p, i) => (
                      <label
                        key={i}
                        className="flex gap-2 items-center my-1 text-[13px]"
                      >
                        <select
                          aria-label={"片段归属 " + (i + 1)}
                          value={p.group}
                          onChange={(e) =>
                            w.setAssign({
                              ...w.assign,
                              [i]: e.target.value as typeof p.group,
                            })
                          }
                        >
                          <option value="current">砚湖</option>
                          <option value="other">其他项目</option>
                          <option value="unclear">归属不明</option>
                        </select>
                        <span
                          className={
                            p.group === "current"
                              ? ""
                              : "line-through text-slate-400"
                          }
                        >
                          {p.text}
                        </span>
                      </label>
                    ))}
                  </div>
                );
              })()}
              <small className="block mt-2" data-testid="analyze-mode">
                {duplicate
                  ? "这条消息已在项目材料中，改写后才能再次分析。"
                  : w.sample
                    ? "模式：预生成示例，不调用模型"
                    : "模式：DeepSeek 实时调用"}
              </small>
              <div className="flex gap-3 justify-between flex-wrap mt-4">
                <Button
                  variant="ghost"
                  disabled={!!w.busy}
                  onClick={() => {
                    w.enter(example);
                    w.setAssign({});
                    w.sampleMode(true);
                    w.author("贺旭");
                    w.time("");
                    w.fail("");
                  }}
                >
                  填入模拟消息
                </Button>
                <Button
                  variant="ghost"
                  disabled={!!w.busy}
                  onClick={() => {
                    if (!nextExample) {
                      w.fail(
                        "实时示例都已保存在项目材料中。请改写后再分析，或查看已有记录。",
                      );
                      return;
                    }
                    w.enter(nextExample.text);
                    w.setAssign({});
                    w.sampleMode(false);
                    w.author(nextExample.who);
                    w.time("");
                    w.fail("");
                  }}
                >
                  {current >= 0 ? "换一条示例" : "试一条实时消息"}
                </Button>
                <Button
                  disabled={!!w.busy || !w.input.trim() || duplicate}
                  onClick={w.analyze}
                >
                  {w.busy
                    ? "正在分析…"
                    : w.sample
                      ? "预览示例变更"
                      : "DeepSeek 实时分析"}
                </Button>
              </div>
            </>
          )}
          {m === "使用教程" && (
            <>
              <p>
                你是销售林可，刚结束水库拜访。明天下午前，业主邱主任需要一份能分给同事准备的资料清单。
              </p>
              <ol className="guide-steps">
                <li>
                  <strong>看原话</strong>
                  对照林可的请求和邱主任的回复，判断旧照片该怎么查。点引用可以回看完整消息。
                </li>
                <li>
                  <strong>定口径</strong>
                  切换选项，看看清单会增删哪些话。点「采纳，核对下一项」，再确认清理范围，点「采纳并起草」。
                </li>
                <li>
                  <strong>复制清单</strong>
                  确认收件人是邱主任，直接编辑正文。处理风险提示后预览并复制。复制不会发送微信，也不会完成任务。
                </li>
              </ol>
              <details className="guide-more">
                <summary>下一步怎样跟进新消息？</summary>
                <p>
                  回到「跟进中心」查看代理贺工的费用请求，点依据核对期限。代理的意见不能代替业主决定。
                </p>
                <p>
                  点「新增材料」→「填入模拟消息」→「预览示例变更」。对照原话，只勾选要保留的更新，再确认。也可以只保存材料。
                </p>
              </details>
              <small className="block my-4">
                以上练习使用内置案例，不消耗模型额度。实时分析会把材料发给
                DeepSeek，请只用虚构信息。
              </small>
              <div className="flex gap-2 justify-end flex-wrap">
                <Button variant="ghost" onClick={close}>
                  返回工作台
                </Button>
                <Button onClick={() => w.jump("photos")}>从旧照核对开始</Button>
              </div>
            </>
          )}
          {m === "体验说明" && (
            <>
              <p>林可 · 沧汀水下科技销售</p>
              <p>
                回放时间为 2026 年 12 月 22 日
                17:45。资料取自虚构拜访节选。初次分析、模拟消息及基础草稿为预生成内容。项目问答、AI
                精简与自填消息分析使用 DeepSeek。
              </p>
              <p>
                勾选、编辑及确认的内容保存在此浏览器。不会自动发送微信或写入外部系统。
              </p>
              <Button variant="ghost" onClick={() => w.popup("使用教程")}>
                使用教程
              </Button>
              <Button variant="outline" onClick={() => w.popup("重置体验")}>
                重置体验
              </Button>
            </>
          )}
          {m === "重置体验" && (
            <>
              <p>这会清除本机本项目的草稿、任务修改和新增材料。</p>
              <Button onClick={w.reset}>确认重置</Button>
            </>
          )}
          {m === "查看原文" && (
            <>
              <small>
                {w.ref.who} · {w.ref.at}
              </small>
              <p className="whitespace-pre-wrap">{w.ref.text}</p>
              <Button onClick={() => w.jump(w.source)}>在复盘中定位</Button>
            </>
          )}
          {m === "其他项目" && (
            <>
              <h3>CT-26110 · 望桐桥</h3>
              <p>{evidence.find((s) => s.id === "bridge")?.text}</p>
              <small>贺旭 · 微信 17:33　已从砚湖待办中分离</small>
            </>
          )}
          {m === "微信预览" && <PreviewRisks />}
          {m === "微信预览" && (
            <textarea
              className="field"
              rows={12}
              readOnly
              onFocus={(e) => e.currentTarget.select()}
              value={format(w.data.drafts[w.target])}
            />
          )}
          {m === "采用新稿" && <RewriteChoice close={close} />}
          {m === "替换业主草稿" && (
            <>
              <small>当前草稿（{w.draftStatus()}）</small>
              <p className="whitespace-pre-line">{format(w.data.drafts[0])}</p>
              <small>根据最新选择生成</small>
              <p className="whitespace-pre-line">
                {format(draft(...w.data.choices))}
              </p>
              <Button variant="ghost" onClick={w.keepOld}>
                保留原稿
              </Button>
              <Button onClick={w.applyChoices}>采用新稿</Button>
            </>
          )}
          {m === "草稿冲突" && w.pending && (
            <>
              <p>
                新消息带来的回复建议会影响已有草稿。请选择处理方式，其他已勾选的更新照常保存。
              </p>
              <small>现有草稿</small>
              <p className="whitespace-pre-line">
                {format(w.data.drafts[w.pending.source.who === "贺旭" ? 1 : 0])}
              </p>
              <small>新建议</small>
              <p className="whitespace-pre-line">
                {w.pending.changes.find((c) => c.field === "沟通草稿")?.value}
              </p>
              <div className="flex gap-2 flex-wrap">
                <Button variant="ghost" onClick={() => w.accept("keep")}>
                  保留现稿
                </Button>
                <Button variant="outline" onClick={() => w.accept("append")}>
                  追加到现稿末尾
                </Button>
                <Button onClick={() => w.accept("replace")}>
                  替换为新建议
                </Button>
              </div>
            </>
          )}
          {w.error && <p className="warn">{w.error}</p>}
          {m === "新增材料" &&
            (duplicate || /已在项目材料中|已保存在项目材料/.test(w.error)) && (
              <button
                className="link mt-2"
                onClick={() => {
                  w.go(2);
                  w.showDiff(false);
                }}
              >
                查看已有记录
              </button>
            )}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}

/** 预览首行显示收件人和未解决风险（R05） */
function PreviewRisks() {
  const w = useDesk();
  const hits = riskHits(format(w.data.drafts[w.target]), w.target);
  const block = [
    ...new Set(hits.filter((h) => h.level === "block").map((h) => h.message)),
  ];
  const review = [
    ...new Set(hits.filter((h) => h.level === "review").map((h) => h.message)),
  ];
  return (
    <div className="mb-2" data-testid="preview-risks">
      <small className="block">
        收件人：{people[w.target]} ·{" "}
        {block.length
          ? "未解决风险 " + block.length + " 项，应用内复制已停用"
          : "未发现阻止复制的风险"}
      </small>
      {block.map((x) => (
        <p key={x} className="warn" data-level="block">
          {x}
        </p>
      ))}
      {review.map((x) => (
        <p key={x} className="warn review">
          {x}
        </p>
      ))}
    </div>
  );
}
/** AI 精简候选：先检查风险和必留要点，含阻止项时不能一键替换（R05、R06） */
function RewriteChoice({ close }: { close: () => void }) {
  const w = useDesk();
  const before = format(w.data.drafts[w.target]);
  const hits = riskHits(w.replacement, w.target).filter(
    (h) => h.level === "block",
  );
  const missing = missingPoints(before, w.replacement, w.target);
  return (
    <>
      <small>当前草稿</small>
      <p className="whitespace-pre-line">{before}</p>
      <small>DeepSeek 精简建议</small>
      <p className="whitespace-pre-line">{w.replacement}</p>
      {hits.map((h) => (
        <p key={h.message + h.clause} className="warn" data-level="block">
          {h.message}：“{h.clause}”
        </p>
      ))}
      {missing.map((x) => (
        <p key={x} className="warn review">
          精简后缺少要点：{x}
        </p>
      ))}
      {w.replacement.trim() === before.trim() && (
        <small className="block">模型没有改动正文。</small>
      )}
      <Button variant="ghost" onClick={close}>
        保留原稿
      </Button>
      <Button
        disabled={!!hits.length}
        onClick={() => {
          w.remember(w.data.drafts[w.target]);
          w.updateDraft([w.replacement]);
          close();
        }}
      >
        {hits.length ? "含风险，不能替换" : "采用新稿"}
      </Button>
    </>
  );
}
