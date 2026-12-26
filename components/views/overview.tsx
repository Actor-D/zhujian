import { ArrowRight, ArrowUpRight, Clock3, MapPin } from "lucide-react";
import { scheduleText } from "@/lib/deadline";
import { useDesk } from "../workspace";
import { Lake, Rov } from "../art";
import { Button } from "../ui/button";
import { Tick, Steps, taskList } from "./shared";
export function Overview() {
  const w = useDesk();
  const { data } = w;
  const items = taskList(w);
  const first = items.findIndex((_, i) => !data.done.includes(i));
  return (
    <>
      <div className="heading">
        <h1>砚湖水库</h1>
        <span className="tag">需求摸底</span>
        <small className="ml-auto flex items-center gap-2">
          <Clock3 size={16} />
          演示时间 · 12/22 17:45
        </small>
      </div>
      <div className="hero">
        <Lake />
        <span>
          <MapPin size={16} />
          坝面检查与进水口杂物确认
        </span>
      </div>
      <div className="priority">
        <Rov />
        <div>
          <b>{first < 0 ? "本轮跟进完成" : "优先任务"}</b>
          <h2>
            {first === 0
              ? "给邱主任准备资料清单"
              : items[first]?.title || "暂无待跟进事项"}
          </h2>
          <small className="flex items-center gap-2">
            <Clock3 size={17} />
            {first === 0
              ? "12 月 23 日下午前 · 交给业主邱主任"
              : items[first]
                ? scheduleText(items[first])
                : "查看完成记录"}
          </small>
          {first === 0 && <Steps />}
        </div>
        <Button
          disabled={!w.loaded}
          aria-busy={!w.loaded}
          onClick={() => {
            if (first === 0) {
              if (data.ready) w.compose(0);
              else w.startReview();
            } else {
              w.selectTask(Math.max(first, 0));
              w.go(3);
            }
          }}
        >
          {first === 0 ? (data.ready ? "继续编辑" : "核对并起草") : "查看任务"}
          <ArrowRight />
        </Button>
        {first === 0 && !data.reviewed && (
          <small className="priority-hint">
            {w.loaded ? "先确认旧照怎么查、清理能否承诺" : "正在加载项目…"}
          </small>
        )}
      </div>
      <div className="section-title">
        <h2>跟进事项</h2>
        <button className="link" onClick={() => w.go(3)}>
          查看全部 <ArrowUpRight />
        </button>
      </div>
      <div className="gridrow head">
        <span>事项</span>
        <span>对接人</span>
        <span>时间 / 状态</span>
      </div>
      {items.map((t, i) =>
        first === i ? null : (
          <div key={i} className="gridrow">
            <div className="flex items-center gap-3">
              <Tick i={i} />
              <button
                className="text-left hover:text-teal-700"
                onClick={() => {
                  w.selectTask(i);
                  w.go(3);
                }}
              >
                {t.title}
              </button>
            </div>
            <span>{t.person}</span>
            <span>
              {data.done.includes(i) ? (
                "已完成"
              ) : i === 2 || i >= 4 ? (
                scheduleText(t)
              ) : (
                <span className="tag">{i === 1 ? "待核实" : t.state}</span>
              )}
            </span>
          </div>
        ),
      )}
      <h2 className="mt-7 mb-3">项目联系人</h2>
      <div className="contacts">
        {["邱主任 · 业主", "吕师傅 · 运行班", "贺旭 · 代理"].map((name, i) => (
          <button
            key={i}
            onClick={() =>
              w.jump(i === 2 ? "price" : i === 1 ? "compare" : "list")
            }
          >
            <i>{name[0]}</i>
            {name}
          </button>
        ))}
      </div>
    </>
  );
}
