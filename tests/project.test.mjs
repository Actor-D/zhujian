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
  riskHits,
  choiceDiff,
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
const AMOUNT = "费用未经核定，请移除具体金额";
const SCOPE = "清理范围尚未确认，请勿写成已包含清理";
const PROMISE = "清理能力或承接范围未确认，请改成单独评估";
test("QH-01 口语金额识别，不误拦“一块”“两块区域”", () => {
  for (const s of ["费用三千块左右", "三千块钱就够", "费用两万左右"])
    assert.deepEqual(risks(s, 0), [AMOUNT], s);
  for (const s of ["到时我们一块去资料室", "请看这两块区域", "千万别外发整套"])
    assert.deepEqual(risks(s, 0), [], s);
});
test("QH-02 已包含清理的肯定句提示范围风险", () => {
  for (const s of ["报价包括清理进水口杂物。", "这次服务包含清理。"])
    assert.deepEqual(risks(s, 0), [SCOPE], s);
  assert.deepEqual(risks("保证清理干净", 0), [PROMISE]);
  for (const s of ["此次报价不包含清理", "检查范围包括清理吗？"])
    assert.deepEqual(risks(s, 0), [], s);
  assert.deepEqual(risks("本次包括清理，但不能保证清干净", 0), [SCOPE]);
});
test("QH-03 询问与评估放行，明确承诺拦截并定位到句", () => {
  for (const s of [
    "请确认是否可以清理干净？",
    "我们可以先看清情况，再评估能否清理。",
    "我们一定先看清楚杂物情况",
    "明天一定把清单发您",
  ])
    assert.deepEqual(risks(s, 0), [], s);
  for (const s of ["我们可以清理干净", "我们一定能把杂物清走"])
    assert.deepEqual(risks(s, 0), [PROMISE], s);
  assert.deepEqual(riskHits("请确认水深。我们保证清理干净。", 0), [
    { message: PROMISE, clause: "我们保证清理干净。" },
  ]);
});
test("QH-04 清理选项的差异覆盖第 2 项和第 3 项", () => {
  const d = choiceDiff([0, 1], 1);
  assert.ok(d.removed.includes("进水口先看清情况，再单独评估能否清理。"));
  assert.ok(d.added.some((x) => x.includes("按点对照新旧影像")));
  for (const x of [0, 1])
    for (const y of [0, 1]) {
      const text = format(draft(x, y));
      for (const step of [0, 1]) {
        const { added, removed } = choiceDiff([x, y], step);
        assert.ok(added.length > 0);
        assert.ok(added.every((s) => text.includes(s)));
        assert.ok(removed.every((s) => !text.includes(s)));
      }
    }
});
test("业主清单写明按点对照和现场查阅", () => {
  const text = format(draft());
  assert.match(text, /按点整理新旧影像并附位置索引/);
  assert.match(text, /不用外发整套/);
  assert.match(text, /单独评估能否清理/);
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
