"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { BookOpen, ChevronRight, Lightbulb, X } from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";
import type { Path } from "./walk";
import { HelpQuestion } from "./help-question";
import { Button } from "./ui/button";

import { chapters, searchGuide } from "@/lib/guide";
const quiz = [
  {
    q: "客户原话：“周四前给我两种方案，预算还没批。”哪条回复可以发？",
    options: [
      "预算已确认，周四交货。",
      "收到，周四前给您两种方案，交期另行确认。",
    ],
    answer: 1,
    wrong: "再看看原话。预算还没批，周四是给方案的期限，客户没有确认交货时间。",
    right: "判断正确。把交方案和交货分开，也保留了需要进一步确认的条件。",
  },
  {
    q: "代理贺工口头估了 16 万。给业主邱主任的清单里，费用怎么写？",
    options: [
      "检查加清理预计 16 万元。",
      "费用待现场确认后，检查和清理分开报给您。",
    ],
    answer: 1,
    wrong: "16 万只是代理的口头估算，业主说“没听过十六万”，不能写给业主。",
    right: "判断正确。没有核定的金额不对外写，检查与清理分开核算。",
  },
  {
    q: "邱主任说“别让人家先写保证清干净”。清理部分怎么写？",
    options: [
      "进水口杂物我们负责清干净。",
      "进水口先看清情况，再单独评估能否清理。",
    ],
    answer: 1,
    wrong: "这是对清理能力的承诺，业主明确不要先写保证。",
    right: "判断正确。先看清再评估，不提前承诺结果。",
  },
  {
    q: "旧照片“整套不能往外发”。清单里资料怎么要？",
    options: [
      "麻烦把整套旧照发我们一份。",
      "到访时在资料室现场查阅需要复看的几处。",
    ],
    answer: 1,
    wrong: "整套旧片不能外发，这样写会让对方为难。",
    right: "判断正确。按业主规定现场查阅，只看需要的几处。",
  },
];
/** 风险判断练习：只在本地判断，不发送、不调用模型 */
export function Practice() {
  const [answers, pick] = useState<(number | null)[]>(quiz.map(() => null));
  const score = answers.filter((a, i) => a === quiz[i].answer).length;
  return (
    <div className="tour-practice">
      <b>
        试一试 · 哪条回复可以发？
        <small className="ml-2">
          已答对 {score} / {quiz.length}
        </small>
      </b>
      {quiz.map((item, n) => (
        <fieldset key={n}>
          <legend>{item.q}</legend>
          {item.options.map((option, i) => (
            <button
              key={option}
              aria-pressed={answers[n] === i}
              onClick={() =>
                pick((all) => all.map((a, k) => (k === n ? i : a)))
              }
            >
              {option}
            </button>
          ))}
          {answers[n] !== null && (
            <p role="status">
              {answers[n] === item.answer ? item.right : item.wrong}
            </p>
          )}
        </fieldset>
      ))}
      {answers.every((a) => a === null) && (
        <p role="status">仅在此处练习，不会发送或调用模型。</p>
      )}
    </div>
  );
}
const seenKey = "qianhang.tutorial.v1.dismissed";
/** 前两章是线性入门，其余章节作为可搜索的常见问题 */
const INTRO = 2;
export function useTutorial(
  isStudio: boolean,
  section: string,
  action: (label: string) => boolean,
  launch: (path: Path) => boolean,
) {
  const [query, search] = useState("");
  const [welcome, show] = useState(!isStudio);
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
      <button className="primary" onClick={() => begin("practice")}>
        跟着示例练习
      </button>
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
          <b>
            {isStudio
              ? "把客户沟通整理成可跟进的项目"
              : "你是销售林可，刚结束砚湖水库拜访"}
          </b>
          {isStudio ? (
            <p>
              从一段对话或一份纪要开始：AI
              提出需求和待办，你核对原话、选择采纳，再起草回复。
            </p>
          ) : (
            <p>
              明天下午前，邱主任要一份能分给同事的资料清单。点「核对并起草」，核对两处原话后即可编辑、复制。全程免费。
            </p>
          )}
          <small>
            标有<span className="bill-tag">计费</span>的操作会把材料发送给
            DeepSeek，请使用虚构或脱敏材料。
          </small>
        </div>
        <div>
          {isStudio ? (
            choices
          ) : (
            <button onClick={() => begin("own")}>用自己的材料</button>
          )}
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
                {index < INTRO
                  ? "入门 " + (index + 1) + " / " + INTRO
                  : "常见问题"}
              </small>
              <Dialog.Close aria-label="关闭教程">
                <X size={20} />
              </Dialog.Close>
            </div>
            <div className="tour-index" aria-label="教程目录">
              {chapters.map((c, i) => (
                <Fragment key={c.label}>
                  {(i === 0 || i === INTRO) && (
                    <small className="tour-group">
                      {i === 0 ? "入门（" + INTRO + " 章）" : "常见问题"}
                    </small>
                  )}
                  <button
                    aria-current={i === index ? "step" : undefined}
                    onClick={() => {
                      search("");
                      set(i);
                    }}
                  >
                    {c.label}
                  </button>
                </Fragment>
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
                  {index < INTRO && (
                    <div className="tour-start">
                      {choices}
                      <small>七步实操 · 可暂停重看</small>
                    </div>
                  )}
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
                  {index > 0 && index < INTRO && (
                    <Button variant="ghost" onClick={() => set(index - 1)}>
                      上一步
                    </Button>
                  )}
                  {index >= INTRO && (
                    <Button variant="ghost" onClick={() => set(0)}>
                      返回入门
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
                  {index < INTRO ? (
                    <Button
                      onClick={() =>
                        set(index === INTRO - 1 ? null : index + 1)
                      }
                    >
                      {index === INTRO - 1 ? "完成入门" : "下一步"}
                    </Button>
                  ) : (
                    <Button onClick={() => set(null)}>关闭</Button>
                  )}
                </>
              )}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    ),
  };
}
