import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createProject,
  applyReport,
  checkpoint,
  requestProject,
} from "../lib/portfolio.ts";
import { assistant } from "../lib/assistant.ts";

const source = {
  id: "m1",
  name: "微信",
  text: "先在北仓试点，周四前给我清单",
  who: "林总",
  when: "周一",
  original: "校对前文字",
};
const evidence = [{ id: "m1", quote: "周四前给我清单" }];
const project = () => ({
  ...createProject("北仓试点"),
  materials: [source, { ...source, id: "m2", text: "预算待批。" }],
});
export async function exercise(t, p, job, reply) {
  const mock = t.mock.method(globalThis, "fetch", async (url, init) => {
    if (url === "/api/assistant")
      return assistant(new Request("http://localhost/api/assistant", init), {
        DEEPSEEK_API_KEY: "test",
      });
    const messages = JSON.parse(init.body).messages;
    const data = JSON.parse(messages[1].content);
    assert.deepEqual(
      data.materials.map((m) => m.id),
      ["m1", "m2"],
    );
    assert.doesNotMatch(JSON.stringify(messages), /砚湖|校对前文字/);
    return Response.json({
      choices: [{ message: { content: JSON.stringify(reply) } }],
    });
  });
  const result = await requestProject(p, job);
  assert.equal(mock.mock.callCount(), 2);
  return result;
}
test("全项目分析隔离案例，逐项过滤，手工值保护和版本恢复", async (t) => {
  const p = project();
  p.card.client = "手工名称";
  p.drafts.owner = "手改";
  p.pending = await exercise(
    t,
    p,
    { mode: "overview" },
    {
      summary: "试点",
      fields: [
        { key: "name", value: "其他", refs: evidence },
        { key: "needs", value: "发清单", refs: evidence },
        { key: "client", value: "自动名称", refs: evidence },
        {
          key: "budget",
          value: "30万元",
          refs: [{ id: "m2", quote: "已批复" }],
        },
        null,
      ],
      tasks: [
        { title: "准备清单", owner: "待确认", due: "周一", refs: evidence },
      ],
      risks: [],
    },
  );
  assert.equal(p.pending.rejected, 3);
  assert.equal(p.pending.tasks[0].due, "待确认");
  const next = applyReport(p, ["needs"], [0]);
  assert.equal(next.card.client, "手工名称");
  assert.equal(next.card.needs, "发清单");
  assert.equal(next.drafts.owner, "手改");
  assert.equal(next.tasks.length, 1);
  assert.equal(next.links.needs[0].id, "m1");
  const old = checkpoint(next, next.history[0].state, "撤销");
  assert.equal(old.card.needs, "");
  assert.equal(old.tasks.length, 0);
  assert.throws(() => applyReport({ ...p, materials: [] }, [], []));
});
test("空项目和超量材料不消耗额度", async () => {
  for (const materials of [[], [{ ...source, text: "字".repeat(50001) }]]) {
    const res = await assistant(
      new Request("http://localhost/api/assistant", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...project(), materials, mode: "overview" }),
      }),
      {},
    );
    assert.equal(res.status, 400);
  }
});
