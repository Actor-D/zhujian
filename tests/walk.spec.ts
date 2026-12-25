import { test, expect, type Page } from "@playwright/test";
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
test("跨行业七步免费实操可暂停、刷新、查证、选择采纳和保存手写草稿", async ({
  page: p,
}) => {
  let calls = 0;
  await p.route("**/api/assistant", (r) => {
    calls++;
    return r.abort();
  });
  // 演示首页只保留“核对并起草”一个主按钮，示例练习从我的项目进入
  await p.goto("/#projects");
  const click = (s: string) => button(p, s).click();
  const coach = p.getByLabel("实操引导");
  await click("跟着示例练习");
  await expect(coach).toContainText("1 / 7");
  await p.getByLabel("新项目名称").fill("虚构练习");
  await click("创建项目");
  await expect(coach).toContainText("2 / 7");
  await click("编辑项目卡");
  await p.getByLabel("商务阶段").fill("初次沟通");
  await click("保存项目卡");
  await expect(coach).toContainText("3 / 7");
  await click("暂停");
  await p.reload();
  await click("继续实操");
  await click("软件服务示例");
  await expect(p.getByLabel("材料正文")).toHaveValue(/排班/);
  await click("仅保存材料");
  await expect(coach).toContainText("4 / 7");
  await click("载入练习报告");
  await expect(coach).toContainText("5 / 7");
  await p.locator(".studio-cite summary").first().click();
  await expect(p.locator(".studio-cite mark").first()).toBeVisible();
  await p.getByRole("checkbox", { name: /脱敏数据演示/ }).check();
  await click("采纳所选 1 项");
  await expect(coach).toContainText("6 / 7");
  await click("下一步");
  await expect(coach).toContainText("7 / 7");
  await p
    .getByLabel(/当前正文/)
    .fill("您好，我先整理演示安排，具体时间再向您确认。");
  await click("保存草稿");
  await expect(coach).toHaveCount(0);
  await expect(p.getByText(/实操完成/)).toBeVisible();
  await click("项目卡");
  await expect(p.locator(".studio dd").nth(4)).toHaveText("尚未记录");
  expect(calls).toBe(0);
});
test("移动端用自己的材料，跳步保护未保存内容，退出后可重开", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 320, height: 640 });
  await p.goto("/#projects");
  const click = (s: string) => button(p, s).click();
  await p.getByLabel("新项目名称").waitFor();
  await click("用自己的材料");
  await p.getByLabel("新项目名称").fill("新客户");
  await click("创建项目");
  await click("下一步");
  await click("粘贴文字");
  await p.getByLabel("材料正文").fill("周五再沟通");
  await expect(p.getByText(/可再核对/)).toBeVisible();
  p.once("dialog", (d) => d.dismiss());
  await click("上一步");
  await expect(p.getByLabel("材料正文")).toHaveValue("周五再沟通");
  expect(
    await p
      .locator(".studio")
      .evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBeLessThanOrEqual(1);
  await click("退出实操");
  await click("仅保存材料");
  await click("使用教程");
  await p.getByLabel("搜索帮助").fill("录音 PDF");
  await p.getByRole("button", { name: /拜访材料.*把一次/ }).click();
  await expect(p.getByRole("dialog")).toContainText("逐份校对");
  await click("返回入门");
  await click("跟着示例练习");
  await expect(p.getByLabel("实操引导")).toContainText("1 / 7");
});
test("AI 使用咨询须主动提交且不携带当前项目，可回到引用章节", async ({
  page: p,
}) => {
  const payloads: unknown[] = [];
  await p.route("**/api/assistant", (r) => {
    payloads.push(r.request().postDataJSON());
    return r.fulfill({
      json: {
        answer: "点仅保存材料。",
        chapter: "拜访材料",
        quote: "「仅保存材料」不调用模型。",
      },
    });
  });
  await p.goto("/#projects");
  await p.getByLabel("新项目名称").fill("不可外传的名称");
  await button(p, "创建项目").click();
  await button(p, "编辑项目卡").waitFor();
  await button(p, "使用教程").click();
  await p
    .getByText(/AI 使用咨询/)
    .first()
    .click();
  await p.getByLabel("产品使用问题").fill("如何免费保存？");
  expect(payloads).toEqual([]);
  await button(p, "提交咨询").click();
  await button(p, "阅读「拜访材料」").click();
  expect(payloads).toEqual([{ mode: "help", question: "如何免费保存？" }]);
  await expect(p.getByRole("dialog")).toContainText("逐份校对");
});
test("使用自有材料时只在确认分析后提交，保护未采纳选择和跨项目进度", async ({
  page: p,
}) => {
  let calls = 0;
  await p.route("**/api/assistant", (r) => {
    const { mode, materials } = r.request().postDataJSON();
    expect(mode).toBe("overview");
    calls++;
    return r.fulfill({
      json: {
        summary: "原话待核",
        time: new Date().toISOString(),
        ids: [materials[0].id],
        fields: [
          {
            key: "needs",
            value: "远程培训",
            refs: [{ id: materials[0].id, quote: "需要远程培训" }],
          },
        ],
        risks: [],
        tasks: [],
        rejected: 0,
      },
    });
  });
  const click = (name: string) => button(p, name).click();
  await p.goto("/");
  await click("用自己的材料");
  await p.getByLabel("新项目名称").fill("项目甲");
  await click("创建项目");
  await click("下一步");
  await click("粘贴文字");
  await p.getByLabel("材料正文").fill("赵主管：需要远程培训。");
  expect(calls).toBe(0);
  await click("保存并重新分析");
  const coach = p.getByLabel("实操引导");
  await expect(coach).toContainText("5 / 7");
  expect(calls).toBe(1);
  await p.getByRole("checkbox", { name: "客户需求" }).check();
  p.once("dialog", (d) => d.dismiss());
  await click("下一步");
  await expect(button(p, "采纳所选 1 项")).toBeVisible();
  await click("采纳所选 1 项");
  await expect(coach).toContainText("6 / 7");
  await click("暂停");
  await click("我的项目");
  await p.getByLabel("新项目名称").fill("项目乙");
  await click("创建项目");
  await expect(p.getByRole("heading", { name: "项目乙" })).toBeVisible();
  await expect(coach).toContainText("项目甲");
  await click("继续实操");
  await expect(p.getByRole("heading", { name: "项目甲" })).toBeVisible();
  await expect(coach).toContainText("6 / 7");
  expect(calls).toBe(1);
});
