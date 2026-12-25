import { test } from "node:test";
import assert from "node:assert/strict";
import { scanDraft } from "../lib/draft-check.ts";
import { assistant } from "../lib/assistant.ts";

const blocked = (text, evidence, audience = "业主 / 客户") =>
  scanDraft(text, audience, evidence).some((i) => i.level === "block");
test("完成状态不能借用另一事项、动作、执行人、否定或计划", () => {
  for (const [draft, source] of [
    ["培训课件已经准备好。", "我们已经准备好会议室。"],
    ["选型对比已经准备好。", "客户已经准备好会议室。请准备选型对比。"],
    ["我们已经准备好培训课件。", "客户已经准备好培训课件。"],
    [
      "我们已经准备好培训课件。",
      [{ who: "宋主管（客户）", text: "我已经准备好培训课件。" }],
    ],
    ["培训课件已发送。", "培训课件已准备好。"],
    ["培训计划已经准备好。", "会议室已经准备好。"],
    ["会议室已经准备好。", "培训课件已经准备好。"],
    ["已将培训课件发送给您。", "培训课件已经准备好。"],
    ["已把课件发给您。", "会议室已准备好。"],
    ["培训课件已发给您。", "已发给您的是课程表。"],
    ["课件已准备好。", "课件是否已准备好？"],
    ["课件已准备好。", "不能说课件已准备好。"],
    ["课件已准备好。", "如果课件已准备好，请联系我。"],
    ["课件已准备好。", "课件尚未准备好，会议室已准备好。"],
    ["会议室已准备好，培训课件也已准备好。", "会议室已准备好。"],
    ["请查收附件。", "客户说请查收附件。"],
    ["已准备好。", "已准备好会议室。"],
  ])
    assert.equal(
      blocked(draft, source),
      true,
      draft + " / " + JSON.stringify(source),
    );
});
test("明确的同一对象、动作和主体可通过，内稿、计划和询问正常", () => {
  for (const [text, source] of [
    ["培训课件已准备好。", "我们已准备好了培训课件。"],
    ["我们已准备好培训课件。", "培训课件已经准备好。"],
    ["我已将培训课件发送给您。", "培训课件已发送。"],
    ["培训计划已经准备好。", "我们已经准备好培训计划。"],
    ["选型对比已经准备好了。", "销售已准备好选型对比。"],
    ["课件已发给您。", "我们已发送课件。"],
    ["客户已经准备好会议室。", "客户已准备好会议室。"],
    ["我们将准备好培训课件。", ""],
    ["请确认培训课件是否已经准备好？", ""],
    ["培训课件还没准备好。", ""],
    ["如果培训课件已准备好，请告知。", ""],
  ])
    assert.equal(blocked(text, source), false, text);
  assert.equal(blocked("材料已经准备好。", "", "研发团队"), false);
  assert.equal(blocked("材料已经准备好。", "", "代理 / 合作方"), true);
});
test("审核与生成接口在模型没有报错、引文真实但事项不符时都拦截", async (t) => {
  const text = "培训课件已经准备好。";
  const quote = "我们已经准备好会议室。";
  const body = {
    audience: "业主 / 客户",
    draft: text,
    card: {},
    materials: [{ id: "m1", name: "记录", text: quote, when: "", who: "销售" }],
    tasks: [],
  };
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      choices: [
        {
          message: {
            content: JSON.stringify({
              text,
              refs: [{ id: "m1", quote }],
              issues: [],
            }),
          },
        },
      ],
    }),
  );
  for (const mode of ["compose", "audit"]) {
    const result = await assistant(
      new Request("http://localhost/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, mode }),
      }),
      { DEEPSEEK_API_KEY: "test" },
    );
    assert.equal(result.status, 200);
    const data = await result.json();
    assert.ok(
      data.issues.some(
        (i) => i.level === "block" && i.phrase.includes("培训课件"),
      ),
      mode,
    );
  }
});
