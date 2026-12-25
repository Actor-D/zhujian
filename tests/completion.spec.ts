import { test, expect } from "@playwright/test";
test("无关的已完成事项不放行手写稿、AI 审核或候选稿，改成计划后可复制", async ({
  page: p,
}) => {
  const btn = (name: string) => p.getByRole("button", { name, exact: true });
  const click = (name: string) => btn(name).click();
  const unsafe = "宋主管，培训课件已经准备好。";
  const source = "我们已经准备好会议室。";
  await p.route("**/api/assistant", (r) => {
    const { mode, materials } = r.request().postDataJSON();
    return r.fulfill({
      json:
        mode === "audit"
          ? { issues: [] }
          : {
              issues: [],
              text: unsafe,
              refs: [{ id: materials[0].id, quote: source }],
            },
    });
  });
  await p.goto("/#projects");
  await p.getByLabel("新项目名称").fill("培训复测");
  await click("创建项目");
  await click("拜访材料");
  await click("粘贴文字");
  await p.getByLabel("材料正文").fill(source);
  await click("仅保存材料");
  await expect(p.getByLabel("材料正文")).toHaveCount(0);
  await click("跟进文案");
  const draft = p.getByLabel("当前正文");
  await draft.fill(unsafe);
  await expect(btn("复制正文")).toBeDisabled();
  await click("AI 风险复核");
  await expect(p.getByText(/已完成 AI 复核/)).toBeVisible();
  await expect(btn("复制正文")).toBeDisabled();
  await draft.fill("宋主管，培训课件将在会前准备好。");
  await expect(btn("复制正文")).toBeEnabled();
  await click("按要求重新生成");
  await expect(btn("采用并保存")).toBeDisabled();
  await click("保留当前正文");
  await expect(draft).toHaveValue(/将在会前/);
});
