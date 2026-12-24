// Q02：服务端三种模式的固定响应测试。全部替换 fetch，不产生付费请求。
import test from "node:test";
import assert from "node:assert/strict";
import { assistant } from "../lib/assistant.ts";

const url = "http://127.0.0.1:3117/api/assistant";
const call = (body, settings = { DEEPSEEK_API_KEY: "test" }, reserve) =>
  assistant(
    new Request(url, {
      method: "POST",
      headers: { "content-type": "application/json", origin: "http://127.0.0.1:3117" },
      body: JSON.stringify(body),
    }),
    settings,
    reserve,
  );
let calls = 0;
function model(reply) {
  globalThis.fetch = async () => {
    calls++;
    if (reply instanceof Error) throw reply;
    if (typeof reply === "number") return new Response("", { status: reply });
    return Response.json({
      choices: [{ message: { content: typeof reply === "string" ? reply : JSON.stringify(reply) } }],
    });
  };
}
test.beforeEach(() => (calls = 0));

const msg = "清理先不做了，先把坝面检查的费用给我。";
test("角色越权、无连续引文、否定不一致、虚构数字与期限均被排除并说明原因", async () => {
  model({
    answer: "已分析",
    changes: [
      { field: "业主需求", value: "暂缓清理", quote: "清理先不做了" },
      { field: "代理意向", value: "已同意清理", quote: "清理先不做了" },
      { field: "跟进任务", value: "核算检查费", quote: "把检查费用给我" },
      { field: "现场条件", value: "水深18米", quote: "先把坝面检查的费用给我" },
      { field: "待核事项", value: "下周一前确认", quote: "先把坝面检查的费用给我" },
    ],
  });
  const r = await (await call({ mode: "analyze", who: "贺旭", text: msg })).json();
  assert.deepEqual(r.changes, []);
  assert.deepEqual(
    r.filtered.map((f) => f.reason),
    [
      "只有邱主任能确认业主需求",
      "建议与原话的否定语气不一致",
      "引文不是新增消息中的连续原话",
      "建议含原话中没有的数字：18",
      "建议含原话中没有的期限：下周",
    ],
  );
});
test("合规建议通过，同一字段重复时排除", async () => {
  model({
    answer: "ok",
    changes: [
      { field: "代理意向", value: "暂缓清理", quote: "清理先不做了" },
      { field: "代理意向", value: "先查坝", quote: "清理先不做了" },
    ],
  });
  const r = await (await call({ mode: "analyze", who: "贺旭", text: msg })).json();
  assert.equal(r.changes.length, 1);
  assert.equal(r.filtered[0].reason, "同一字段重复建议");
});
test("纯桥梁输入不调用模型；混合消息只把砚湖片段交给模型", async () => {
  model({ answer: "ok", changes: [] });
  const res = await call({ mode: "analyze", who: "贺旭", text: "望桐7号墩那张表调一下" });
  assert.equal(res.status, 400);
  assert.equal(calls, 0);
  let sent;
  globalThis.fetch = async (_, init) => {
    sent = JSON.parse(JSON.parse(init.body).messages[1].content).输入;
    return Response.json({ choices: [{ message: { content: '{"answer":"ok"}' } }] });
  };
  const r = await (await call({ mode: "analyze", who: "贺旭", text: "砚湖周五查坝，望桐下周再说。" })).json();
  assert.equal(sent, "砚湖周五查坝");
  assert.match(r.answer, /已排除/);
});
test("用户确认的片段必须来自原消息", async () => {
  model({ answer: "ok" });
  const res = await call({ mode: "analyze", text: "砚湖周五查坝", keep: "业主已同意16万" });
  assert.equal(res.status, 400);
  assert.equal(calls, 0);
});
test("问答：与事实冲突的结论被更正，无引用或引用不支持时回退为待核", async () => {
  model({
    answer: "业主已经同意16万了",
    points: [
      { text: "邱主任同意16万", kind: "原话", refs: ["budget"] },
      { text: "旧片整套不能外发", kind: "原话", refs: ["photos"] },
      { text: "工具可以使用", kind: "原话", refs: ["photos"] },
      { text: "材料未说明水深", kind: "未知", refs: ["depth"] },
      { text: "检查费要单独核算", kind: "推断", refs: ["nope"] },
    ],
  });
  const r = await (await call({ mode: "ask", text: "业主同意16万了吗" })).json();
  assert.match(r.answer, /已按材料更正.*未显示业主同意 16 万/);
  assert.deepEqual(
    r.points.map((p) => p.kind),
    ["原话", "原话", "待核", "未知", "待核"],
  );
  assert.match(r.points[0].text, /没听过十六万/);
  assert.deepEqual(r.points[3].refs, []);
});
test("问答可引用已保存的新增材料编号", async () => {
  model({
    answer: "贺工要求先核算检查费",
    refs: ["added-1"],
    points: [{ text: "贺工要先把坝面检查的费用", kind: "原话", refs: ["added-1"] }],
  });
  const r = await (
    await call({
      mode: "ask",
      text: "为什么先核算检查费",
      added: [{ id: "added-1", at: "18:00", who: "贺旭", text: msg, status: "已采纳：跟进任务" }],
    })
  ).json();
  assert.deepEqual(r.refs, ["added-1"]);
  assert.equal(r.points[0].kind, "原话");
});
test("无效输出、上游错误、超时、无密钥、限额都返回可读错误", async () => {
  model("不是 json");
  assert.equal((await call({ mode: "ask", text: "q" })).status, 502);
  model({ answer: "", changes: "x" });
  assert.equal((await call({ mode: "ask", text: "q" })).status, 502);
  model(500);
  assert.match((await (await call({ mode: "rewrite", text: "q" })).json()).error, /暂不可用（500）/);
  model(new DOMException("timeout", "TimeoutError"));
  assert.match((await (await call({ mode: "ask", text: "q" })).json()).error, /原内容已保留/);
  calls = 0;
  assert.equal((await call({ mode: "ask", text: "q" }, {})).status, 503);
  assert.equal((await call({ mode: "ask", text: "q" }, { DEEPSEEK_API_KEY: "k", AI_DAILY_LIMIT: "0" })).status, 429);
  assert.equal((await call({ mode: "ask", text: "q" }, undefined, async () => false)).status, 429);
  assert.equal(calls, 0);
});
test("非本站来源与超长输入被拒绝", async () => {
  const bad = await assistant(
    new Request(url, {
      method: "POST",
      headers: { "content-type": "application/json", origin: "https://evil.example" },
      body: "{}",
    }),
    { DEEPSEEK_API_KEY: "k" },
    async () => true,
  );
  assert.equal(bad.status, 403);
  assert.equal((await call({ mode: "ask", text: "x".repeat(4001) })).status, 400);
});
test("A10 分析模式下要点格式不对时只丢弃要点，不让整条结果失败", async () => {
  model({ answer: "ok", points: ["纯文本要点"], changes: [] });
  const res = await call({ mode: "analyze", who: "贺旭", text: msg });
  assert.equal(res.status, 200);
  model({ answer: "ok", points: [{ text: "x", kind: "奇怪" }] });
  assert.equal((await call({ mode: "ask", text: "q" })).status, 200);
});
