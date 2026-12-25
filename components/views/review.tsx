import { useState, useEffect } from "react";
import { ArrowRight, MapPin, Search } from "lucide-react";
import { useDesk } from "../workspace";
import { Button } from "../ui/button";
import { tabs } from "@/lib/project";
import { Tabs } from "./shared";
export function Review() {
  const w = useDesk(),
    { ref, sources } = w;
  const [filter, search] = useState(""),
    [expanded, expand] = useState(false);
  const rows = sources.filter(
    (s) => s.tab === ref.tab && (s.text + s.who + s.at).includes(filter),
  );
  useEffect(() => {
    search("");
    requestAnimationFrame(() =>
      document.getElementById(w.source)?.scrollIntoView({ block: "nearest" }),
    );
  }, [w.source]);
  return (
    <>
      <div className="heading">
        <h1>拜访材料</h1>
        <small className="ml-auto flex gap-1 items-center">
          <MapPin size={16} />
          砚湖水库
        </small>
      </div>
      <Tabs
        labels={tabs.slice(0, w.data.added.length ? 5 : 4)}
        value={ref.tab}
        onChange={(i) => {
          search("");
          w.focus(sources.find((s) => s.tab === i)!.id);
        }}
      />
      <div className="section-title">
        <b>
          {
            [
              "CT-26114 · 拜访前",
              "录音节选 · 相对时间",
              "林可 · 12 月 22 日",
              "微信记录 · 12 月 22 日",
              "补充材料",
            ][ref.tab]
          }
        </b>
        <Button
          variant="ghost"
          size="icon"
          aria-label="搜索材料"
          onClick={() => {
            expand(!expanded);
            search("");
          }}
        >
          <Search />
        </Button>
      </div>
      {expanded && (
        <input
          autoFocus
          className="field"
          value={filter}
          onChange={(e) => search(e.target.value)}
          placeholder="搜索当前材料"
        />
      )}
      {!rows.length && <p className="empty">没有匹配的原文</p>}
      {rows.map((s) => (
        <button
          key={s.id}
          id={s.id}
          className={"source " + (s === ref ? "selected" : "")}
          onClick={() => {
            w.focus(s.id);
            if (["photos", "clear"].includes(s.id))
              w.review(s.id === "photos" ? 0 : 1);
            w.openPanel();
          }}
        >
          <small>{s.at}</small>
          <div>
            <b>
              {s.who}
              {s.id === "bridge" && " · 其他项目"}
            </b>
            <p>
              {s.id === "photos" ? (
                <>
                  那套片子在资料室，你们来的时候我让人开门。
                  <strong className="underline underline-offset-4 text-teal-700">
                    整套不能往外发
                  </strong>
                </>
              ) : (
                s.text
              )}
            </p>
            {s.excluded && (
              <small className="block mt-1">
                原文保留供追溯。问答、草稿和任务只使用：“{s.scoped}”。已排除：
                <span className="line-through">{s.excluded}</span>
              </small>
            )}
            {s.status && <small className="block mt-1">{s.status}</small>}
          </div>
        </button>
      ))}
      <Button className="mobile-action" onClick={w.openPanel}>
        核对依据 <ArrowRight />
      </Button>
    </>
  );
}
