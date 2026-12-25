import { followUpTasks } from "@/lib/deadline";
import { useDesk } from "../workspace";
import { format } from "@/lib/project";
export function Tabs({
  labels,
  value,
  onChange,
}: {
  labels: string[];
  value: number;
  onChange: (i: number) => void;
}) {
  return (
    <div className="tabs">
      {labels.map((t, i) => (
        <button key={i} aria-pressed={i === value} onClick={() => onChange(i)}>
          {t}
        </button>
      ))}
    </div>
  );
}

export function Tick({ i }: { i: number }) {
  const { data, toggle } = useDesk();
  return (
    <input
      type="checkbox"
      aria-label={"完成任务 " + (i + 1)}
      checked={data.done.includes(i)}
      onChange={() => toggle(i)}
    />
  );
}
/** 主任务进度（U02）：看原话 → 定写法 → 复制清单 */

export function Steps() {
  const w = useDesk(),
    { data } = w;
  const copiedNow =
    w.copied?.target === 0 && w.copied.text === format(data.drafts[0]);
  const at = copiedNow ? 3 : data.reviewed ? 2 : w.page === 1 ? w.step : 0;
  return (
    <ol
      className="flex flex-wrap gap-x-3 gap-y-1 text-[13px] mt-2"
      aria-label="主任务进度"
    >
      {["看原话", "定写法", "复制清单"].map((x, i) => (
        <li
          key={x}
          aria-current={i === at ? "step" : undefined}
          className={
            i < at
              ? "text-teal-700"
              : i === at
                ? "font-bold text-slate-900"
                : "text-slate-600"
          }
        >
          {i < at ? "✓ " : i + 1 + ". "}
          {x}
        </li>
      ))}
    </ol>
  );
}

export function taskList(w: ReturnType<typeof useDesk>) {
  return followUpTasks(w.data.work, w.data.priceUpdate);
}
