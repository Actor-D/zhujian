import test from "node:test";
import assert from "node:assert/strict";
import { checkPoints } from "../lib/assistant.ts";
import { evidence } from "../lib/project.ts";
const texts = new Map(evidence.map((s) => [s.id, s.text]));
const people = new Map(evidence.map((s) => [s.id, s.who]));
const check = (text, refs = ["photos"]) =>
  checkPoints([{ text, kind: "推断", refs }], texts, people)[0];
test("收件人出现时不误判为发言人", () => {
  for (const s of [
    "邱主任不同意整套旧照片发给代理，只允许到资料室查看。",
    "邱主任未同意把整套片子发给贺工。",
    "整套不能往外发给代理方，可到资料室查阅。",
    "邱主任没有同意向代理提供整套片子，需在资料室查看。",
    "邱主任不同意将整套旧照片发给代理（贺旭），只能现场查阅。",
  ])
    assert.equal(check(s).kind, "推断", s);
  assert.equal(
    check("贺旭要求周五中午前给业主一个大概的数。", ["price"]).kind,
    "待核",
  );
});
test("错误归因、授权反转和跨人冒认不能因包含收件人而放行", () => {
  for (const s of [
    "贺工说整套片子不能往外发。",
    "代理不同意整套往外发，只能去资料室。",
    "邱主任同意把整套片子发给代理。",
    "邱主任未同意外发给代理，贺工说可以去资料室查阅。",
    "邱主任说可以整套发给贺工，但不能发给其他人。",
    "邱主任让代理说整套不能往外发。",
  ])
    assert.equal(check(s).kind, "待核", s);
  assert.equal(
    check("业主要求周五中午前给个大概的数。", ["price"]).kind,
    "待核",
  );
  assert.equal(
    check("邱主任不同意把整套片子发给代理。", ["price"]).kind,
    "待核",
  );
});
