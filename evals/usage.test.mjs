import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { costOf, readSession, summarize } from "./usage.mjs";

const line = (id, model, usage, minute = 0) =>
  JSON.stringify({ timestamp: `2026-12-15T10:${String(minute).padStart(2, "0")}:00Z`, message: { id, model, usage } });
const usage = (input, write, read, output) => ({
  input_tokens: input, cache_creation_input_tokens: write, cache_read_input_tokens: read, output_tokens: output,
});

test("a message repeated in the log counts once, with its last usage", () => {
  const s = summarize([
    line("m1", "claude-opus-5-5", usage(0, 1000, 0, 5)),
    line("m1", "claude-opus-5-5", usage(0, 1000, 0, 50), 3),
  ].join("\n"));
  assert.equal(s.turns, 1);
  assert.equal(s.output, 50);
  assert.equal(s.write, 1000);
  assert.equal(s.minutes, 3);
});

test("two models in one log are priced separately", () => {
  const s = summarize([
    line("m1", "claude-opus-5-5", usage(0, 0, 0, 1e6)),
    line("m2", "claude-sonnet-5-5", usage(0, 0, 0, 1e6)),
  ].join("\n"));
  assert.equal(s.cost, 30);
  assert.deepEqual(s.models, ["claude-opus-5-5", "claude-sonnet-5-5"]);
});

test("invalid lines, blank lines and messages without usage are ignored", () => {
  const s = summarize(["{broken", "", "null", JSON.stringify({ message: { id: "x" } }), line("m1", "claude-opus-5-5", usage(1, 2, 3, 4))].join("\r\n"));
  assert.equal(s.turns, 1);
});

test("an hour-long cache write costs more than a 5-minute one", () => {
  const base = usage(0, 1e6, 0, 0);
  assert.equal(costOf("claude-opus-5-5", base), 5);
  assert.equal(costOf("claude-opus-5-5", { ...base, cache_creation: { ephemeral_1h_input_tokens: 1e6 } }), 8);
});

test("Haiku 5.5 uses the higher price above 100k prompt tokens", () => {
  assert.equal(costOf("claude-haiku-5-5", usage(100_000, 0, 0, 0)), 0.01);
  assert.equal(costOf("claude-haiku-5-5", usage(200_000, 0, 0, 0)), 0.1);
});

test("an unknown model reports no cost instead of a wrong one", () => {
  assert.equal(costOf("other-model", usage(1, 1, 1, 1)), null);
  assert.equal(summarize(line("m1", "other-model", usage(1, 1, 1, 1))).cost, null);
});

test("the session and its agents are read, labelled by description", () => {
  const dir = mkdtempSync(join(tmpdir(), "usage-"));
  mkdirSync(join(dir, "s1", "subagents"), { recursive: true });
  writeFileSync(join(dir, "s1.jsonl"), line("m1", "claude-opus-5-5", usage(1, 1, 1, 1)));
  writeFileSync(join(dir, "s1", "subagents", "agent-abc.jsonl"), line("m2", "claude-sonnet-5-5", usage(1, 1, 1, 1)));
  writeFileSync(join(dir, "s1", "subagents", "agent-abc.meta.json"), JSON.stringify({ description: "US-1 queue" }));
  assert.deepEqual(readSession(join(dir, "s1.jsonl")).map((r) => r.name), ["main session", "US-1 queue"]);
});
