import { test } from "node:test";
import assert from "node:assert/strict";
import { taskPlan, followUpTasks } from "../lib/deadline.ts";
const plan = (text, quote = text, at = "未标时", extra = {}) =>
  taskPlan(
    { field: "跟进任务", value: "核算检查费用", quote },
    { text, at, who: "贺旭", id: "m", ...extra },
  ).schedule;
test("期限来自本项目的任务语句，过滤相邻事项和另一项目", () => {
  const scoped = "周二看现场，周三前把费用给我，周四开会。";
  const due = plan(scoped + "望桐桥周五发。", "把费用给我", "未标时", {
    scoped,
  });
  assert.equal(due.day, "周三前");
  assert.equal(due.state, "日期待确认");
  assert.equal(plan("周三前或周五前给费用").day, "期限待确认");
  assert.equal(plan("不用周四给费用了").day, "期限待确认");
  assert.equal(plan("周五看现场，给我费用。", "给我费用").day, "12 月 25 日");
  assert.equal(plan("期限另行通知").day, "期限待确认");
});
test("消息日期换算不依赖机器时间，处理跨年、显式日期、无效锚点", () => {
  assert.equal(
    plan("明天给费用", undefined, "2026年12月31日").day,
    "2027 年 1 月 1 日",
  );
  assert.equal(
    plan("下周二中午前回复", undefined, "2026-12-22").day,
    "12 月 29 日",
  );
  assert.equal(plan("周三前报价", undefined, "2026-02-30").day, "周三前");
  assert.equal(plan("1月8日下午前报价").state, "下午前");
  assert.equal(plan("2027-02-30给费用").day, "期限待确认");
  assert.equal(plan("周三前报价", undefined, "2026-12-24").state, "日期待确认");
});
test("旧版本任务和新增非费用任务可读，保留旧材料中的可用期限", () => {
  const job = {
    title: "核算检查费用",
    source: {
      who: "贺旭",
      at: "未标时",
      text: "砚湖周三前给检查费。望桐桥周五回复。",
      scoped: "砚湖周三前给检查费。",
      id: "m",
    },
  };
  const next = {
    ...job,
    title: "联系业主",
    schedule: plan("明天联系业主", undefined, "未标时", { who: "林可" }),
  };
  const rows = followUpTasks([next], job);
  assert.equal(rows[2].day, "周三前");
  assert.ok(!rows[2].refs.includes("price"));
  assert.equal(rows.at(-1).day, "明天");
});
