import { mergeIssues } from "../lib/completion.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { scanDraft } from "../lib/draft-check.ts";
import { assistant } from "../lib/assistant.ts";
const context = "周五前给我一份培训计划。开课日期另约，预算还未审批。";
const claims = "宋主管，预算已经审批通过，周五一定开课。";
const blocks = (draft, sources = context, role = "业主 / 客户") =>
  scanDraft(draft, role, sources).filter((x) => x.level === "block");
test("未批预算和确定开课承诺分别定位，两种外部收件人都拦截", () => {
  for (const role of ["业主 / 客户", "代理 / 合作方"]) {
    assert.deepEqual(
      blocks(claims, context, role).map((x) => x.phrase),
      ["预算已经审批通过", "周五一定开课"],
    );
  }
  for (const phrase of [
    "预算批下来了。",
    "预算已获批。",
    "预算16万已获批。",
    "经费已批复。",
    "周五开课。",
    "保证下周正式开班。",
    "确定周五开课。",
    "本周五肯定能开课。",
  ])
    assert.ok(blocks(phrase).length, phrase);
  assert.deepEqual(blocks(claims, context, "公司领导"), []);
});
test("确认审批依据，不能借用别的审批、金额、疑问或互相矛盾的材料", () => {
  for (const source of [
    "会议室申请已经审批通过。",
    "预算是否已经审批通过？",
    "预算尚未获批。",
    "如果预算已经审批通过，请告诉我。",
    "预算已批复。补充，预算审批尚未通过。",
    "",
  ])
    assert.ok(blocks("预算已批复。", source).length, source);
  assert.equal(blocks("预算已批复。", "财务已批准项目预算。").length, 0);
  assert.ok(blocks("预算16万已获批。", "预算12万已获批。").length);
  assert.equal(
    blocks("预算16万已获批。", "预算16万元已经审批通过。").length,
    0,
  );
});
test("计划交付时间、核实请求和否定表述不算完成或承诺", () => {
  assert.deepEqual(blocks("预算已经提交审批。", "预算已经提交审批。"), []);
  assert.ok(blocks("预算已获批。", "预算已经提交审批。").length);
  for (const s of [
    "周五前给您培训计划，开课日期另约。",
    "预算尚未审批通过。",
    "请核实预算是否已经审批通过。",
    "预算已获批吗？",
    "预算获批后再安排培训。",
    "请问周五能开课吗？",
    "不能保证周五开课。",
    "周五前确认开课日期。",
    "周五不一定开课。",
    "暂定周五开课，时间还需确认。",
    "开课日期尚未确定。",
  ])
    assert.deepEqual(blocks(s), [], s);
});
test("模型返回空风险时，审核和生成接口仍保护两条断言", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      choices: [
        {
          message: {
            content: JSON.stringify({
              text: claims,
              refs: [{ id: "m", quote: "开课日期另约" }],
              issues: [],
            }),
          },
        },
      ],
    }),
  );
  for (const mode of ["audit", "compose"]) {
    const req = new Request("http://localhost/api/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode,
        card: {},
        materials: [
          { id: "m", name: "纪要", who: "宋主管", when: "", text: context },
        ],
        tasks: [],
        draft: claims,
        audience: "业主 / 客户",
      }),
    });
    const res = await assistant(req, { DEEPSEEK_API_KEY: "mock" });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.issues.filter((i) => i.level === "block").length, 2);
  }
});
test("同一句本地和 AI 均拦截时仅展示一次，保留更高级别警告", () => {
  const local = blocks(claims);
  const same = local.map((i) => ({
    ...i,
    phrase: i.phrase + "。",
    reason: "模型给出的另一种解释",
  }));
  assert.deepEqual(mergeIssues(local, same), local);
  const review = { ...local[0], level: "review" };
  assert.ok(mergeIssues([review], same).some((x) => x.level === "block"));
});
