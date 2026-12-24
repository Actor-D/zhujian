"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { BookOpen, ChevronRight, Lightbulb, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "./ui/button";

const chapters = [
  {
    label: "砚湖演示",
    title: "先替林可准备一份清单",
    lead: "你是销售林可。明天下午前，业主邱主任需要一份能分给同事准备的资料清单。",
    steps: [
      [
        "看原话",
        "点「核对并起草」，对照林可的请求和邱主任的回复。已打开过草稿时，可从「拜访复盘」查看原话。",
      ],
      [
        "定口径",
        "切换旧照查阅方式，查看清单会增删哪些话。点「采纳，核对下一项」，再确认清理范围，点「采纳并起草」。",
      ],
      [
        "复制清单",
        "确认收件人是邱主任，编辑正文、处理风险，再预览和复制。复制不会发送微信，也不会自动完成任务。",
      ],
    ],
    tip: "这条演示路径使用预生成内容，不消耗模型额度。项目问答、AI 精简和实时分析会调用 DeepSeek。",
    more: "下一步怎样跟进新消息？",
    detail:
      "进入「跟进中心」查看贺工的费用请求，点依据核对期限。再点「新增材料」→「填入模拟消息」→「预览示例变更」，只勾选需要的更新。代理的意向不能替业主作决定。",
  },
  {
    label: "我的项目",
    title: "选择一次练习，或建立新项目",
    lead: "砚湖演示适合熟悉操作。要处理自己的材料或完整跑一次 AI 分析，请进入「我的项目」。",
    steps: [
      [
        "先用现成材料练习",
        "点「用砚湖材料创建练习副本」。副本带有原始材料，直接进入「全项目分析」即可，不会改变演示记录。",
      ],
      [
        "也可以从空白开始",
        "输入项目名，点「创建项目」。在「项目卡」点「编辑项目卡」，补充客户、阶段、预算和沟通限制，再点「保存项目卡」。",
      ],
      [
        "写清谁能做决定",
        "联系人每行一位，写上姓名、角色和权限。不确定的字段可以留空，避免把口头估价写成已批预算。",
      ],
    ],
    tip: "项目只保存在当前设备的当前浏览器。请使用虚构或获授权的脱敏材料，保留自己的原始文件。",
    more: "怎样回到项目？",
    detail:
      "在演示顶部点「我的项目」，按名称和更新时间选择项目。完整版顶部可返回项目列表，再选「返回砚湖演示」。不同浏览器、访问地址和隐私窗口的数据相互独立。",
  },
  {
    label: "拜访材料",
    title: "把一次拜访整理成可核对的材料",
    lead: "先确认顶部的项目名。只导入属于当前项目的内容，其他客户的信息应放到各自的项目。",
    steps: [
      [
        "上传或粘贴",
        "在「拜访材料」选择一个或多个文件，也可以点「粘贴文字」录入消息。不同来源可分成多条，方便后面查证。",
      ],
      [
        "逐份校对",
        "填写材料名、发言人和时间。检查识别文字中的人名、数字、否定词和承诺，修正后再保存。垃圾桶只移除待导入项。",
      ],
      [
        "决定是否使用 AI",
        "「仅保存材料」不调用模型。「保存并重新分析」先保存，再将整个项目的校对文本、项目卡和任务发给 DeepSeek。",
      ],
    ],
    tip: "保存新材料会清除尚未采纳的旧建议。请先处理旧建议，再导入。单文件不超过 16 MB，全项目最多 100 份、5 万字符。",
    more: "支持哪些文件？识别失败怎么办？",
    detail:
      "文本支持 TXT、Markdown。DOCX、PDF、PNG、JPG、WebP 和中文录音需要本机解析服务。每份 PDF 最多 60 页，单段音频最多 20 分钟，支持 WAV、MP3、M4A 等。加密文档、模糊图片或多人录音请先转成文字，必要时分段粘贴。",
  },
  {
    label: "全项目分析",
    title: "先查证，再决定更新哪些内容",
    lead: "在「全项目分析」点「分析全部材料」。已生成过报告时，点「重新分析整个项目」。",
    steps: [
      [
        "查看覆盖范围",
        "检查报告时间、材料份数和过滤条数。新增材料后，旧报告不会自动包含新内容。",
      ],
      [
        "展开建议下的引文",
        "对照高亮原句的上下文，辨别谁说的、是否有权决定。比较「当前记录」和新建议，检查冲突和待核事项。",
      ],
      [
        "按需采纳",
        "勾选可信字段和任务，再点「采纳所选」。不勾选时可以「仅保存分析报告」。未选字段和已有草稿不会被覆盖。",
      ],
    ],
    tip: "能找到原句不代表推断正确。比如客户说「预算还没批」，即使同时提到金额，也不能当成已确认报价。",
    more: "分析失败或没有提取到建议怎么办？",
    detail:
      "先确认材料已经保存。检查网络、密钥和调用额度，待服务恢复后再手动重试。无效引用可能被过滤，请回看材料、补充发言人和上下文。重新分析会替换上一轮未采纳的建议。",
  },
  {
    label: "跟进任务",
    title: "把客户要求变成下一步行动",
    lead: "采纳的任务会进入「跟进任务」。也可以手动补充一件需要推进的事。",
    steps: [
      [
        "看依据",
        "展开任务下方的原话，区分客户要收到方案的日期和实际交货日期。没有明确期限时先向对方确认。",
      ],
      [
        "补充遗漏的事",
        "填写「新增任务」、负责人和期限，点「添加任务」。例如由销售在周四前提供两种设备的选型对比。",
      ],
      [
        "实际办完再勾选",
        "勾选任务更新完成计数，误勾可以取消。回到「跟进文案」准备给相应对象的回复。",
      ],
    ],
    tip: "添加任务或切换完成状态会清除待采纳的分析建议。先在「全项目分析」处理本轮建议。",
    more: "怎样找回改动前的任务？",
    detail:
      "在「版本记录」展开相应快照。恢复前先核对项目卡和所有任务，恢复操作会一起回退这两部分。",
  },
  {
    label: "跟进文案",
    title: "按收件人起草，保留自己的修改",
    lead: "准备好至少一份材料后，在「跟进文案」选择客户、代理、研发、公司领导或销售本人。",
    steps: [
      [
        "指定对象和写作要求",
        "填入称谓，选择语气，说明目的。例如「给周经理写一条微信，只确认选型对比，不承诺到货时间」。",
      ],
      [
        "对照新旧正文",
        "点「AI 生成文案」。已有草稿时可点「按要求重新生成」。对照建议稿、引用和风险，确认后点「采用并保存」或「保留当前正文」。",
      ],
      [
        "保存并交给自己发送",
        "手改后点「保存草稿」。处理风险，再点「复制正文」，到实际沟通工具核对收件人后自行发送。",
      ],
    ],
    tip: "每类对象保存一份正文。同一类别换称谓不会新建草稿，采用新稿会替换当前类别的正文。重要版本请另行留存。",
    more: "怎样保护内部信息？",
    detail:
      "给客户的回复不应夹带内部成本、底价或未经授权的资料。对外发送前，重新检查姓名、项目、报价、承诺和所有附件。",
  },
  {
    label: "风险与费用",
    title: "判断哪些话需要改，哪些需要核实",
    lead: "正文输入时本地规则即时检查。需要结合项目上下文判断时，可主动点「AI 风险复核」。",
    steps: [
      [
        "需修改",
        "正文有明确风险时无法一键复制。对照问题原句改写，例如把「保证明天到货」改为「到货时间确认后再同步」。",
      ],
      [
        "请复核",
        "核实对应原文、决策权限和审批状态。未发现风险也要人工确认，切换对象或重开已保存的稿件后请重新复核。",
      ],
      [
        "控制调用次数",
        "自动 AI 复核默认关闭。开启后，停止输入约 1.8 秒会触发请求。连续修改可能多次计费，不需要时取消勾选。",
      ],
    ],
    tip: "模型分析、起草和语义复核会向 DeepSeek 发送项目内容并消耗额度。仅阅读教程、手工编辑和使用本地规则不会发起模型调用。",
    more: "提交前，哪些信息应该去掉？",
    detail:
      "先移除个人联系方式、密钥、未授权的客户资料和商业机密。文件在本机识别，但调用模型时会发送校对文本、当前项目卡和任务，起草与复核还会发送本次正文和要求。",
  },
  {
    label: "版本与保存",
    title: "离开工作台前，确认记录已保存",
    lead: "完整版项目保存在当前浏览器。原始附件请自行留存，工作台保存的是提取的文字和校对结果。",
    steps: [
      [
        "检查保存状态",
        "保存项目卡和草稿，处理待导入材料、未采纳建议。如果提示写入失败，请先复制重要内容，再检查空间或浏览器权限。",
      ],
      [
        "恢复历史记录",
        "进入「版本记录」，展开快照核对内容，再点「恢复此版本」。最多保留 30 个快照，恢复会清除当前待采纳建议。",
      ],
      [
        "分清恢复和重置",
        "恢复会回退项目卡、已采纳分析和任务，不会回退材料或草稿。砚湖演示的「重置体验」只用于演示项目。",
      ],
    ],
    tip: "清除站点数据或结束隐私浏览可能丢失记录。当前不提供跨设备同步，请将关键内容另存到受控位置。",
    more: "遇到多个窗口编辑冲突怎么办？",
    detail:
      "保留最新内容，先复制尚未保存的修改，再刷新并重开项目。核对最新记录后手工合并，避免多窗口同时改同一个项目。",
  },
];
function Practice() {
  const [answer, pick] = useState<number | null>(null);
  return (
    <div className="tour-practice">
      <b>试一试 · 下面哪条回复可以发？</b>
      <p>客户原话：“周四前给我两种方案，预算还没批。”</p>
      {[
        "预算已确认，周四交货。",
        "收到，周四前给您两种方案，交期另行确认。",
      ].map((option, i) => (
        <button
          key={option}
          aria-pressed={answer === i}
          onClick={() => pick(i)}
        >
          {option}
        </button>
      ))}
      <p role="status">
        {answer === null
          ? "仅在此处练习，不会发送或调用模型。"
          : answer === 0
            ? "再看看原话。预算还没批，周四是给方案的期限，客户没有确认交货时间。"
            : "判断正确。把交方案和交货分开，也保留了需要进一步确认的条件。"}
      </p>
    </div>
  );
}
const seenKey = "qianhang.tutorial.v1.dismissed";
export function useTutorial(
  isStudio: boolean,
  section: string,
  action: (label: string) => boolean,
) {
  const [welcome, show] = useState(false);
  const [step, set] = useState<number | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const jumping = useRef(false);
  const body = useRef<HTMLDivElement>(null);
  const index = step ?? 0;
  const current = chapters[index];
  const chapter =
    section === "项目卡"
      ? "我的项目"
      : section === "版本记录"
        ? "版本与保存"
        : section;
  const target = chapters.findIndex((c) => c.label === chapter);
  useEffect(() => {
    function sync() {
      try {
        show(localStorage.getItem(seenKey) !== "1");
      } catch {
        show(true);
      }
    }
    sync();
    window.addEventListener("tutorial-dismiss", sync);
    return () => window.removeEventListener("tutorial-dismiss", sync);
  }, []);
  function dismiss() {
    show(false);
    try {
      localStorage.setItem(seenKey, "1");
      window.dispatchEvent(new Event("tutorial-dismiss"));
    } catch {
      /* 禁用存储时本页仍可用 */
    }
  }
  function open() {
    jumping.current = false;
    dismiss();
    set(target < 0 ? (isStudio ? 1 : 0) : target);
  }
  useEffect(() => {
    if (step !== null) body.current?.scrollTo(0, 0);
  }, [step]);
  const destination =
    current.label === "风险与费用"
      ? "跟进文案"
      : current.label === "版本与保存"
        ? "版本记录"
        : current.label;
  function actionLabel() {
    if (destination === "砚湖演示")
      return isStudio ? "打开砚湖演示" : "从旧照核对开始";
    if (destination === "我的项目" && section === "我的项目")
      return "开始创建项目";
    if (!isStudio) return "前往我的项目";
    if (section === "我的项目" || section === destination) return "";
    return "前往" + destination;
  }
  const jump = actionLabel();
  return {
    open,
    entry: (
      <button
        ref={trigger}
        className="tutorial-trigger"
        aria-label="使用教程"
        title="使用教程"
        onClick={open}
      >
        <BookOpen size={17} />
        <span>使用教程</span>
      </button>
    ),
    welcome: welcome && (
      <section className="tutorial-intro" aria-label="首次使用指引">
        <div>
          <b>{isStudio ? "第一次创建项目？" : "第一次使用潜航 AI？"}</b>
          <p>
            {isStudio
              ? "从空白项目开始，或复制砚湖材料，练习分析、核对与跟进。"
              : "先用砚湖案例练习，不花模型额度。处理自己的材料，请到「我的项目」。"}
          </p>
        </div>
        <div>
          <button onClick={open}>
            查看新手教程
            <ChevronRight size={16} />
          </button>
          <button title="跳过后可从顶部书本图标重看" onClick={dismiss}>
            跳过
          </button>
        </div>
      </section>
    ),
    modal: (
      <Dialog.Root
        open={step !== null}
        onOpenChange={(value) => {
          if (!value) set(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="tour-shade" />
          <Dialog.Content
            className="tour"
            onCloseAutoFocus={(e) => {
              e.preventDefault();
              if (!jumping.current)
                trigger.current?.focus({ preventScroll: true });
            }}
          >
            <div className="tour-top">
              <BookOpen size={20} />
              <Dialog.Title>新手教程</Dialog.Title>
              <small>
                {index + 1} / {chapters.length}
              </small>
              <Dialog.Close aria-label="关闭教程">
                <X size={20} />
              </Dialog.Close>
            </div>
            <div className="tour-index" aria-label="教程目录">
              {chapters.map((c, i) => (
                <button
                  key={c.label}
                  aria-current={i === index ? "step" : undefined}
                  onClick={() => set(i)}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div className="tour-body" ref={body} tabIndex={0}>
              <div key={index}>
                <h3 aria-live="polite">{current.title}</h3>
                <Dialog.Description>{current.lead}</Dialog.Description>
                <ol className="guide-steps">
                  {current.steps.map(([label, copy]) => (
                    <li key={label}>
                      <strong>{label}</strong>
                      {copy}
                    </li>
                  ))}
                </ol>
                <div className="tour-tip">
                  <Lightbulb size={17} />
                  {current.tip}
                </div>
                {current.label === "风险与费用" && <Practice />}
                <details className="guide-more">
                  <summary>{current.more}</summary>
                  <p>{current.detail}</p>
                </details>
              </div>
            </div>
            <div className="tour-bottom">
              {index > 0 && (
                <Button variant="ghost" onClick={() => set(index - 1)}>
                  上一步
                </Button>
              )}
              {jump && (
                <Button
                  variant="outline"
                  onClick={() => {
                    if (action(destination)) {
                      jumping.current = true;
                      set(null);
                    }
                  }}
                >
                  {jump}
                </Button>
              )}
              <Button
                onClick={() =>
                  set(index === chapters.length - 1 ? null : index + 1)
                }
              >
                {index === chapters.length - 1 ? "完成教程" : "下一步"}
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    ),
  };
}
