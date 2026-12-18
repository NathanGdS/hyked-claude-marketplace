#!/usr/bin/env node
// Reads a Claude Code session log that already exists and shows what each agent used.
// Usage: node evals/usage.mjs <path to session.jsonl>
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { basename, join } from "node:path";

// US$ per million tokens, list price on 2026-12-18.
// Source: https://platform.claude.com/docs/en/about-claude/pricing
const PRICES = {
  "claude-fable-5-2": { input: 8, write5m: 10, write1h: 16, read: 0.2, output: 40 },
  "claude-opus-5-5": { input: 4, write5m: 5, write1h: 8, read: 0.2, output: 20 },
  "claude-sonnet-5-5": { input: 2, write5m: 2.5, write1h: 4, read: 0.1, output: 10 },
  "claude-haiku-5-5": { input: 0.1, write5m: 0.125, write1h: 0.2, read: 0.01, output: 0.5 },
};
const HAIKU_LONG_PROMPT = { input: 0.5, write5m: 0.625, write1h: 1, read: 0.05, output: 2.5 };

const tokens = (usage) => ({
  input: usage.input_tokens ?? 0,
  write: usage.cache_creation_input_tokens ?? 0,
  write1h: usage.cache_creation?.ephemeral_1h_input_tokens ?? 0,
  read: usage.cache_read_input_tokens ?? 0,
  output: usage.output_tokens ?? 0,
});

/** Cost in US$, or null when the model has no price in the table. */
export function costOf(model, usage) {
  const id = Object.keys(PRICES).find((known) => model?.startsWith(known));
  if (!id) return null;
  const t = tokens(usage);
  const isLongHaiku = id === "claude-haiku-5-5" && t.input + t.write + t.read > 100_000;
  const price = isLongHaiku ? HAIKU_LONG_PROMPT : PRICES[id];
  return (
    (t.input * price.input +
      (t.write - t.write1h) * price.write5m +
      t.write1h * price.write1h +
      t.read * price.read +
      t.output * price.output) / 1e6
  );
}

function parse(line) {
  try {
    return JSON.parse(line);
  } catch {
    return null;
  }
}

export function summarize(log) {
  const messages = new Map(); // the log repeats a message while it streams; the last copy is complete
  const times = [];
  for (const line of log.split("\n")) {
    const entry = parse(line);
    const message = entry?.message;
    if (!message?.usage || message.model === "<synthetic>") continue;
    messages.set(message.id, message);
    if (entry.timestamp) times.push(Date.parse(entry.timestamp));
  }
  const total = { turns: messages.size, models: [], input: 0, write: 0, read: 0, output: 0, cost: 0, minutes: 0 };
  for (const { model, usage } of messages.values()) {
    const t = tokens(usage);
    for (const key of ["input", "write", "read", "output"]) total[key] += t[key];
    if (!total.models.includes(model)) total.models.push(model);
    const cost = costOf(model, usage);
    total.cost = cost === null || total.cost === null ? null : total.cost + cost;
  }
  if (times.length) total.minutes = (times.reduce((a, b) => Math.max(a, b)) - times.reduce((a, b) => Math.min(a, b))) / 60_000;
  return total;
}

export function readSession(file) {
  const rows = [{ name: "main session", ...summarize(readFileSync(file, "utf8")) }];
  const folder = file.replace(/\.jsonl$/, "");
  if (!existsSync(folder)) return rows;
  const logs = readdirSync(folder, { recursive: true }).map(String).filter((f) => /^agent-.*\.jsonl$/.test(basename(f)));
  for (const log of logs.sort()) {
    const meta = join(folder, log.replace(/\.jsonl$/, ".meta.json"));
    const name = (existsSync(meta) && parse(readFileSync(meta, "utf8"))?.description) || basename(log, ".jsonl");
    rows.push({ name, ...summarize(readFileSync(join(folder, log), "utf8")) });
  }
  return rows;
}

function print(rows) {
  const k = (n) => `${Math.round(n / 1000)}k`;
  const usd = (n) => (n === null ? "unknown" : `US$ ${n.toFixed(2)}`);
  console.table(
    rows.map((r) => ({
      name: r.name, model: r.models.join(", "), turns: r.turns, minutes: +r.minutes.toFixed(1),
      "cache write": k(r.write), "cache read": k(r.read), output: k(r.output), cost: usd(r.cost),
    })),
  );
  const agents = rows.slice(1);
  const unpriced = agents.filter((r) => r.cost === null).length;
  console.log(`Agents: ${agents.length}, ${usd(agents.reduce((sum, r) => sum + (r.cost ?? 0), 0))}` +
    (unpriced ? ` (${unpriced} without a known price left out)` : "") + ". API list price, estimate.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.argv[2];
  if (!file?.endsWith(".jsonl") || !existsSync(file)) {
    console.error("Usage: node evals/usage.mjs <path to session.jsonl>");
    process.exit(1);
  }
  print(readSession(file));
}
