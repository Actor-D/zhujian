import { test, expect } from "@playwright/test";
test("尚未启用语义复核时，本地检查也能阻止预算和开课误发", async ({
  page: p,
}) => {
  let calls = 0;
  await p.route("**/api/assistant", (r) => {
    calls++;
    return r.abort();
  });
  const button = (name: string) => p.getByRole("button", { name, exact: true });
  await p.goto("/#projects");
  await p.getByLabel("新项目名称").fill("培训复核");
  await button("创建项目").click();
  await button("拜访材料").click();
  await button("粘贴文字").click();
  await p
    .getByLabel("材料正文")
    .fill("宋主管：周五前给我一份培训计划。开课日期另约，预算还未审批。");
  await button("仅保存材料").click();
  await expect(p.getByLabel("材料正文")).toHaveCount(0);
  await button("跟进文案").click();
  const body = p.getByLabel("当前正文");
  await body.fill("预算已经审批通过，周五一定开课。");
  await expect(button("复制正文")).toBeDisabled();
  await expect(p.locator(".studio-sheet .warn:not(.review)")).toHaveCount(2);
  await body.fill("周五前给您培训计划，开课日期另约。");
  await expect(button("复制正文")).toBeEnabled();
  expect(calls).toBe(0);
});
