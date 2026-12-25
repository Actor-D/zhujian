import { expect, test, type Page } from "@playwright/test";
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
test("首次提示可以跳过，跨页面记住，随时重看", async ({ page: p }) => {
  await p.goto("/");
  await button(p, "跳过").click();
  await p.reload();
  await expect(button(p, "使用教程")).toBeVisible();
  await expect(button(p, "跳过")).toHaveCount(0);
  await button(p, "我的项目").click();
  await expect(p.getByLabel("新项目名称")).toBeVisible();
  await expect(button(p, "跳过")).toHaveCount(0);
  await button(p, "使用教程").click();
  await button(p, "开始创建项目").click();
  await expect(p.getByLabel("新项目名称")).toBeFocused();
});
test("从完整版进入，逐章阅读与风险练习不调用模型", async ({ page: p }) => {
  let calls = 0;
  await p.route("**/api/assistant", (r) => {
    calls++;
    return r.abort();
  });
  await p.goto("/#projects");
  await p.getByLabel("新项目名称").waitFor();
  await button(p, "查看新手教程").click();
  const dialog = p.getByRole("dialog");
  await expect(dialog).toContainText("选择一次练习");
  await expect(dialog).toContainText("入门 2 / 2");
  await button(p, "上一步").click();
  await expect(dialog).toContainText("入门 1 / 2");
  await button(p, "下一步").click();
  await button(p, "完成入门").click();
  await expect(dialog).toHaveCount(0);
  await expect(button(p, "使用教程")).toBeFocused();
  // 其余章节作为常见问题，从目录打开；风险练习为多题
  await button(p, "使用教程").click();
  await dialog.getByRole("button", { name: "风险与费用", exact: true }).click();
  await expect(dialog.locator(".tour-top")).toContainText("常见问题");
  await dialog.getByText("预算已确认，周四交货。").click();
  await expect(dialog).toContainText("再看看原话");
  await dialog.getByText(/收到，周四前/).click();
  await expect(dialog).toContainText("判断正确");
  await dialog.getByText("费用待现场确认后，检查和清理分开报给您。").click();
  await expect(dialog).toContainText("已答对 2 / 4");
  await button(p, "关闭").click();
  await expect(dialog).toHaveCount(0);
  await expect(button(p, "使用教程")).toBeFocused();
  expect(calls).toBe(0);
});
test("教程定位到当前模块，未保存内容受保护", async ({ page: p }) => {
  await p.goto("/#projects");
  await p.getByLabel("新项目名称").fill("上手练习");
  await button(p, "创建项目").click();
  await button(p, "编辑项目卡").waitFor();
  await button(p, "使用教程").click();
  const dialog = p.getByRole("dialog");
  await expect(dialog).toContainText("编辑项目卡");
  await dialog.getByRole("button", { name: "拜访材料", exact: true }).click();
  await button(p, "前往拜访材料").click();
  await button(p, "粘贴文字").click();
  await p.getByLabel("材料正文").fill("待核对文本");
  await button(p, "使用教程").click();
  await expect(dialog).toContainText("逐份校对");
  await dialog.getByRole("button", { name: "全项目分析", exact: true }).click();
  p.once("dialog", (d) => d.dismiss());
  await button(p, "前往全项目分析").click();
  await expect(dialog).toBeVisible();
  await p.keyboard.press("Escape");
  await expect(p.getByLabel("材料正文")).toHaveValue("待核对文本");
});
test("窄屏教程目录与操作区不会溢出", async ({ page: p }) => {
  await p.setViewportSize({ width: 320, height: 660 });
  await p.goto("/");
  await button(p, "查看新手教程").click();
  const dialog = p.getByRole("dialog");
  for (const name of [
    "砚湖演示",
    "我的项目",
    "拜访材料",
    "全项目分析",
    "跟进任务",
    "跟进文案",
    "风险与费用",
    "版本与保存",
  ]) {
    await dialog.getByRole("button", { name, exact: true }).click();
    expect(
      await dialog.evaluate((d) =>
        [d, ...d.querySelectorAll(".tour-index,.tour-body,.tour-bottom")].every(
          (el) => el.scrollWidth <= el.clientWidth + 1,
        ),
      ),
    ).toBe(true);
  }
});
