import { useState, useEffect } from "react";
import { ArrowUpRight, Calendar, Folder } from "lucide-react";
import { useDesk } from "../workspace";
import { Tabs, Tick, taskList } from "./shared";
export function Tasks() {
  const w = useDesk(),
    items = taskList(w);
  const [finished, filter] = useState(Number(w.data.done.includes(w.task)));
  const list = items
    .map((t, i) => ({ ...t, i }))
    .filter((t) => +w.data.done.includes(t.i) === finished);
  const next = list.find((t) => t.i === w.task)?.i ?? list[0]?.i ?? -1;
  useEffect(() => {
    w.selectTask(next);
  }, [next, w.selectTask]);
  return (
    <>
      <div className="heading">
        <h1>跟进任务</h1>
        <span className="tag">砚湖水库</span>
      </div>
      <Tabs
        labels={[
          "待跟进 " + (items.length - w.data.done.length),
          "已完成 " + w.data.done.length,
        ]}
        value={finished}
        onChange={(i) => {
          filter(i);
          w.selectTask(
            items.findIndex((_, k) => +w.data.done.includes(k) === i),
          );
        }}
      />
      {!list.length && (
        <p className="empty">
          {finished ? "暂无已完成事项" : "全部跟进事项已完成"}
        </p>
      )}
      {Array.from(new Set(list.map((t) => t.day))).map((day) => (
        <section className="mt-7" key={day}>
          <h2 className="flex gap-3 items-center mb-3">
            <Calendar size={21} />
            {day}
          </h2>
          {list
            .filter((t) => t.day === day)
            .map((t) => (
              <div
                key={t.i}
                className={"task " + (w.task === t.i ? "selected" : "")}
              >
                <Tick i={t.i} />
                <button
                  onClick={() => {
                    w.selectTask(t.i);
                    w.setChat(false);
                    w.openPanel();
                  }}
                >
                  {t.title}
                  <small>
                    {t.i === 0
                      ? w.data.ready
                        ? "下午 · 已起草"
                        : "下午"
                      : t.person + (t.i === 3 ? "" : " · " + t.state)}
                  </small>
                </button>
              </div>
            ))}
        </section>
      ))}
      <div className="foot">
        <button className="link" onClick={() => w.popup("其他项目")}>
          <Folder />
          其他项目　 望桐桥 · 修正表格缺列 <ArrowUpRight />
        </button>
      </div>
    </>
  );
}
