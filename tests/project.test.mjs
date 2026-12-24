import test from "node:test";
import assert from "node:assert/strict";
import {
  evidence,
  tasks,
  draft,
  format,
  risks,
  exampleChanges,
  example,
} from "../lib/project.ts";
test("四项待办可回查，代理两条微信独立定位", () => {
  assert.equal(tasks.length, 4);
  assert.ok(
    tasks.every((t) => t.refs.every((id) => evidence.some((s) => s.id === id))),
  );
  assert.deepEqual(
    tasks[2].refs.map((id) => evidence.find((s) => s.id === id).at),
    ["17:31", "17:32"],
  );
});
test("分开识别水深、报价、清理承诺和项目串线", () => {
  assert.equal(risks("水深16米，16万包清干净。望桐7号墩", 0).length, 4);
  assert.equal(risks("麻烦发我全套旧照片", 0).length, 1);
  assert.deepEqual(risks("整套旧片无需外发", 0), []);
  for (const x of [0, 1])
    for (const y of [0, 1]) assert.deepEqual(risks(format(draft(x, y)), 0), []);
});
test("代理新增消息不能替业主确认", () =>
  assert.ok(
    exampleChanges.every(
      (c) => example.includes(c.quote) && c.field !== "业主需求",
    ),
  ));
import { separateProjects } from "../lib/project.ts";
test("同一条混合消息先拆分桥梁催表和砚湖询价", () => {
  const { current, other } = separateProjects(
    "清理先不做了，先把坝面检查的费用给我。还有望桐7号墩的表记得发我。",
  );
  assert.equal(current, "清理先不做了，先把坝面检查的费用给我。");
  assert.equal(other, "还有望桐7号墩的表记得发我。");
});
