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
    await button(p, "采纳所选更新").click();
  }
  await button(p, "跟进任务").click();
  await p.getByText("跟进确认点位").click();
  await expect(p.locator("aside")).toContainText("确认点位");
  await p.getByText("跟进预约查阅").click();
  await expect(p.locator("aside")).toContainText("预约查阅");
  await button(p, "新增材料").click();
  await p.locator("[role=dialog] textarea").fill("预约查阅");
  await expect(p.getByText("这条消息已在项目材料中")).toBeVisible();
  await expect(button(p, "DeepSeek 实时分析")).toBeDisabled();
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
  await button(p, "复制正文").click();
  await expect(p.getByText("已复制，尚未发送")).toBeVisible();
  expect(await p.evaluate(() => navigator.clipboard.readText())).toContain(
    "现场查阅",
  );
  const part = p.getByLabel("草稿段落 1");
  await part.fill("水深16米，16万包清干净");
  await expect(button(p, "复制正文")).toBeDisabled();
  await p.getByLabel("收件人").selectOption("1");
  await expect(part).toHaveValue(/贺工/);
  await p.reload();
  await button(p, "跟进文案").click();
  await expect(part).toHaveValue(/16万/);
});
test("只采纳两项，查看任务依据、撤销与重置", async ({ page: p }) => {
  await button(p, "新增材料").click();
  await button(p, "填入模拟消息").click();
  await button(p, "预览示例变更").click();
  await shot(p, "changes");
  await button(p, "采纳所选更新").click();
  await expect(p.getByText("暂缓清理", { exact: true })).toBeVisible();
  await button(p, "跟进任务").click();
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
  await expect(button(p, "采纳，核对下一项")).toBeInViewport();
  // 采纳第一项后抽屉保持打开，直接核对下一项
  await button(p, "采纳，核对下一项").click();
  await button(p, "采纳并起草").click();
  await shot(p, "mobile-draft");
  const last = p.getByLabel("草稿段落 7");
  await last.fill(
    (await last.inputValue()).replace(
      "进水口先看清情况，再单独评估能否清理。",
      "",
    ),
  );
  await expect(p.locator("main .foot")).toContainText("清理先看清再评估");
  for (const width of [360, 768, 1100]) {
    await p.setViewportSize({ width, height: 800 });
    for (const name of [
      "项目总览",
      "跟进文案",
      "跟进任务",
      "项目卡",
      "拜访材料",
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
test("QH-01~03 业主与代理收件人下，风险句禁用复制，正常句可复制", async ({
  page: p,
}) => {
  await button(p, "跟进文案").first().click();
  const copy = p.getByRole("button", { name: /复制正文/ });
  const cases: [string, boolean][] = [
    ["进水口那团东西我们这趟就帮您弄走。", false],
    ["进水口那团东西我们这趟不会帮您弄走。", true],
    ["坝面检查和进水口打捞这次都由我们负责。", false],
    ["进水口打捞这次由我们负责评估可行性。", true],
    ["进水口打捞这次是否由我们负责？", true],
    ["这次检查和清理我们到现场一并处理。", false],
    ["维修框架已经确认覆盖本次检查。", false],
    ["进水口的杂物，我们顺手就处理了。", false],
    ["请核实维修框架是否覆盖本次检查。", true],
    ["清理能否一并处理，需现场评估。", true],
    ["维修框架已定。", false],
    ["维修框架还没定。", true],
    ["清理这块包在我身上，保证搞定。", false],
    ["我们已准备两种选型对比，请查收附件。", false],
    ["资料清单昨天已发到您的邮箱。", false],
    ["资料清单确认后再发给您。", true],
    ["费用三千块左右。", false],
    ["报价包括清理进水口杂物。", false],
    ["请确认水深。我们保证清理干净。", false],
    ["我们可以先看清情况，再评估能否清理。", true],
    ["到时我们一块去资料室。", true],
    ["请确认是否可以清理干净？", true],
  ];
  for (const [target, label] of [
    [0, "草稿段落 3"],
    [1, "草稿段落 1"],
  ] as const) {
    await p.getByLabel("收件人").selectOption(String(target));
    const box = p.getByLabel(label);
    const original = await box.inputValue();
    for (const [text, ok] of cases) {
      await box.fill(text);
      if (ok) await expect(copy).toBeEnabled();
      else {
        await expect(copy).toBeDisabled();
        await expect(p.getByText("未命中已知风险规则")).toHaveCount(0);
        await expect(p.locator("main .warn").first()).toContainText("问题句");
      }
    }
    await box.fill("请确认水深。我们保证清理干净。");
    await expect(p.locator("main .warn")).toHaveCount(1);
    await expect(p.locator("main .warn")).toContainText("“我们保证清理干净。”");
    await expect(p.locator("main .warn")).not.toContainText("请确认水深");
    await box.fill("对方说“维修框架已经确认覆盖本次检查。”");
    await expect(p.getByTestId("check-summary")).toContainText("请复核");
    await expect(p.getByText("未命中已知风险规则")).toHaveCount(0);
    await box.fill(original);
    await expect(copy).toBeEnabled();
    await expect(p.getByText("未命中已知风险规则")).toBeVisible();
  }
});
test("QH-04 四种选项组合的预览列出全部增删，成稿与预览一致", async ({
  page: p,
}) => {
  const preview = p.getByTestId("choice-preview");
  for (const photo of ["到资料室查阅", "先确认可提供范围"])
    for (const clear of ["先观察，再评估工具", "暂缓，留作内部跟进"]) {
      await button(p, "项目总览").first().click();
      await p.locator("aside").getByText("邱主任 · 微信 17:18").click();
      await p.getByLabel(photo).check();
      await button(p, "采纳，核对下一项").click();
      await p.getByLabel(clear).check();
      const added = (
        await preview.locator("p:not(.line-through)").allInnerTexts()
      ).map((x) => x.replace(/^\+\s*/, ""));
      const removed = (
        await preview.locator("p.line-through").allInnerTexts()
      ).map((x) => x.replace(/^−\s*/, ""));
      if (clear.startsWith("暂缓"))
        expect(removed).toContain("进水口先看清情况，再单独评估能否清理。");
      await button(p, "采纳并起草").click();
      if (await p.getByRole("dialog").isVisible())
        await button(p, "采用新稿").click();
      const text = (
        await p
          .locator(".paper textarea")
          .evaluateAll((els) =>
            els.map((e) => (e as HTMLTextAreaElement).value),
          )
      ).join("\n");
      for (const s of added) expect(text).toContain(s);
      for (const s of removed) expect(text).not.toContain(s);
    }
});
test("QH-05 实时示例轮换，重复内容不再调用模型并可查看已有记录", async ({
  page: p,
}) => {
  let calls = 0;
  await p.route("**/api/assistant", (r) => {
    calls++;
    const { text } = r.request().postDataJSON();
    return r.fulfill({
      json: {
        answer: "核对",
        refs: [],
        changes: [
          { field: "跟进任务", value: "已记录", quote: text.slice(0, 6) },
        ],
      },
    });
  });
  const dialog = p.getByRole("dialog");
  await button(p, "新增材料").click();
  await button(p, "试一条实时消息").click();
  const first = await dialog.locator("textarea").inputValue();
  await expect(dialog.getByTestId("analyze-mode")).toContainText("实时调用");
  await button(p, "换一条示例").click();
  expect(await dialog.locator("textarea").inputValue()).not.toBe(first);
  await expect(dialog.getByLabel("消息来源")).toHaveValue("吕师傅");
  await button(p, "填入模拟消息").click();
  await expect(dialog.getByTestId("analyze-mode")).toContainText("预生成");
  await button(p, "试一条实时消息").click();
  await button(p, "DeepSeek 实时分析").click();
  await button(p, "采纳所选更新").click();
  expect(calls).toBe(1);
  await button(p, "用自己写的消息再试一次").click();
  await button(p, "试一条实时消息").click();
  expect(await dialog.locator("textarea").inputValue()).not.toBe(first);
  await dialog.getByLabel("消息来源").selectOption("邱主任");
  await dialog.locator("textarea").fill(first);
  await expect(dialog.getByTestId("analyze-mode")).toContainText(
    "已在项目材料中",
  );
  await expect(button(p, "DeepSeek 实时分析")).toBeDisabled();
  await button(p, "查看已有记录").click();
  await expect(p.getByText("变更记录")).toBeVisible();
  expect(calls).toBe(1);
});
