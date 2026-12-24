import { test, expect, type Page } from "@playwright/test";
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
test("两次新增任务均保留各自原话，重复输入不会写入", async ({ page: p }) => {
  await p.route("**/api/assistant", (r) => {
    const { text } = r.request().postDataJSON();
    return r.fulfill({
      json: {
        answer: "核对",
        refs: [],
        changes: [{ field: "跟进任务", value: "跟进" + text, quote: text }],
      },
    });
  });
  for (const text of ["确认点位", "预约查阅"]) {
    await button(p, "新增材料").click();
    await p.locator("[role=dialog] textarea").fill(text);
    await button(p, "DeepSeek 实时分析").click();
    await button(p, "确认更新").click();
  }
  await button(p, "跟进中心").click();
  await p.getByText("跟进确认点位").click();
  await expect(p.locator("aside")).toContainText("确认点位");
  await p.getByText("跟进预约查阅").click();
  await expect(p.locator("aside")).toContainText("预约查阅");
  await button(p, "新增材料").click();
  await p.locator("[role=dialog] textarea").fill("预约查阅");
  await button(p, "DeepSeek 实时分析").click();
  await expect(p.getByText("该消息已在项目材料中")).toBeVisible();
});
const shot = async (page: Page, name: string) => {
  if (process.env.REVIEW_SHOTS)
    await page.screenshot({
      caret: "initial",
      path: ".taste-skill/" + name + ".png",
    });
};
test.beforeEach(async ({ page }) => {
  page.on("pageerror", (error) => {
    throw error;
  });
  await page.goto("/");
  await expect(button(page, "核对并起草")).toBeVisible();
});
test("核对两处原文、检查对外风险、隔离草稿和复制", async ({
  page: p,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await shot(p, "home");
  await button(p, "核对并起草").click();
  await expect(p.locator("#photos")).toBeVisible();
  await shot(p, "review");
  await button(p, "采纳，核对下一项").click();
  await expect(p.locator("#clear")).toBeVisible();
  await button(p, "采纳并起草").click();
  await shot(p, "draft");
  await button(p, "复制微信").click();
  await expect(p.getByText("已复制，尚未发送")).toBeVisible();
  expect(await p.evaluate(() => navigator.clipboard.readText())).toContain(
    "现场查阅",
  );
  const part = p.getByLabel("草稿段落 1");
  await part.fill("水深16米，16万包清干净");
  await expect(button(p, "复制微信")).toBeDisabled();
  await p.getByLabel("收件人").selectOption("1");
  await expect(part).toHaveValue(/贺工/);
  await p.reload();
  await button(p, "沟通助手").click();
  await expect(part).toHaveValue(/16万/);
});
test("只采纳两项，查看任务依据、撤销与重置", async ({ page: p }) => {
  await button(p, "新增材料").click();
  await button(p, "填入模拟消息").click();
  await button(p, "预览示例变更").click();
  await shot(p, "changes");
  await button(p, "确认更新").click();
  await expect(p.getByText("暂缓清理", { exact: true })).toBeVisible();
  await button(p, "跟进中心").click();
  await expect(p.getByText("优先核算检查费", { exact: false })).toBeVisible();
  await expect(p.locator("aside")).toContainText("17:32");
  await shot(p, "tasks");
  await button(p, "项目卡").click();
  p.once("dialog", (d) => d.accept());
  await button(p, "撤销最近更新").click();
  await expect(p.getByText("分项估价", { exact: true })).toBeVisible();
  await p.locator(".profile").click();
  await button(p, "重置体验").click();
  await button(p, "确认重置").click();
  await expect(button(p, "核对并起草")).toBeVisible();
});
test("手机核对路径和窄屏横向溢出", async ({ page: p }) => {
  await p.setViewportSize({ width: 390, height: 844 });
  await shot(p, "mobile");
  await button(p, "核对并起草").click();
  await button(p, "核对依据").click();
  await button(p, "采纳，核对下一项").click();
  await button(p, "核对依据").click();
  await button(p, "采纳并起草").click();
  await shot(p, "mobile-draft");
  for (const width of [360, 768, 1100]) {
    await p.setViewportSize({ width, height: 800 });
    for (const name of [
      "项目总览",
      "沟通助手",
      "跟进中心",
      "项目卡",
      "拜访复盘",
    ]) {
      if (width < 741) await button(p, "切换导航").click();
      await button(p, name).click();
      expect(
        await p
          .locator("main")
          .evaluate((el) => el.scrollWidth - el.clientWidth),
        width + " / " + name,
      ).toBeLessThan(2);
    }
  }
});
test("离线失败保留新增材料，不伪造分析", async ({ page: p }) => {
  await p.route("**/api/assistant", (r) =>
    r.fulfill({ status: 503, json: { error: "暂不可用" } }),
  );
  await button(p, "新增材料").click();
  let input = p.locator("[role=dialog] textarea");
  await input.fill("新的材料");
  await button(p, "DeepSeek 实时分析").click();
  await expect(input).toHaveValue("新的材料");
  await expect(p.getByText("暂不可用")).toBeVisible();
});
