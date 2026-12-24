import * as D from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useDesk } from "./workspace";
import { Button } from "./ui/button";
import { example, format, draft, evidence } from "@/lib/project";
export function Dialogs() {
  const w = useDesk(),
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
                仅输入演示资料。实时分析会将材料发送给
                DeepSeek，确认后才写入本地记录。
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
                  w.fail("");
                }}
              />
              <div className="flex gap-3 justify-between flex-wrap mt-4">
                <Button
                  variant="ghost"
                  disabled={!!w.busy}
                  onClick={() => {
                    w.enter(example);
                    w.sampleMode(true);
                    w.author("贺旭");
                    w.time("");
                    w.fail("");
                  }}
                >
                  填入模拟消息
                </Button>
                <Button
                  disabled={!!w.busy || !w.input.trim()}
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
          {m === "微信预览" && (
            <textarea
              className="field"
              rows={12}
              readOnly
              onFocus={(e) => e.currentTarget.select()}
              value={format(w.data.drafts[w.target])}
            />
          )}
          {(m === "采用新稿" || m === "替换业主草稿") && (
            <>
              <small>当前草稿</small>
              <p>{format(w.data.drafts[m === "采用新稿" ? w.target : 0])}</p>
              <small>
                {m === "采用新稿" ? "DeepSeek 精简建议" : "根据最新选择生成"}
              </small>
              <p className="whitespace-pre-line">
                {m === "采用新稿"
                  ? w.replacement
                  : format(draft(...w.data.choices))}
              </p>
              <Button
                variant="ghost"
                onClick={() => {
                  if (m === "替换业主草稿") w.compose(0);
                  close();
                }}
              >
                保留原稿
              </Button>
              <Button
                onClick={() => {
                  if (m === "采用新稿") {
                    w.remember(w.data.drafts[w.target]);
                    w.updateDraft([w.replacement]);
                  } else {
                    w.updateDraft(draft(...w.data.choices), 0);
                    w.compose(0);
                  }
                  close();
                }}
              >
                采用新稿
              </Button>
            </>
          )}
          {w.error && <p className="warn">{w.error}</p>}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
