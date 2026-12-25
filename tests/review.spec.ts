import { test, expect, type Page } from "@playwright/test";

const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(button(page, "核对并起草")).toBeVisible();
});

test("先勾选再改成承诺不能更新，恢复安全内容可采纳", async ({ page: p }) => {
  await button(p, "新增材料").click();
  await button(p, "填入模拟消息").click();
  await button(p, "预览示例变更").click();
  await p.getByRole("checkbox", { name: "沟通草稿" }).check();
  const draft = p.getByLabel("编辑沟通草稿");
  const accept = button(p, "采纳所选更新");
  await draft.fill("贺工，我们已核实可以保证清理干净。");
  await expect(accept).toBeDisabled();
  await draft.fill("贺工，检查费单独核算，清理暂缓。");
  await accept.click();
  await button(p, "跟进文案").click();
  await p.getByLabel("收件人").selectOption("1");
  await expect(p.getByLabel("草稿段落 1")).toHaveValue(
    "贺工，检查费单独核算，清理暂缓。",
  );
});

test("人工归属始终可改，切换模拟和实时示例清空旧归属", async ({ page: p }) => {
  await button(p, "新增材料").click();
  const input = p.getByRole("dialog").locator("textarea");
  const split = p.getByTestId("split-preview");
  for (const name of ["试一条实时消息", "填入模拟消息"]) {
    await input.fill("砚湖周五查坝，望桐下周再说。");
    await p.getByLabel("片段归属 2").selectOption("current");
    await expect(split).toBeVisible();
    await p.getByLabel("片段归属 1").selectOption("other");
    await button(p, name).click();
    await expect(split).toHaveCount(0);
  }
  await button(p, "预览示例变更").click();
  await expect(p.getByTestId("excluded")).toHaveCount(0);
  await expect(p.getByTestId("change-summary")).toContainText("共 3 项建议");
});

test("20 条中文长材料后的短问答不会超限，并说明省略范围", async ({
  page: p,
}) => {
  await p.addInitScript(() =>
    localStorage.setItem(
      "qianhang.ct26114.v2",
      JSON.stringify({
        version: 3,
        added: Array.from({ length: 20 }, (_, i) => ({
          id: "added-" + i,
          tab: 4,
          who: "贺旭",
          at: "18:00",
          text: "砚湖".repeat(399) + i,
          status: "仅保存材料",
        })),
      }),
    ),
  );
  await p.reload();
  let bytes = 0;
  await p.route("**/api/assistant", (r) => {
    bytes = r.request().postDataBuffer()!.length;
    return r.fulfill({ json: { answer: "查阅", refs: [], changes: [] } });
  });
  await p.getByLabel("询问当前项目").fill("旧片怎么查？");
  await button(p, "提问").click();
  await expect(p.locator("aside")).toContainText("未纳入本次分析");
  expect(bytes).toBeGreaterThan(0);
  expect(bytes).toBeLessThanOrEqual(48000);
});

for (const width of [1440, 375]) {
  test("教程可跳过、重看并跳到旧照核对 " + width, async ({ page: p }) => {
    await p.setViewportSize({ width, height: 812 });
    const guide = button(p, "使用教程");
    await guide.click();
    const dialog = p.getByRole("dialog");
    await expect(dialog).toContainText("销售林可");
    await dialog.getByText("下一步怎样跟进新消息？").click();
    await expect(dialog).toContainText("贺工");
    expect(
      await dialog.evaluate((d) => d.scrollWidth <= d.clientWidth + 1),
    ).toBeTruthy();
    await p.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await guide.click();
    await button(p, "从旧照核对开始").click();
    await expect(p.getByRole("heading", { name: "拜访材料" })).toBeVisible();
    await expect(p.locator("main")).toContainText("整套不能往外发");
  });
}
