import { test, expect, type Page } from "@playwright/test";
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });

test("手机首屏等待脚本加载，主按钮启用后第一次点击就能核对", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 375, height: 667 });
  let release!: () => void;
  const scripts = new Promise<void>((resolve) => {
    release = resolve;
  });
  await p.route("**/_next/static/chunks/**/*.js*", async (route) => {
    await scripts;
    await route.continue();
  });
  const start = button(p, "核对并起草");
  try {
    await p.goto("/", { waitUntil: "commit" });
    await expect(start).toBeVisible();
    await expect(start).toBeDisabled();
    await expect(p.getByLabel("首次使用指引")).toBeVisible();
  } finally {
    release();
  }
  await start.click();
  await expect(button(p, "采纳，核对下一项")).toBeInViewport();
});

test("演示首屏只有一个主按钮，内置问题用预置答案且不调用模型", async ({
  page: p,
}) => {
  let calls = 0;
  await p.route("**/api/assistant", (r) => {
    calls++;
    return r.abort();
  });
  await p.goto("/");
  const intro = p.getByLabel("首次使用指引");
  await expect(intro).toContainText("核对并起草");
  await expect(intro.getByRole("button", { name: "跟着示例练习" })).toHaveCount(
    0,
  );
  await expect(intro.locator("button.primary")).toHaveCount(0);
  await p.getByRole("button", { name: /为什么不能报 16 万/ }).click();
  const aside = p.locator("aside");
  await expect(aside).toContainText("预置答案 · 不计费");
  await expect(aside.locator("[data-kind=原话]")).toContainText("没听过十六万");
  await expect(p.getByLabel("询问当前项目")).toHaveAttribute(
    "placeholder",
    /计费/,
  );
  expect(calls).toBe(0);
});

test("计费按钮带标记且不是主按钮，免费示例为主按钮", async ({ page: p }) => {
  await p.goto("/");
  await button(p, "跳过").click();
  await p.getByRole("button", { name: "新增材料" }).click();
  const dialog = p.getByRole("dialog");
  const live = dialog.getByRole("button", { name: "DeepSeek 实时分析" });
  await expect(live.locator(".bill-tag")).toHaveText("计费");
  await expect(dialog.getByTestId("analyze-mode")).toContainText("计费");
  await button(p, "填入模拟消息").click();
  await expect(
    dialog.getByRole("button", { name: "预览示例变更" }).locator(".bill-tag"),
  ).toHaveCount(0);
});

test("发送前检查只给摘要，正文下方定位问题句；改动丢失期限时提醒；复制前可自测", async ({
  page: p,
}) => {
  await p.goto("/");
  await button(p, "跳过").click();
  await button(p, "跟进文案").click();
  const box = p.locator("main textarea").first();
  await box.fill((await box.inputValue()) + "水深16米。");
  await expect(p.getByTestId("check-summary")).toContainText("需修改 1 处");
  await expect(p.locator("main")).toContainText("问题句");
  await box.fill((await box.inputValue()).replace("周四", ""));
  await expect(p.getByTestId("lost-details")).toContainText("期限“周四”");
  await p.getByTestId("self-check").locator("summary").click();
  await expect(p.getByTestId("self-check")).toContainText("已答对 0 / 4");
});

test("我的项目保存材料后提示下一步", async ({ page: p }) => {
  await p.goto("/#projects");
  await p.getByLabel("新项目名称").fill("下一步提示");
  await button(p, "创建项目").click();
  await button(p, "拜访材料").click();
  await button(p, "粘贴文字").click();
  await p.getByLabel("材料名称").fill("电话");
  await p.getByLabel("材料正文").fill("客户说周五前给报价。");
  await button(p, "仅保存材料").click();
  const next = p.getByRole("status").filter({ hasText: "下一步" });
  await expect(next).toContainText("已保存 1 份材料");
  await next.getByRole("button", { name: "手动添加任务" }).click();
  await expect(p.locator(".studio")).toContainText("跟进任务");
});

test("可跳到主要内容", async ({ page: p }) => {
  await p.goto("/");
  await p.keyboard.press("Tab");
  await expect(p.getByRole("link", { name: "跳到主要内容" })).toBeFocused();
});
