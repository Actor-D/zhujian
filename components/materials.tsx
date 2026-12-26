import { useState } from "react";
import { Bill } from "./ui/bill";
import { Upload, Plus, Trash2 } from "lucide-react";
import { Button } from "./ui/button";
import type { Space } from "./studio";
import type { Material, Project } from "@/lib/portfolio";
import { samples, missingClues, template } from "@/lib/coaching";
function MaterialTips({
  practice,
  insert,
}: {
  practice: boolean;
  insert: (m: Material) => void;
}) {
  const [note, set] = useState("");
  const choices = (
    <div className="sample-list">
      <b>虚构练习材料</b>
      <p>
        {practice
          ? "选一份加入待校对区，不会自动保存。"
          : "请使用单独的练习项目，避免和客户资料混用。"}
      </p>
      <div className="studio-actions">
        {samples.map((s) => (
          <Button
            variant="outline"
            key={s.name}
            onClick={() =>
              insert({
                ...entry(s.text, s.name + " · 虚构练习"),
                who: s.who,
                when: s.when,
              })
            }
          >
            {s.industry}示例
          </Button>
        ))}
      </div>
    </div>
  );
  return (
    <>
      {practice && choices}
      <details className="material-tips">
        <summary>
          {practice
            ? "查看通用记录模板和填写示范"
            : "怎样写一份有用的记录？查看模板与行业示例"}
        </summary>
        <p>
          可以直接粘贴原话，模板只用于查漏。分清对方说了什么、你怎么判断、还有什么待确认。
        </p>
        <div className="studio-pair">
          <div>
            <b>信息不足</b>
            <p>客户想换设备，周四给他。</p>
          </div>
          <div>
            <b>便于核对</b>
            <p>{samples[0].text}</p>
          </div>
        </div>
        <details>
          <summary>通用沟通记录模板</summary>
          <p>{template}</p>
          <Button
            variant="outline"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(template);
                set("已复制，请删除未填写的行。");
              } catch {
                set("请选中上面的模板手动复制。");
              }
            }}
          >
            复制空白模板
          </Button>{" "}
          <small role="status">{note}</small>
        </details>
        {!practice && choices}
      </details>
    </>
  );
}
function Clues({ row }: { row: Material }) {
  if (!row.text.trim()) return null;
  const missing = missingClues(row);
  return (
    <div className="material-clues">
      <b>本地检查</b>　
      {missing.length
        ? "可再核对" + missing.join("、") + "。未知项可留空，不影响保存。"
        : "六类信息均有线索。请确认时间、金额和授权是否准确。"}
      <small>按关键词提示，不能判断内容真实性。</small>
    </div>
  );
}
function entry(text = "", name = "拜访记录"): Material {
  const line = text.split("\n", 1)[0];
  const who =
    line.match(
      /^(?:\[?[\d年月日/ .:\]-]+\s*)?([\u4e00-\u9fa5A-Za-z]{2,8})[：:]/,
    )?.[1] ?? "";
  const when =
    line.match(
      /(?:\d{4}[-/.年]\d{1,2}[-/.月]\d{1,2}日?\s*)?\d{1,2}:\d{2}/,
    )?.[0] ?? "";
  return { id: crypto.randomUUID(), text, original: text, name, who, when };
}
function localExtraction() {
  return (
    typeof window !== "undefined" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname)
  );
}
async function extract(file: File) {
  if (file.size > 16 * 1024 * 1024) throw Error("文件超过 16 MB");
  const ext = file.name.split(".").pop()?.toLowerCase();
  if (ext === "txt" || ext === "md") {
    const bytes = await file.arrayBuffer();
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
      return new TextDecoder("gb18030").decode(bytes);
    }
  }
  if (!localExtraction())
    throw Error("在线版请粘贴文字，或选择 TXT、Markdown 文件。");
  const res = await fetch("/api/extract?format=" + ext, {
    method: "POST",
    body: file,
  });
  const data = await res.json();
  if (!res.ok || !data.text) throw Error(data.error || "无法识别");
  return data.text as string;
}
export function Materials({
  p,
  save,
  analyze,
  go,
  practice = false,
}: {
  practice?: boolean;
  go?: (tab: string) => void;
  p: Project;
  save: Space["save"];
  analyze?: (next: Project) => void;
}) {
  const [rows, set] = useState<Material[]>([]),
    [progress, show] = useState(""),
    [errors, fail] = useState<string[]>([]),
    [saved, remember] = useState(0);
  const chars = [...p.materials, ...rows].reduce(
    (n, m) => n + m.text.length,
    0,
  );
  const invalid =
    chars > 50000 ||
    p.materials.length + rows.length > 100 ||
    rows.some((m) => !m.text.trim() || !m.name.trim());
  async function files(input: File[]) {
    const messages: string[] = [];
    for (const [i, file] of input.entries()) {
      show(
        "正在本机解析 " + (i + 1) + " / " + input.length + " · " + file.name,
      );
      try {
        const text = (await extract(file)).trim();
        if (!text) throw Error("没有文字");
        const row = entry(text, file.name);
        set((prev) => [...prev, row]);
      } catch (e) {
        messages.push(file.name + " · " + (e as Error).message);
      }
    }
    fail(messages);
    show("");
  }
  async function submit(run: boolean) {
    const materials = [...p.materials];
    for (const row of rows) {
      const text = row.text.trim();
      if (
        materials.some(
          (m) => m.who === row.who && m.text === text && m.when === row.when,
        )
      ) {
        fail(["发现重复材料，请移除重复项后保存。本批尚未写入。"]);
        return;
      }
      materials.push({
        ...row,
        text,
        original:
          row.original && row.original !== text ? row.original : undefined,
      });
    }
    show("正在保存");
    try {
      const next = await save({ ...p, materials, pending: undefined });
      set([]);
      fail([]);
      remember(run ? 0 : rows.length);
      if (run) analyze?.(next);
    } catch {
      /* 父级显示存储错误 */
    } finally {
      show("");
    }
  }
  const tips = (
    <MaterialTips
      practice={practice}
      insert={(m) => {
        set((prev) => [...prev, m]);
        requestAnimationFrame(() =>
          document.getElementById("entry-" + m.id)?.focus(),
        );
      }}
    />
  );
  return (
    <>
      <h2 data-dirty={rows.length || progress ? "yes" : "no"}>导入拜访材料</h2>
      {practice && tips}
      <p>
        可粘贴微信文字或导入 TXT、Markdown，每个文件最多 16 MB。
        {localExtraction()
          ? "本机还支持 Word（.docx）、PDF、图片和录音。"
          : "其他格式请先转成文字。"}
        请按项目分开导入，仅使用虚构或获授权的脱敏材料。
      </p>
      {!practice && tips}
      <label className="studio-upload">
        <Upload size={20} />
        选择一个或多个文件
        <input
          type="file"
          aria-label="批量选择文件"
          className="sr-only"
          multiple
          disabled={!!progress}
          accept={
            localExtraction()
              ? ".txt,.md,.docx,.pdf,.png,.jpg,.jpeg,.webp,.wav,.mp3,.m4a,.ogg,.flac,.webm"
              : ".txt,.md"
          }
          onChange={(e) => {
            const list = Array.from(e.target.files ?? []);
            e.target.value = "";
            void files(list);
          }}
        />
      </label>
      <div className="studio-row mt-3">
        <Button
          variant="outline"
          disabled={!!progress}
          onClick={() => set([...rows, entry()])}
        >
          <Plus size={16} />
          粘贴文字
        </Button>
        <small>全项目 {chars.toLocaleString()} / 50,000 字 · 最多 100 份</small>
      </div>
      {progress && <p role="status">{progress}</p>}
      {errors.map((m, i) => (
        <p className="warn" key={i} role="alert">
          {m}
        </p>
      ))}
      {rows.map((m, i) => {
        const update = (change: Partial<Material>) =>
          set((prev) =>
            prev.map((r) => (r.id === m.id ? { ...r, ...change } : r)),
          );
        return (
          <fieldset
            disabled={!!progress}
            className="studio-edit"
            key={m.id}
            id={"entry-" + m.id}
            tabIndex={-1}
          >
            <div className="studio-row">
              <h3>待校对 · {i + 1}</h3>
              <button
                aria-label={"移除材料 " + (i + 1)}
                onClick={() => set(rows.filter((r) => r !== m))}
              >
                <Trash2 size={17} />
              </button>
            </div>
            <label>
              材料名称
              <input
                maxLength={255}
                value={m.name}
                onChange={(e) => update({ name: e.target.value })}
              />
            </label>
            <div className="studio-pair">
              <label>
                发言人或来源
                <input
                  maxLength={80}
                  value={m.who}
                  onChange={(e) => update({ who: e.target.value })}
                />
              </label>
              <label>
                时间
                <input
                  maxLength={60}
                  placeholder="不确定可留空"
                  value={m.when}
                  onChange={(e) => update({ when: e.target.value })}
                />
              </label>
            </div>
            <label>
              材料正文
              <textarea
                rows={6}
                value={m.text}
                onPaste={(e) => {
                  if (!m.text) {
                    const raw = e.clipboardData.getData("text");
                    const hint = entry(raw);
                    update({
                      original: raw,
                      who: m.who || hint.who,
                      when: m.when || hint.when,
                    });
                  }
                }}
                onChange={(e) => update({ text: e.target.value })}
              />
            </label>
            <Clues row={m} />
          </fieldset>
        );
      })}
      {saved > 0 && !rows.length && go && (
        <div className="next-step" role="status">
          <b>已保存 {saved} 份材料。下一步：</b>
          <Button onClick={() => go("跟进任务")}>手动添加任务</Button>
          <Button variant="outline" onClick={() => go("全项目分析")}>
            去全项目分析
            <Bill />
          </Button>
        </div>
      )}
      {rows.length > 0 && (
        <>
          <p>
            请校对人名、数字、日期和项目归属。保存会清除未采纳的旧建议。
            {analyze &&
              "重新分析会把本项目全部校对文本和当前记录发送至 DeepSeek，产生调用费用。"}
          </p>
          {invalid && (
            <p className="warn">
              请补齐材料名称与正文，并确认总字数和份数不超限。
            </p>
          )}
          <div className="studio-actions mb-6">
            <Button
              disabled={!!progress || invalid}
              onClick={() => submit(false)}
            >
              仅保存材料
            </Button>
            {analyze && (
              <Button
                variant="outline"
                disabled={!!progress || invalid}
                onClick={() => submit(true)}
              >
                保存并重新分析
                <Bill />
              </Button>
            )}
          </div>
        </>
      )}
      <h3>已保存材料 · {p.materials.length}</h3>
      {p.materials.map((m) => (
        <details key={m.id}>
          <summary>
            {m.name}　{m.who} {m.when}
          </summary>
          <p>{m.text}</p>
          {m.original && (
            <details>
              <summary>校对前文本</summary>
              <p>{m.original}</p>
            </details>
          )}
        </details>
      ))}
    </>
  );
}
