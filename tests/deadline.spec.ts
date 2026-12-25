import { test, expect, type Page } from "@playwright/test";
const click = (p: Page, name: string | RegExp) =>
  p
    .getByRole("button", { name, exact: typeof name === "string" })
    .first()
    .click();
async function preview(
  p: Page,
  text: string,
  quote: string,
  at = "",
  title = "核算坝面检查费",
) {
  await p.route(
    "**/api/assistant",
    (r) => {
      const { keep } = r.request().postDataJSON();
      expect(keep).not.toContain("望桐");
      return r.fulfill({
        json: {
          answer: "只核算检查费。",
          changes: [{ field: "跟进任务", value: title, quote }],
        },
      });
    },
    { times: 1 },
  );
  await click(p, "新增材料");
  const dialog = p.getByRole("dialog");
  await dialog.locator("textarea").fill(text);
  if (at) await dialog.getByPlaceholder("时间（选填）").fill(at);
  await click(p, "DeepSeek 实时分析");
  await p.getByTestId("change-summary").waitFor();
}
const adopt = (p: Page) => click(p, /^(确认|采纳)所选更新$/);
const tasks = (p: Page) => click(p, /^跟进(任务|中心)$/);
const taskGroup = (p: Page) =>
  p
    .locator("main section")
    .filter({ has: p.locator(".task", { hasText: "核算坝面检查费" }) });
const raw =
  "砚湖这次只查坝，周三前把坝面检查费用给我，清理费先空着。望桐桥的报价表周五发我。";
test("采纳后任务组、总览和重载保留本项目的相对期限，未标时不冒用旧日期", async ({
  page: p,
}) => {
  await p.goto("/");
  await preview(p, raw, "把坝面检查费用给我");
  await adopt(p);
  await tasks(p);
  await expect(taskGroup(p)).toContainText("周三前");
  await expect(taskGroup(p)).toContainText("日期待确认");
  await expect(taskGroup(p)).not.toContainText("12 月 25 日");
  await p.reload();
  const row = p.locator(".gridrow", { hasText: "核算坝面检查费" });
  await expect(row).toContainText("周三前");
  await expect(row).not.toContainText("中午前");
  await tasks(p);
  await expect(taskGroup(p)).toContainText("周三前");
});
test("明确消息日期可换算，预览、跳过、撤销和下一次无日期更新互不污染", async ({
  page: p,
}) => {
  await p.goto("/");
  const quote = "周三前把坝面检查费用给我";
  await preview(p, raw, quote, "2026-12-22 10:00");
  const due = p.getByTestId("task-deadline");
  await expect(due).toContainText("12 月 25 日");
  await expect(due).toContainText("12 月 23 日");
  await click(p, "仅保存材料");
  await click(p, "项目总览");
  await expect(
    p.locator(".gridrow", { hasText: "反馈检查费用估算" }),
  ).toContainText("中午前");
  await preview(p, "砚湖，" + quote + "。", quote, "2026-12-22");
  await adopt(p);
  await tasks(p);
  await expect(taskGroup(p)).toContainText("12 月 23 日");
  await expect(taskGroup(p)).not.toContainText("中午前");
  await preview(p, "请核算坝面检查费用。", "核算坝面检查费用");
  await adopt(p);
  await tasks(p);
  await expect(taskGroup(p)).toContainText("12 月 23 日");
  await preview(
    p,
    "请在12月29日下午前给我检查费。",
    "12月29日下午前给我检查费",
  );
  await adopt(p);
  await tasks(p);
  await expect(taskGroup(p)).toContainText("12 月 29 日");
  await click(p, "项目卡");
  p.once("dialog", (d) => d.accept());
  await click(p, "撤销最近更新");
  await tasks(p);
  await expect(taskGroup(p)).toContainText("12 月 23 日");
});
