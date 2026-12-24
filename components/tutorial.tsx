"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { BookOpen, ChevronRight, Lightbulb, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Path } from "./walk";
import { HelpQuestion } from "./help-question";
import { Button } from "./ui/button";

import { chapters, searchGuide } from "@/lib/guide";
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
  launch: (path: Path) => boolean,
) {
  const [query, search] = useState("");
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
    search("");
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
  function begin(path: Path) {
    if (!launch(path)) return;
    jumping.current = true;
    dismiss();
    set(null);
  }
  const choices = (
    <>
      <button onClick={() => begin("practice")}>跟着示例练习</button>
      <button onClick={() => begin("own")}>用自己的材料</button>
    </>
  );
  const jump = actionLabel();
  return {
    open,
    entry: (
      <button
        ref={trigger}
        className="tutorial-trigger"
        aria-label="使用教程"
        title="使用教程与帮助中心"
        onClick={open}
      >
        <BookOpen size={17} />
        <span>使用教程</span>
      </button>
    ),
    welcome: welcome && (
      <section className="tutorial-intro" aria-label="首次使用指引">
        <div>
          <b>把客户沟通整理成可跟进的项目</b>
          <p>
            从一段对话或一份纪要开始。AI
            提取需求和待办，你核对原话、选择更新，再起草回复。
          </p>
          <small>
            先用脱敏材料。练习与阅读免费，主动使用 DeepSeek
            会消耗额度。砚湖水库是独立演示。
          </small>
        </div>
        <div>
          {choices}
          <button onClick={open}>查看新手教程</button>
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
              <Dialog.Title>帮助中心</Dialog.Title>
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
                  onClick={() => {
                    search("");
                    set(i);
                  }}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div className="tour-body" ref={body} tabIndex={0}>
              <div className="help-search">
                <input
                  type="search"
                  placeholder="搜索教程和常见问题，如「录音」「预算」"
                  aria-label="搜索帮助"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
                {query && <button onClick={() => search("")}>清空</button>}
              </div>
              <HelpQuestion
                select={(i) => {
                  search("");
                  set(i);
                  body.current?.scrollTo(0, 0);
                }}
              />
              {query.trim() ? (
                <div className="help-results">
                  <Dialog.Description role="status">
                    {searchGuide(query).length
                      ? "选择章节查看操作步骤和常见问题"
                      : "没有找到相关内容。试试「材料」「风险」或「恢复」。"}
                  </Dialog.Description>
                  {searchGuide(query).map((i) => (
                    <button
                      key={i}
                      onClick={() => {
                        search("");
                        set(i);
                        body.current?.scrollTo(0, 0);
                      }}
                    >
                      <b>{chapters[i].label}</b>
                      <span>{chapters[i].title}</span>
                      <ChevronRight size={16} />
                    </button>
                  ))}
                </div>
              ) : (
                <div key={index}>
                  <h3 aria-live="polite">{current.title}</h3>
                  <Dialog.Description>{current.lead}</Dialog.Description>
                  <div className="tour-start">
                    {choices}
                    <small>七步实操 · 可暂停重看</small>
                  </div>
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
              )}
            </div>
            <div className="tour-bottom">
              {query.trim() ? (
                <Button variant="outline" onClick={() => search("")}>
                  返回教程
                </Button>
              ) : (
                <>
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
                </>
              )}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    ),
  };
}
