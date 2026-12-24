import { test, expect, type Page } from "@playwright/test";
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
const create = async (p: Page, name: string) => {
  await p.getByLabel("新项目名称").fill(name);
  await button(p, "创建项目").click();
  await expect(p.getByRole("heading", { name, exact: true })).toBeVisible();
};
test.beforeEach(async ({ page: p }) => {
  p.on("pageerror", (e) => {
    throw e;
  });
  await p.goto("/");
  await button(p, "我的项目").click();
});
test("批量材料、全量分析、人审、成稿与项目隔离", async ({ page: p }) => {
  let overview = 0;
  await p.route("**/api/assistant", async (route) => {
    const { mode, materials, card } = route.request().postDataJSON();
    expect(card.name).toBe("冷链仓储");
    const refs = [{ id: materials[0].id, quote: "三号仓" }];
    if (mode === "overview") {
      overview++;
      expect(materials.length).toBe(overview === 1 ? 2 : 3);
      return route.fulfill({
        json: {
          summary: "需求核对中",
          fields: [
            { key: "needs", value: "安装温度传感器", refs },
            { key: "client", value: "未采纳的客户名称", refs },
          ],
          tasks: [
            {
              title: "提交对比",
              owner: "销售",
              due: "待确认",
              done: false,
              refs,
            },
          ],
          risks: [{ text: "预算未定", refs }],
          ids: materials.map((s: { id: string }) => s.id),
          time: new Date().toISOString(),
          rejected: 0,
        },
      });
    }
    if (mode === "compose")
      return route.fulfill({
        json: { text: "周经理，请确认三号仓点位。", refs, issues: [] },
      });
    return route.fulfill({
      json: {
        issues: [
          {
            level: "block",
            phrase: "已批复",
            reason: "预算待核",
            suggestion: "删除断言",
          },
        ],
      },
    });
  });
  await create(p, "冷链仓储");
  await button(p, "编辑项目卡").click();
  await p.getByLabel("客户单位").fill("澄湾物流");
  await button(p, "保存项目卡").click();
  await expect(p.getByText("澄湾物流", { exact: true })).toBeVisible();
  await button(p, "导入拜访材料").click();
  await p.getByLabel("批量选择文件").setInputFiles(
    ["txt", "md"].map((ext, i) => ({
      name: "消息." + ext,
      mimeType: "text/plain",
      buffer: Buffer.from(i ? "预算未批" : "周经理：三号仓加装温度传感器"),
    })),
  );
  await button(p, "保存并重新分析").click();
  await p.getByRole("checkbox", { name: "客户需求" }).check();
  await p.getByRole("checkbox", { name: "提交对比" }).check();
  await p.locator(".studio-cite summary").first().click();
  await expect(p.locator(".studio-cite mark").first()).toHaveText("三号仓");
  await button(p, "采纳所选 2 项").click();
  await expect(p.locator(".studio-sheet")).toContainText("澄湾物流");
  await expect(p.locator(".studio-sheet")).toContainText("安装温度传感器");
  await button(p, "跟进任务").click();
  const task = p.getByRole("checkbox", { name: "提交对比" });
  await task.click();
  await expect(task).toBeChecked();
  await expect(p.locator(".studio-sheet")).toContainText("已完成 1 / 1");
  await button(p, "跟进文案").click();
  await button(p, "AI 生成文案").click();
  await button(p, "采用并保存").click();
  await expect(p.getByLabel("当前正文")).toHaveValue(/周经理/);
  await p.getByLabel("沟通对象").selectOption({ label: "公司领导" });
  await expect(p.getByLabel("当前正文")).toHaveValue("");
  await p.getByLabel("沟通对象").selectOption({ label: "业主 / 客户" });
  await p.getByLabel("当前正文").fill("预算已批复");
  await button(p, "AI 风险复核").click();
  await expect(p.getByText(/预算待核/)).toBeVisible();
  await expect(button(p, "复制正文")).toBeDisabled();
  await p.getByLabel("当前正文").fill("周经理，请确认三号仓点位。");
  await button(p, "拜访材料").click();
  await button(p, "粘贴文字").click();
  await p.getByLabel("材料正文").fill("数量已变更");
  await button(p, "保存并重新分析").click();
  await expect(p.locator(".studio-result")).toContainText("分析了 3 份材料");
  await button(p, "我的项目").click();
  await create(p, "第二个项目");
  await expect(p.locator(".studio")).not.toContainText("澄湾物流");
  await expect(p).toHaveURL(/#projects$/);
  await p.reload();
  await p.getByRole("button", { name: /冷链仓储/ }).click();
  await expect(p.locator(".studio-sheet")).toContainText("澄湾物流");
  await button(p, "跟进文案").click();
  await expect(p.getByLabel("当前正文")).toHaveValue(/周经理/);
});
test("移动端副本、服务异常后保留原文、返回演示", async ({ page: p }) => {
  await p.setViewportSize({ width: 375, height: 812 });
  await p.route("**/api/assistant", (r) =>
    r.fulfill({ status: 502, json: { error: "模拟服务异常" } }),
  );
  await p.getByRole("button", { name: /用砚湖材料创建练习副本/ }).click();
  await button(p, "全项目分析").click();
  await button(p, "分析全部材料").click();
  await expect(p.locator(".studio").getByRole("alert")).toContainText(
    "模拟服务异常",
  );
  await button(p, "拜访材料").click();
  await expect(p.locator(".studio-sheet details").first()).toBeVisible();
  for (const name of [
    "项目卡",
    "全项目分析",
    "跟进任务",
    "跟进文案",
    "版本记录",
  ]) {
    await button(p, name).click();
    expect(
      await p
        .locator(".studio")
        .evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThan(2);
  }
  await button(p, "我的项目").click();
  await button(p, "返回砚湖演示").click();
  await expect(button(p, "核对并起草")).toBeVisible();
});
