import { test } from "node:test";
import assert from "node:assert/strict";
import { assistant } from "../lib/assistant.ts";
const request = (extra = {}) =>
  new Request("http://localhost/api/assistant", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      mode: "help",
      question: "如何保存材料？",
      ...extra,
    }),
  });
const settings = { DEEPSEEK_API_KEY: "mock" };
test("使用咨询严格限制问题长度、额外项目内容、密钥与共享配额", async () => {
  for (const extra of [
    { question: "  " },
    { question: "字".repeat(301) },
    { card: { client: "不应传输" } },
  ])
    assert.equal((await assistant(request(extra), settings)).status, 400);
  assert.equal((await assistant(request(), {})).status, 503);
  assert.equal(
    (await assistant(request(), settings, async () => false)).status,
    429,
  );
});
test("只发送使用文档和本次问题，不展示无法匹配的引用", async (t) => {
  let quote = "「仅保存材料」不调用模型。";
  t.mock.method(globalThis, "fetch", async (_, init) => {
    const { messages } = JSON.parse(init.body);
    assert.equal(messages.length, 2);
    assert.deepEqual(messages[1], { role: "user", content: "如何保存材料？" });
    assert.match(messages[0].content, /帮助文档/);
    return Response.json({
      choices: [
        {
          message: {
            content: JSON.stringify({
              answer: "点「仅保存材料」。",
              chapter: "拜访材料",
              quote,
            }),
          },
        },
      ],
    });
  });
  const data = await (await assistant(request(), settings)).json();
  assert.equal(data.quote, quote);
  quote = "点击按钮就能自动同步到所有设备";
  const fallback = await (await assistant(request(), settings)).json();
  assert.match(fallback.answer, /没有找到可核实/);
  assert.equal(fallback.chapter, undefined);
});
