"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import "./studio.css";
import "./tutorial.css";
import { useWalk, type Walk } from "@/components/walk";
import { useTutorial } from "@/components/tutorial";
import {
  Layers,
  Calendar,
  FileText,
  CheckCircle2,
  MessageSquare,
  Plus,
  ChevronDown,
  Menu,
  Sparkle,
  X,
} from "lucide-react";
import { Workspace, useWorkspace, pages } from "@/components/workspace";
import { Overview, Review, Card, Tasks, Draft } from "@/components/views";
import { Assistant } from "@/components/assistant";
import { Dialogs } from "@/components/dialogs";
import { Button } from "@/components/ui/button";
import { Art } from "@/components/art";
const Studio = dynamic(() => import("@/components/studio"), {
  loading: () => <p className="p-8">正在打开项目…</p>,
});
export default function Home() {
  const walk = useWalk();
  const [studio, open] = useState(false);
  useEffect(() => {
    const sync = () => open(location.hash === "#projects");
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  function switchView(value: boolean) {
    history.replaceState(
      history.state,
      "",
      location.pathname + location.search + (value ? "#projects" : ""),
    );
    open(value);
  }
  return (
    <>
      <div hidden={studio}>
        <Demo walk={walk} projects={() => switchView(true)} />
      </div>
      {studio && <Studio walk={walk} demo={() => switchView(false)} />}
    </>
  );
}
function Demo({ projects, walk }: { projects: () => void; walk: Walk }) {
  const w = useWorkspace();
  const tutorial = useTutorial(
    false,
    "砚湖演示",
    (label) => {
      if (label === "砚湖演示") w.jump("photos");
      else projects();
      return true;
    },
    (path) => {
      walk.start(path);
      projects();
      return true;
    },
  );
  const View = [Overview, Review, Card, Tasks, Draft][w.page];
  return (
    <Workspace.Provider value={w}>
      <div
        className={
          "desk " +
          (w.mini ? "mini " : "") +
          (w.panel ? "" : "closed ") +
          w.drawer
        }
        onKeyDown={(e) => {
          if (e.key === "Escape" && !w.modal) w.setDrawer("");
        }}
      >
        <a className="skip-link" href="#main">
          跳到主要内容
        </a>
        {w.drawer && (
          <button
            className="scrim"
            aria-label="关闭浮层"
            onClick={() => w.setDrawer("")}
          />
        )}
        <nav>
          <div className="brand">
            <Art box={[26, 26, 58, 28]} />
            <span>潜航 AI</span>
          </div>
          <small>工作空间</small>
          {[Layers, Calendar, FileText, CheckCircle2, MessageSquare].map(
            (Icon, i) => (
              <button
                title={pages[i]}
                className={w.page === i ? "active" : ""}
                key={i}
                onClick={() => w.go(i)}
              >
                <Icon />
                <span>{pages[i]}</span>
              </button>
            ),
          )}
          <hr />
          <small>当前项目</small>
          <button title="新建项目" onClick={projects}>
            <Plus />
            <span>新建项目</span>
          </button>
          <button title="砚湖水库" onClick={() => w.go(0)}>
            <i />
            <span>砚湖水库</span>
          </button>
          <Art className="contours" box={[1, 655, 235, 245]} />
          <button
            title="体验说明与重置"
            className="profile"
            onClick={() => w.popup("体验说明")}
          >
            <Art box={[20, 923, 41, 41]} />
            <span>
              林可　<small>销售</small>
            </span>
            <ChevronDown size={16} />
          </button>
        </nav>
        <main ref={w.main} id="main" tabIndex={-1}>
          <header className="bar">
            <Button
              size="icon"
              variant="ghost"
              aria-label="切换导航"
              onClick={() =>
                window.innerWidth <= 740
                  ? w.setDrawer("menu")
                  : w.collapse(!w.mini)
              }
            >
              <Menu />
            </Button>
            <button onClick={projects}>我的项目</button>
            <span className="breadcrumb"> /　砚湖水库（演示）</span>
            {tutorial.entry}
            <Button variant="outline" onClick={w.add} disabled={!!w.busy}>
              <Plus />
              新增材料
            </Button>
            <Button
              className="reopen"
              variant="ghost"
              size="icon"
              aria-label="项目助手"
              onClick={w.openPanel}
            >
              <Sparkle />
            </Button>
          </header>
          {w.storage && (
            <div className="warn mx-6" role="alert" data-testid="storage-alert">
              {w.storage.kind === "corrupt"
                ? "本地记录无法读取（可能已损坏或来自更新的版本）。原数据仍保留在浏览器中，未被覆盖，本次修改暂不保存。"
                : "浏览器没有保存本次修改（存储被禁用或空间不足）。关闭页面前请导出或复制需要保留的内容。"}
              <button className="link ml-2" onClick={w.exportRaw}>
                导出{w.storage.kind === "corrupt" ? "原数据" : "当前记录"}
              </button>
              {w.storage.kind === "corrupt" && (
                <button
                  className="link ml-2"
                  onClick={() => {
                    if (
                      confirm(
                        "用初始案例替换无法读取的本地记录？建议先导出原数据。",
                      )
                    )
                      w.discardStorage();
                  }}
                >
                  改用初始案例
                </button>
              )}
            </div>
          )}
          <article key={w.page}>
            {w.page === 0 &&
              (walk.state ? (
                <div className="tutorial-intro">
                  <b>实操进度 · 第 {walk.state.step + 1} 步</b>
                  <div>
                    <button className="primary" onClick={projects}>
                      回到项目继续
                    </button>
                    <button onClick={() => walk.update(null)}>退出实操</button>
                  </div>
                </div>
              ) : (
                tutorial.welcome
              ))}
            <View />
          </article>
        </main>
        <aside>
          <Assistant />
        </aside>
        <Dialogs tutorial={tutorial.open} />
        {tutorial.modal}
        {w.notice && (
          <div role="status" className="toast">
            {w.notice}
          </div>
        )}
      </div>
    </Workspace.Provider>
  );
}
