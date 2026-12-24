// 《改进清单与验收手册》P0 项的浏览器验收。模型接口全部用固定响应，不产生付费请求。
import { test, expect, type Page } from "@playwright/test";
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const dialog = (p: Page) => p.getByRole("dialog");
test.beforeEach(async ({ page }) => {
  page.on("pageerror", (e) => {
    throw e;
  });
  await page.goto("/");
  await expect(button(page, "核对并起草")).toBeVisible();
});
async function mockAnalyze(p: Page, body: object) {
  let calls = 0;
  await p.route("**/api/assistant", (r) => {
    calls++;
    return r.fulfill({ json: { answer: "已分析", refs: [], points: [], changes: [], filtered: [], ...body } });
  });
  return () => calls;
}

test("U01/U02 首屏写明交付对象、期限和三步进度", async ({ page: p }) => {
  await expect(p.locator(".priority")).toContainText("12 月 23 日下午前 · 交给业主邱主任");
  const steps = p.getByRole("list", { name: "主任务进度" });
  await expect(steps).toContainText("看原话");
  await expect(steps.locator("[aria-current=step]")).toContainText("看原话");
  await button(p, "核对并起草").click();
  await expect(p.getByTestId("why-check")).toContainText("17:13");
  await expect(p.locator("aside")).toContainText("销售请求");
  await expect(p.locator("aside")).toContainText("业主决定");
});

test("U03 直达沟通助手显示默认稿，保留旧稿时有差异入口", async ({ page: p }) => {
  await button(p, "沟通助手").click();
  await expect(p.getByTestId("draft-status")).toContainText("默认稿，尚未核对");
  await p.getByLabel("草稿段落 3").fill("请资料室找出接缝旧照，到访时现场核对。");
  await button(p, "项目总览").click();
  await p.locator("aside").getByText("邱主任 · 微信 17:18").click();
  await button(p, "采纳，核对下一项").click();
  await button(p, "采纳并起草").click();
  await button(p, "保留原稿").click();
  await expect(p.getByTestId("draft-status")).toContainText("保留旧稿，与最新选择不同");
  await button(p, "查看与最新选择的差异").click();
  await button(p, "采用新稿").click();
  await expect(p.getByTestId("draft-status")).toContainText("已按最新选择生成");
});

test("R10/R05 复制后就地提示，修改后需重新复制；预览显示收件人和风险", async ({ page: p, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await button(p, "沟通助手").click();
  await button(p, "复制微信").click();
  await expect(p.getByTestId("copied")).toContainText("已复制，尚未发送");
  await p.getByLabel("草稿段落 5").fill("请吕师傅协助指认接缝。");
  await expect(p.getByTestId("copied")).toContainText("需要重新复制");
  await p.getByLabel("草稿段落 5").fill("本次清理免费。");
  await expect(button(p, "复制微信")).toBeDisabled();
  await button(p, "预览").click();
  await expect(p.getByTestId("preview-risks")).toContainText("邱主任");
  await expect(p.getByTestId("preview-risks")).toContainText("免费");
  await p.keyboard.press("Escape");
  await p.getByLabel("草稿段落 5").fill("");
  await expect(p.locator("main")).toContainText("第 5 段为空");
  await button(p, "跟进中心").click();
  await expect(p.getByText("已完成 0")).toBeVisible();
});

test("R03/T16 需复核的句子提示但不阻止复制", async ({ page: p }) => {
  await button(p, "沟通助手").click();
  await p.getByLabel("草稿段落 3").fill("不发整套，只发三张可以吗？");
  await expect(p.locator("main .warn.review")).toContainText("可提供范围");
  await expect(button(p, "复制微信")).toBeEnabled();
});

test("R06 必留要点：删掉现场查阅限制时提醒", async ({ page: p }) => {
  await button(p, "沟通助手").click();
  await expect(p.getByTestId("key-points")).toContainText("✓ 旧照现场查阅");
  await p.getByLabel("草稿段落 1").fill("邱主任，您好！麻烦协调三件事。");
  await p.getByLabel("草稿段落 3").fill("请资料室找出接缝旧照。");
  await expect(p.getByTestId("key-points")).toContainText("⚠ 缺少：旧照现场查阅");
});

test("R05/R06 含风险的 AI 精简稿不能一键替换", async ({ page: p }) => {
  await mockAnalyze(p, { answer: "邱主任您好，旧照整套发您，我们保证清理干净。" });
  await button(p, "沟通助手").click();
  await button(p, "AI 精简（发送至 DeepSeek）").click();
  await expect(button(p, "含风险，不能替换")).toBeDisabled();
  await expect(dialog(p)).toContainText("精简后缺少要点");
});

test("E01/E02 混合消息可调整归属，只把砚湖片段交给模型，原文可追溯", async ({ page: p }) => {
  let sent: { text: string; keep?: string } | undefined;
  await p.route("**/api/assistant", (r) => {
    sent = r.request().postDataJSON();
    return r.fulfill({
      json: { answer: "ok", refs: [], changes: [{ field: "跟进任务", value: "安排周五查坝", quote: "砚湖周五查坝" }], filtered: [] },
    });
  });
  await button(p, "新增材料").click();
  await dialog(p).locator("textarea").fill("砚湖周五查坝，望桐下周再说。");
  await expect(p.getByTestId("split-preview")).toBeVisible();
  await expect(p.getByLabel("片段归属 2")).toHaveValue("other");
  await button(p, "DeepSeek 实时分析").click();
  expect(sent?.keep).toBe("砚湖周五查坝，");
  await expect(p.getByTestId("excluded")).toContainText("望桐下周再说");
  await button(p, "确认所选更新").click();
  await button(p, "拜访复盘").click();
  await p.locator("main .tabs").getByRole("button", { name: "新增材料" }).click();
  await expect(p.locator("main")).toContainText("原文保留供追溯");
  await expect(p.locator("main")).toContainText("已采纳：跟进任务");
});

test("E01 全部标为其他项目时不调用模型", async ({ page: p }) => {
  const calls = await mockAnalyze(p, {});
  await button(p, "新增材料").click();
  await dialog(p).locator("textarea").fill("砚湖周五查坝，望桐下周再说。");
  await p.getByLabel("片段归属 1").selectOption("unclear");
  await button(p, "DeepSeek 实时分析").click();
  await expect(dialog(p)).toContainText("未调用模型");
  expect(calls()).toBe(0);
});

test("C01/C02 变更页说明数量与不会改变的内容；零项、放弃与返回修改", async ({ page: p }) => {
  await button(p, "新增材料").click();
  await button(p, "填入模拟消息").click();
  await button(p, "预览示例变更").click();
  const summary = p.getByTestId("change-summary");
  await expect(summary).toContainText("共 3 项建议，当前勾选 2 项");
  await expect(summary).toContainText("业主需求（贺旭不能代表业主）");
  await expect(summary).toContainText("业主清单、贺工回复、研发询问");
  await button(p, "返回修改").click();
  await expect(dialog(p).locator("textarea")).toHaveValue(/清理先不做了/);
  await button(p, "预览示例变更").click();
  await button(p, "放弃本批").click();
  await expect(p.getByText("已放弃本批建议")).toBeVisible();
  await button(p, "新增材料").first().click();
  await button(p, "填入模拟消息").click();
  await button(p, "预览示例变更").click();
  await button(p, "仅保存材料").click();
  await expect(p.getByText("项目记录未变更")).toBeVisible();
  await expect(p.getByText("分项估价", { exact: true })).toBeVisible();
});

test("C02 模型无变化与建议被过滤分别说明原因", async ({ page: p }) => {
  await mockAnalyze(p, {
    filtered: [{ field: "业主需求", value: "暂缓清理", reason: "只有邱主任能确认业主需求" }],
  });
  await button(p, "新增材料").click();
  await dialog(p).locator("textarea").fill("清理先缓缓");
  await button(p, "DeepSeek 实时分析").click();
  await expect(p.getByTestId("no-change")).toContainText("都未通过校验");
  await expect(p.getByTestId("filtered")).toContainText("只有邱主任能确认业主需求");
  await expect(button(p, "确认所选更新")).toBeDisabled();
});

test("C03 手改贺工回复后采纳新草稿，可保留、追加或替换", async ({ page: p }) => {
  await button(p, "沟通助手").click();
  await p.getByLabel("收件人").selectOption("1");
  await p.getByLabel("草稿段落 1").fill("贺工，我手改的回复。");
  await button(p, "新增材料").click();
  await button(p, "填入模拟消息").click();
  await button(p, "预览示例变更").click();
  await p.getByRole("checkbox").nth(2).check();
  await expect(p.getByTestId("change-summary")).toContainText("将影响已有的贺工回复");
  await button(p, "确认所选更新").click();
  await expect(dialog(p)).toContainText("我手改的回复");
  await button(p, "追加到现稿末尾").click();
  await button(p, "沟通助手").click();
  await p.getByLabel("收件人").selectOption("1");
  await expect(p.getByLabel("草稿段落 1")).toHaveValue(/我手改的回复[\s\S]*坝面检查费用我先核算/);
});

test("E03/A01 问答引用已保存的新增材料，结论按原话、推断、待核标注", async ({ page: p }) => {
  let added: { id: string; status: string }[] = [];
  await p.route("**/api/assistant", (r) => {
    const body = r.request().postDataJSON();
    if (body.mode === "analyze")
      return r.fulfill({ json: { answer: "ok", refs: [], changes: [{ field: "跟进任务", value: "核算检查费", quote: "先把坝面检查的费用给我" }] } });
    added = body.added;
    return r.fulfill({
      json: {
        answer: "贺工要求先核算检查费",
        refs: [added[0].id],
        points: [
          { text: "贺工要先把坝面检查的费用", kind: "原话", refs: [added[0].id] },
          { text: "工具能否使用", kind: "待核", refs: [] },
        ],
      },
    });
  });
  await button(p, "新增材料").click();
  await dialog(p).locator("textarea").fill("先把坝面检查的费用给我");
  await button(p, "DeepSeek 实时分析").click();
  await button(p, "确认所选更新").click();
  await p.getByLabel("询问当前项目").fill("为什么先核算检查费");
  await button(p, "提问").click();
  await expect(p.locator("aside [data-kind=原话]")).toBeVisible();
  await expect(p.locator("aside [data-kind=待核]")).toContainText("引用不足");
  expect(added[0].status).toBe("已采纳：跟进任务");
  await p.locator("aside [data-kind=原话]").getByRole("button").click();
  await expect(dialog(p)).toContainText("先把坝面检查的费用给我");
});

test("A05 问答、分析、精简分别断网、限额、超时时保留输入并说明", async ({ page: p }) => {
  const modes: Record<string, () => object> = {};
  await p.route("**/api/assistant", (r) => {
    const { mode } = r.request().postDataJSON();
    if (mode === "ask") return r.abort("internetdisconnected");
    if (mode === "analyze") return r.fulfill({ status: 429, json: { error: "演示调用已达上限，请稍后重试" } });
    return r.fulfill({ status: 502, json: { error: "模型超时或响应格式有误，原内容已保留" } });
  });
  void modes;
  await p.getByLabel("询问当前项目").fill("水深是多少");
  await button(p, "提问").click();
  await expect(p.locator("aside")).toContainText("网络连接失败");
  await expect(p.getByLabel("询问当前项目")).toHaveValue("水深是多少");
  await button(p, "新增材料").click();
  await dialog(p).locator("textarea").fill("资料室周五有人");
  await button(p, "DeepSeek 实时分析").click();
  await expect(dialog(p)).toContainText("已达上限");
  await expect(dialog(p).locator("textarea")).toHaveValue("资料室周五有人");
  await p.keyboard.press("Escape");
  await button(p, "沟通助手").click();
  const before = await p.getByLabel("草稿段落 3").inputValue();
  await button(p, "AI 精简（发送至 DeepSeek）").click();
  await expect(p.locator("aside")).toContainText("原内容已保留");
  await expect(p.getByLabel("草稿段落 3")).toHaveValue(before);
});

test("D02 本地记录损坏时不覆盖原数据，可导出或改用初始案例", async ({ page: p }) => {
  await p.evaluate(() => localStorage.setItem("qianhang.ct26114.v2", "{broken"));
  await p.reload();
  await expect(p.getByTestId("storage-alert")).toContainText("原数据仍保留");
  await button(p, "沟通助手").click();
  await p.getByLabel("草稿段落 1").fill("改动");
  expect(await p.evaluate(() => localStorage.getItem("qianhang.ct26114.v2"))).toBe("{broken");
  p.once("dialog", (d) => d.accept());
  await button(p, "改用初始案例").click();
  await expect(p.getByTestId("storage-alert")).toHaveCount(0);
  await expect
    .poll(() => p.evaluate(() => JSON.parse(localStorage.getItem("qianhang.ct26114.v2") || "{}").version))
    .toBe(3);
});

test("D02 旧版数据可读取并补齐新字段", async ({ page: p }) => {
  await p.evaluate(() =>
    localStorage.setItem(
      "qianhang.ct26114.v2",
      JSON.stringify({ done: [1], reviewed: true, choices: [1, 0] }),
    ),
  );
  await p.reload();
  await expect(p.getByTestId("storage-alert")).toHaveCount(0);
  await expect(p.getByText("已完成").first()).toBeVisible();
});
