import type { Source } from "./project.ts";

export const MAX_BODY_BYTES = 48_000;
const encoder = new TextEncoder();
const bytes = (s: string) => encoder.encode(s).byteLength;

/** 优先保留命中提问的片段，同分时先选最近的消息。按最终 JSON 的 UTF-8 字节数控制大小。 */
export function prepareRequest(
  input: {
    mode: string;
    text: string;
    target: number;
    who: string;
    keep?: string;
  },
  values: Record<string, string>,
  sources: Source[],
) {
  const fields: Record<string, string> = {};
  const omitted: string[] = [];
  const partial: string[] = [];
  if (input.mode !== "rewrite") {
    for (const [key, value] of Object.entries(values)) {
      if (JSON.stringify({ ...fields, [key]: value }).length <= 2400)
        fields[key] = value;
      else omitted.push(key);
    }
  }
  const base = {
    ...input,
    context: input.mode === "rewrite" ? "" : JSON.stringify(fields),
  };
  const added: {
    id: string;
    at: string;
    who: string;
    text: string;
    status: string;
  }[] = [];
  let size = bytes(JSON.stringify({ ...base, added }));
  const query = input.keep ?? input.text;
  const words = new Set(
    Array.from(query.matchAll(/(?=([\p{L}\d]{2}))/gu), (m) => m[1]),
  );
  const candidates =
    input.mode === "rewrite"
      ? []
      : sources
          .map((s, index) => {
            const text = s.scoped ?? s.text;
            let score = query.includes(s.who) ? 3 : 0;
            let anchor = -1;
            for (const word of words) {
              const pos = text.indexOf(word);
              if (pos < 0) continue;
              if (anchor < 0) anchor = pos;
              score++;
            }
            return { s, text, index, score, anchor };
          })
          .sort((a, b) => b.score - a.score || b.index - a.index);
  for (const { s, text, anchor } of candidates) {
    const label = s.who + " · " + s.at;
    const start = Math.max(0, Math.min(anchor - 320, text.length - 800));
    const row = {
      id: s.id,
      at: s.at.slice(0, 30),
      who: s.who.slice(0, 10),
      text: text.slice(start, start + 800),
      status: (s.status ?? "已保存").slice(0, 120),
    };
    const cost = bytes(JSON.stringify(row)) + (added.length ? 1 : 0);
    if (added.length >= 20 || size + cost > MAX_BODY_BYTES) {
      omitted.push(label);
      continue;
    }
    if (text.length > 800) partial.push(label);
    added.push(row);
    size += cost;
  }
  return {
    body: JSON.stringify({ ...base, added }),
    notice: [
      omitted.length ? "未纳入本次分析：" + omitted.join("、") : "",
      partial.length ? "仅引用节选：" + partial.join("、") : "",
    ]
      .filter(Boolean)
      .join("。"),
  };
}
