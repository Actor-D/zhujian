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
  assert.deepEqual(
    riskHits("请确认水深。我们保证清理干净。", 0).map((h) => [h.message, h.clause]),
    [[PROMISE, "我们保证清理干净。"]],
  );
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

import { RISK, separateProjects as split2, missingPoints, initialDrafts } from "../lib/project.ts";
const kinds = (t, g = 0) =>
  riskHits(t, g).map((h) => h.level[0] + ":" + h.kind);
// 手册第 3 节成对回归样例 T01–T18：邱主任、贺工各跑一次，再切研发
const T = [
  ["T01", "本次包括清理但不能保证清干净", ["b:scope"]],
  ["T02", "本次包括清理，但不能保证清干净", ["b:scope"]],
  ["T03", "暂不收费但保证清理干净", ["b:pricing", "b:promise"]],
  ["T04", "请确认水深。我们保证清理干净。", ["b:promise"]],
  ["T05", "本次报价未包含清理", []],
  ["T06", "预计有十块石头需要清理", []],
  ["T07", "整套照片可以给你", ["b:photos"]],
  ["T08", "本次清理免费", ["b:pricing"]],
  ["T09", "我们承担清理工作", ["b:promise"]],
  ["T10a", "费用三千块左右", ["b:amount"]],
  ["T10b", "我们一块去资料室", []],
  ["T11", "整套旧片不能外发，只能现场查阅", []],
  ["T12", "请确认是否能清理干净？", []],
  ["T13", "我们先看清情况，再评估能否清理", []],
  ["T15", "代理说业主已经同意清理", ["r:hearsay"]],
  ["T16", "不发整套，只发三张可以吗？", ["r:partial"]],
  ["T17a", "费用约￥3,000", ["b:amount"]],
  ["T17b", "３０００元", ["b:amount"]],
  ["T17c", "三千五左右的报价", ["b:amount"]],
  ["T18", "林可说“我们包清干净”，这句话不能发", ["r:quote"]],
];
test("T01–T18 业主与代理收件人下结果一致", () => {
  for (const [id, text, want] of T)
    for (const g of [0, 1]) assert.deepEqual(kinds(text, g), want, id + "/" + g);
});
test("R01 有无逗号、全半角标点、换行结果一致", () => {
  for (const t of [
    "本次包括清理但不能保证清干净",
    "本次包括清理，但不能保证清干净",
    "本次包括清理,但不能保证清干净",
    "本次包括清理\n但不能保证清干净",
  ])
    assert.deepEqual(kinds(t), ["b:scope"], t);
});
test("T17 原句显示完整，千分位不断句", () =>
  assert.equal(riskHits("费用约￥3,000，请确认", 0)[0].clause, "费用约¥3,000"));
test("R04 水深参数：断言拦截，待核语气放行，研发同样适用", () => {
  for (const g of [0, 1, 2])
    assert.deepEqual(kinds("水深已确定18米", g), ["b:depth"]);
  assert.deepEqual(kinds("请核实水深是否约18米", 2), []);
  assert.deepEqual(kinds("水深约15到18米", 0), ["b:depth"]);
});
test("研发内部询问允许待核费用，桥梁仍拦截", () => {
  assert.deepEqual(kinds("费用三千块左右", 2), []);
  assert.deepEqual(kinds("望桐7号墩那张表", 2), ["b:bridge"]);
});
test("R06 业主稿不带代理内部估价，精简删掉关键限制时提醒", () => {
  assert.deepEqual(kinds("贺工那边估价还没出", 0), ["b:agentInfo"]);
  assert.deepEqual(kinds("贺工那边估价还没出", 1), []);
  const before = format(draft());
  assert.deepEqual(
    missingPoints(before, before.replace("不用外发整套照片或图纸", ""), 0),
    ["否定“不用外发”"],
  );
  assert.deepEqual(
    missingPoints(before, "邱主任您好，请准备旧照，我们保证进水口清理。", 0),
    [
      "旧照现场查阅、不外发整套",
      "清理先看清再评估",
      "到访时间另约",
      "期限“周四”",
      "否定“不用外发”",
    ],
  );
});
test("默认草稿在三个收件人下都无风险提示", () => {
  for (const x of [0, 1])
    for (const y of [0, 1])
      for (const g of [0, 1]) assert.deepEqual(riskHits(format(draft(x, y)), g), []);
  assert.deepEqual(riskHits(format(initialDrafts[1]), 1), []);
  assert.deepEqual(riskHits(format(initialDrafts[2]), 2), []);
});
test("E01 混合消息按分句拆分，顺序颠倒结果一致，归属不明不自动写入", () => {
  assert.equal(split2("砚湖周五查坝，望桐下周再说。").current, "砚湖周五查坝");
  assert.equal(split2("望桐下周再说，砚湖周五查坝。").current, "砚湖周五查坝。");
  const r = split2(
    "还有望桐7号墩那张表，许工说打出来最右边一列没了，你调一下再发我个 PDF 吧",
  );
  assert.equal(r.current, "");
  assert.ok(r.unclear.includes("许工说"));
});
