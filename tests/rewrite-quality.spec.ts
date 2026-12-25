import { test, expect } from "@playwright/test";
test("精简建议按实际字数反馈，丢失业务条件时不可一键替换", async ({
  page: p,
}) => {
  const input =
    "贺工您好，想再次跟您确认具体的安排，麻烦您周三前确认2位现场联系人。周四不安排清理。";
  const good = "贺工，请周三前确认2位现场联系人。周四不安排清理。";
  const bad = "请周三前确认联系人。周四安排清理。";
  const replies = [bad, input, good];
  await p.route("**/api/assistant", (r) =>
    r.fulfill({ json: { answer: replies.shift(), refs: [], changes: [] } }),
  );
  await p.goto("/");
  const btn = (name: string | RegExp) =>
    p.getByRole("button", { name, exact: typeof name === "string" }).first();
  await btn(/^(沟通助手|跟进文案)$/).click();
  await p.getByLabel("收件人", { exact: true }).selectOption("1");
  const draft = p.locator("main textarea").first();
  await draft.fill(input);
  const dialog = p.getByRole("dialog");
  const run = () => btn(/^AI 精简/).click();
  await run();
  await expect(dialog).toContainText("数字“2位”");
  await expect(dialog).toContainText("否定“不安排清理”");
  await expect(dialog.getByRole("button", { name: /不能替换/ })).toBeDisabled();
  await btn("保留原稿").click();
  await run();
  await expect(dialog).toContainText("没有改动正文");
  await expect(dialog.getByRole("button", { name: /不能替换/ })).toBeDisabled();
  await btn("保留原稿").click();
  await run();
  await expect(dialog).toContainText(
    "减少 " + (input.length - good.length) + " 字",
  );
  await btn("采用新稿").click();
  await expect(draft).toHaveValue(good);
});
