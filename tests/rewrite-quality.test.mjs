import test from "node:test";
import assert from "node:assert/strict";
import { rewriteRequest } from "../lib/rewrite.ts";
import { assistant } from "../lib/assistant.ts";
import { missingPoints } from "../lib/project.ts";

const long =
  "邱主任您好，麻烦您周三前确认2位现场联系人。旧照片只在资料室现场查阅，整套不外发。周四只核对接缝位置，不安排清理，具体时间另约。辛苦您了，感谢您的支持。";
async function rewrite(t, input, output) {
  const requests = [];
  t.mock.method(globalThis, "fetch", async (_, init) => {
    const body = JSON.parse(init.body);
    requests.push(body.messages);
    return Response.json({
      choices: [
        { message: { content: JSON.stringify({ answer: output, refs: [] }) } },
      ],
    });
  });
  const r = await assistant(
    new Request("http://localhost/api/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "rewrite",
        text: input,
        target: 0,
        context: "不应发出的项目记录",
      }),
    }),
    { DEEPSEEK_API_KEY: "mock" },
  );
  assert.equal(r.status, 200);
  assert.equal(requests.length, 1);
  return { result: await r.json(), messages: requests[0] };
}
test("精简请求只携带正文、对象和保护条件，单次调用并给出缩短量", async (t) => {
  const short =
    "邱主任您好，请周三前确认2位现场联系人。旧照仅在资料室现场查阅，整套不外发。周四只核对接缝，不安排清理，时间另约。";
  const { result, messages } = await rewrite(t, long, short);
  assert.equal(result.answer, short);
  assert.deepEqual(result.lost, []);
  assert.equal(result.saved, long.length - short.length);
  assert.match(messages[0].content, /压缩|删去/);
  assert.doesNotMatch(
    JSON.stringify(messages),
    /不应发出的项目记录|我让人开门|贺工口头估算/,
  );
  assert.ok(messages[1].content.includes(long));
});
test("精简或手改不能静默删除人数、期限、否定或把数字变成包含原数的更大值", async (t) => {
  const text = "邱主任，周三确认12位现场联系人。周四安排清理。";
  const { result } = await rewrite(t, long, text);
  for (const item of [
    "数字“2位”",
    "期限“周三前”",
    "否定“不安排清理”",
    "否定“不外发”",
  ]) {
    assert.ok(result.lost.includes(item), item);
    assert.ok(missingPoints(long, text, 0).includes(item), item);
  }
});
test("已经简短时不伪造精简结果，也不再次调用", async (t) => {
  const text = "请周三前确认2位联系人。";
  const { result } = await rewrite(t, text, text);
  assert.equal(result.saved, 0);
  assert.equal(result.answer, text);
});
test("模型照抄冗长寒暄时，只删除可独立移除的冗余，明确标明本地处理", async (t) => {
  const { result } = await rewrite(t, long, long);
  assert.ok(result.answer.length < long.length);
  assert.equal(result.localTrim, true);
  assert.deepEqual(result.lost, []);
  assert.ok(result.answer.includes("周三前确认2位现场联系人"));
});
test("分项正文按待办精简，保留条件词与各项限制", async (t) => {
  const input =
    "1、物料准备\n如有最新照片请带来，拟周三查阅。\n2、现场核实\n请确认2位对接人，时间另约。";
  const {
    messages: [system, user],
  } = await rewrite(
    t,
    input,
    "1、如有新照请带来，拟周三查阅。\n2、确认2位对接人，时间另约。",
  );
  assert.match(system.content, /逐项换行/);
  assert.match(system.content, /如有/);
  const body = JSON.parse(user.content);
  assert.equal(body.正文, input);
  assert.ok(body.目标字数 < input.length);
  assert.deepEqual(body.必须保留, ["期限“周三”", "数字“2位”"]);
});
test("小数开头的普通段落不当作分项清单", () => {
  assert.doesNotMatch(
    rewriteRequest("1.5米待核。\n2.5米仅为估计。", "林工").system,
    /逐项换行/,
  );
});
