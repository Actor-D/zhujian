import { test } from "node:test";
import assert from "node:assert/strict";
import {
  guidance,
  template,
  missingClues,
  practiceReport,
  samples,
} from "../lib/coaching.ts";
import { searchGuide } from "../lib/guide.ts";
test("帮助按章节正文、常见问题和别名本地匹配", () => {
  assert.deepEqual(searchGuide("录音 PDF"), [2]);
  assert.ok(searchGuide("隐私").includes(6));
  assert.deepEqual(searchGuide("外卖配送"), []);
});
test("空模板不会被当作完整记录，练习覆盖六类线索", () => {
  assert.equal(missingClues({ text: template, who: "", when: "" }).length, 6);
  for (const s of samples) assert.deepEqual(missingClues(s), []);
});
test("预设报告只能用于完整匹配的单份示例，引用可追溯，不能替换待核对报告", () => {
  for (const s of samples) {
    const m = { ...s, name: s.name + " · 虚构练习", id: "a" };
    const p = { materials: [m], tasks: [], drafts: {} };
    const report = practiceReport(p);
    for (const item of [...report.fields, ...report.risks, ...report.tasks])
      assert.ok(m.text.includes(item.refs[0].quote));
    assert.equal(practiceReport({ ...p, pending: report }), undefined);
    assert.equal(practiceReport({ materials: [m, m] }), undefined);
    assert.equal(
      practiceReport({ materials: [{ ...m, text: m.text + "补充" }] }),
      undefined,
    );
    assert.match(guidance({ ...p, pending: report }), /引文/);
    assert.match(guidance({ ...p, report }), /风险/);
    assert.match(
      guidance({ ...p, report, materials: [m, { id: "b" }] }),
      /新增材料/,
    );
  }
});
