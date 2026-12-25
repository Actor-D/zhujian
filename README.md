# 潜航 AI · 销售工作台

本地完整版从 [我的项目](http://127.0.0.1:3117/#projects) 进入。可从空白项目开始，也可复制砚湖的原始材料。支持批量导入、整项目分析、引用核对、项目卡编辑与恢复、任务管理、分对象起草和语义风险复核。[本机识别安装、操作教程和验证记录](docs/full-workspace.md)

## 砚湖水库演示

**[打开之前发布的在线演示](https://qianhang-zhujian.framedhinny128.chatgpt.site/)**　线上未包含本轮完整版 · [AI 使用与开发过程](docs/development.md)

林可刚结束水库拜访。明天下午要给邱主任一份能直接分工的资料清单，代理贺工另要费用估算。打开项目即可从原话核对、整理草稿，一直做到新增材料后逐项确认变更。

![项目总览实机截图](docs/screens/home.png)

[拜访材料](docs/screens/review.png) · [跟进文案](docs/screens/draft.png) · [项目变更](docs/screens/changes.png) · [跟进任务](docs/screens/tasks.png) · [手机总览](docs/screens/mobile.png) · [手机草稿](docs/screens/mobile-draft.png)

## 建议体验

1. 点击 **核对并起草**，比较林可 17:13 的请求与邱主任 17:18 的回复。试着切换查阅方式，观察“将写入清单”随之变化。第二步核实清理范围，再起草。
2. 在正文中试填“水深16米，16万包清干净”，查看三条风险。撤销修改，预览并复制。切换收件人，核对代理回复与研发询问是否各自保留。
3. 点击 **新增材料 → 填入模拟消息 → 预览示例变更**。只勾选代理意向和跟进任务，确认后查看费用任务的依据。在项目卡中可撤销本次会话的最近一批更新。
4. 有服务端密钥时，在新增材料中点击 **试一条实时消息**，改写后交给 DeepSeek 实时分析，也可粘贴自己编的虚构消息，或在项目问答中自己提问。助手栏的“为什么不能报 16 万？”给出预置答案，不计费。点击左下角林可头像可重置回放。

## 本地启动

开发环境使用 Node.js 24、npm、Next.js App Router、TypeScript、Tailwind CSS、Radix UI 和 Lucide。仓库中的 V2 原型图同时提供封面、线稿、头像与等深线素材，请保留。

- 安装依赖用 `npm ci`。如需实时模型，复制 `.env.example` 为 `.env.local` 并在本机填入 `DEEPSEEK_API_KEY`，也可以使用已有的系统环境变量。切勿提交密钥。模型按任务分配（问答、新增材料分析、精简用 `deepseek-v4-pro`，整项目分析、文案、审核、帮助用 `deepseek-flash`），见 `lib/models.ts`，可用 `DEEPSEEK_MODEL_<TASK>` 覆盖。
- 开发用 `npm run dev -- --hostname 127.0.0.1 --port 3117`，浏览器打开 [本地开发页](http://127.0.0.1:3117)。
- 生产模式先运行 `npm run build`，再运行 `npm start -- --hostname 127.0.0.1 --port 3118`。需要支持 Next.js 服务端路由的运行环境。
- 测试用 `npm run typecheck` 和 `npm test`。在开发页启动且已安装 Edge 的环境中运行 `npm run test:e2e`。可用 `PLAYWRIGHT_URL` 指定生产页地址。自动化测试不会主动调用付费模型。

## 能力边界

首次分析、原始材料节选、模拟场景和起始草稿均随项目提供。实时提问、手工输入分析、AI 精简会将所需材料发往 DeepSeek。请使用虚构信息。数据保存在当前浏览器，不同步 CRM，不自动发送微信。时间为北京时间 2026 年 12 月 22 日的情境回放。

公开站点运行在 Sites。使用 `npm run build:site` 打包 Next.js 预渲染页面、静态资源和共享的服务端接口，入口为 `dist/server/index.js`。部署时设置服务端密钥、绑定 D1 数据库 `DB` 并应用 `drizzle/` 迁移。D1 保存按北京时间分日的请求数和当天加盐的访问者摘要，全站每天最多 `AI_DAILY_LIMIT`（默认 100）次，单个访问者最多 `AI_VISITOR_DAILY_LIMIT`（默认 20）次。单实例还有每分钟 12 次和每日默认 100 次的保护。达到上限时仍可体验内置案例。复制前的风险规则只覆盖部分已知情形，需要人工复核。

[AI 使用与开发过程](docs/development.md) · [首次选题](./砚湖水库销售助手-产品与落地方案.md) · [工作台方案](docs/plan-v2.md) · [两版静态原型对比](docs/prototypes/v2/README.md) · [首次使用试用脚本](docs/usability-test.md)
