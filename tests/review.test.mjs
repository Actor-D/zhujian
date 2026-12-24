import test from "node:test";
import assert from "node:assert/strict";
import { assistant } from "../lib/assistant.ts";
import { riskHits, separateProjects } from "../lib/project.ts";
import { prepareRequest, MAX_BODY_BYTES } from "../lib/context.ts";

async function run(t, input, reply) {
  let sent;
  t.mock.method(globalThis, "fetch", async (_, init) => {
    sent = JSON.parse(JSON.parse(init.body).messages[1].content);
    return Response.json({
      choices: [{ message: { content: JSON.stringify(reply) } }],
    });
  });
  const body = JSON.stringify(input);
  const res = await assistant(
    new Request("http://localhost/api/assistant", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "content-length": String(Buffer.byteLength(body)),
      },
      body,
    }),
    { DEEPSEEK_API_KEY: "test" },
  );
  assert.equal(res.status, 200);
  return { sent, result: await res.json() };
}
test("错误摘要、反向转述、删去否定词和张冠李戴不能作为已核实依据", async (t) => {
  const { result } = await run(
    t,
    { mode: "ask", text: "能否外发？" },
    {
      answer: "可以外发。",
      points: [
        { kind: "原话", text: "邱主任允许整套照片往外发。", refs: ["photos"] },
        { kind: "原话", text: "能往外发", refs: ["photos"] },
        { kind: "推断", text: "可以整套往外发", refs: ["photos"] },
        {
          kind: "推断",
          text: "业主说清东西那项实在估不了就先空着",
          refs: ["empty"],
        },
        { kind: "原话", text: "整套不能往外发", refs: ["price", "photos"] },
      ],
    },
  );
  assert.doesNotMatch(result.answer, /可以外发/);
  assert.deepEqual(
    result.points.map((p) => p.kind),
    ["待核", "待核", "待核", "待核", "原话"],
  );
  assert.deepEqual(result.points[4].refs, ["photos"]);
});
test("核实请求与已核实断言分开判断", () => {
  for (const target of [0, 1, 2]) {
    for (const s of ["水深已核实为18米。", "水深已核实为十八米。"])
      assert.equal(riskHits(s, target)[0].kind, "depth");
    for (const s of [
      "请核实水深是否为18米",
      "水深18米尚未核实",
      "水深约18米待核",
    ])
      assert.deepEqual(riskHits(s, target), []);
  }
  assert.equal(riskHits("我们已核实可以保证清理干净。", 0)[0].kind, "promise");
});
test("桥梁后续费用、日期、数字不进入砚湖分析或校验", async (t) => {
  const text = "望桐桥下周检查，检查费周五给我，预算28万。砚湖只查坝。";
  const { current, unclear } = separateProjects(text);
  assert.equal(current, "砚湖只查坝。");
  assert.match(unclear, /周五/);
  const { sent, result } = await run(
    t,
    { mode: "analyze", who: "贺旭", text, context: "28万" },
    {
      answer: "分析",
      changes: [
        { field: "跟进任务", quote: "只查坝", value: "周五查坝" },
        { field: "代理意向", quote: "只查坝", value: "预算28万" },
      ],
    },
  );
  assert.equal(sent.输入, current);
  assert.deepEqual(result.changes, []);
  assert.match(result.filtered[0].reason, /期限/);
  assert.match(result.filtered[1].reason, /数字/);
});
test("长历史按 UTF-8 预算选取，旧的相关材料优先，精简不带历史", async (t) => {
  const rows = Array.from({ length: 23 }, (_, i) => ({
    id: "added-" + i,
    at: "18:00",
    who: "贺旭",
    text: "坝面".repeat(400),
  }));
  rows[0].text += "旧片在资料室";
  const input = { mode: "ask", text: "旧片怎么查？", target: 0, who: "贺旭" };
  const { body, notice } = prepareRequest(input, {}, rows);
  assert.ok(Buffer.byteLength(body) <= MAX_BODY_BYTES);
  assert.match(notice, /未纳入/);
  assert.match(notice, /节选/);
  const { sent } = await run(t, JSON.parse(body), { answer: "测试" });
  assert.match(sent.材料.find((s) => s.id === "added-0").text, /旧片在资料室/);
  const rewrite = JSON.parse(
    prepareRequest({ ...input, mode: "rewrite" }, { 项目: "砚湖" }, rows).body,
  );
  assert.deepEqual(rewrite.added, []);
  assert.equal(rewrite.context, "");
});
