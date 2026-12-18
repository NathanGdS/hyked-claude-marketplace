// Free checks over the text of the shadow skills and agents. No agent or model is called.
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repo = join(dirname(fileURLToPath(import.meta.url)), "..");
const plugin = join(repo, "plugins", "dev-team");
const read = (...path) => readFileSync(join(plugin, ...path), "utf8").replace(/\r\n/g, "\n");
const skill = (name) => read("skills", name, "SKILL.md");
const agent = (name) => read("agents", `${name}.md`);
const bytes = (text) => Buffer.byteLength(text);
const frontmatterName = (text) => text.match(/^---\n[\s\S]*?^name: *(\S+)$[\s\S]*?^---$/m)?.[1];
const skills = readdirSync(join(plugin, "skills"));
const agents = readdirSync(join(plugin, "agents")).map((f) => f.replace(/\.md$/, ""));

describe("every component", () => {
  for (const name of skills) {
    test(`skill ${name} is named after its folder`, () => assert.equal(frontmatterName(skill(name)), name));
    test(`skill ${name} links only to references that exist`, () => {
      for (const [, file] of skill(name).matchAll(/references\/([\w-]+\.md)/g))
        assert.ok(existsSync(join(plugin, "references", file)), file);
    });
  }
  for (const name of agents) {
    test(`agent ${name} is named after its file`, () => assert.equal(frontmatterName(agent(name)), name));
    test(`agent ${name} works in Antigravity and cannot be a main agent`, () => {
      for (const line of ["model: inherit", "subagent: true", "mainAgent: false", "commandExecutionPolicy: sandbox"])
        assert.ok(agent(name).includes(`\n${line}\n`), line);
      assert.doesNotMatch(agent(name), /^tools:/m);
    });
    test(`agent ${name} has the required sections`, () => {
      for (const title of ["Blocker Criteria", "Anti-Rationalization Table", "Negative Constraints"])
        assert.match(agent(name), new RegExp(`^## ${title}$`, "m"));
    });
  }
});

describe("size limits, in bytes", () => {
  const limits = [
    [5000, "references/shadow-contract.md"],
    [6000, "skills/shadow-plan/SKILL.md"],
    [9000, "skills/shadow-run/SKILL.md"],
    [4000, "agents/code-specialist.md"],
    [3500, "agents/shadow-reviewer.md"],
    [2500, "skills/shadow-finish/SKILL.md"],
    [2500, "skills/shadow-code/SKILL.md"],
  ];
  for (const [limit, file] of limits)
    test(`${file} fits in ${limit}`, () => {
      const size = bytes(read(file));
      assert.ok(size <= limit, `${size} bytes`);
    });
});

const RATIONALIZATIONS = "| Rationalization | Why It's Wrong | Required Action |";

describe("shadow-contract", () => {
  test("defines every file format and rule the skills share", () => {
    const text = read("references", "shadow-contract.md");
    for (const part of ["counter", "root.md", "spec/US-N.md", "results/US-N.json", "Depends on:", "Risk:", "TDD:", "## Queues", "## Mode", "## Size", "## Resume"])
      assert.ok(text.includes(part), part);
    for (const mark of ["`[ ]`", "`[x]`", "`[~]`"]) assert.ok(text.includes(mark), mark);
  });
  test("its JSON example is valid", () => {
    const json = read("references", "shadow-contract.md").match(/```json\n([\s\S]*?)```/)[1];
    assert.deepEqual(Object.keys(JSON.parse(json)), ["us", "status", "commit", "files_changed", "tests", "shortcuts", "notes"]);
  });
});

describe("shadow-plan", () => {
  test("runs in the session and reads the contract", () => {
    assert.match(skill("shadow-plan"), /\.\.\/\.\.\/references\/shadow-contract\.md/);
    assert.doesNotMatch(skill("shadow-plan"), /spec-architect/);
    assert.ok(!agents.includes("spec-architect"));
  });
  test("has an anti-rationalization table", () => assert.ok(skill("shadow-plan").includes(RATIONALIZATIONS)));
});

describe("shadow-run", () => {
  test("reads the contract and has an anti-rationalization table", () => {
    assert.match(skill("shadow-run"), /\.\.\/\.\.\/references\/shadow-contract\.md/);
    assert.ok(skill("shadow-run").includes(RATIONALIZATIONS));
  });
  test("calls the agents by their plugin name and sets every model", () => {
    const text = skill("shadow-run");
    for (const part of ["hyked-dev:code-specialist", "hyked-dev:shadow-reviewer", "`sonnet`", "`opus`", "SendMessage", "send_message"])
      assert.ok(text.includes(part), part);
  });
  test("offers both modes", () => {
    for (const flag of ["--mode=parallel|single", "--parallel=N"]) assert.ok(skill("shadow-run").includes(flag), flag);
  });
  test("detects the old formats", () => {
    for (const part of ["spec_state.json", "spec/root.md"]) assert.ok(skill("shadow-run").includes(part), part);
  });
});

describe("code-specialist", () => {
  test("commits only its own files, without co-authors", () => {
    const text = agent("code-specialist");
    for (const part of ["`git add -A`", "Co-Authored-By", "`.shadow/`", "shortcut:"]) assert.ok(text.includes(part), part);
  });
});

describe("parallel workers in one folder", () => {
  test("a failure in a file being edited by another worker is retried before blocking", () =>
    assert.ok(agent("code-specialist").includes("wait a minute and run it again, up to 3 times")));
  test("blocked stories are handled when each worker ends, not only at the end of the queue", () =>
    assert.ok(skill("shadow-run").includes("When a worker ends, read its result files.")));
});

describe("shadow-reviewer", () => {
  test("has a fixed output and asks for a concrete case", () => {
    for (const part of ["Spec: PASS | FAIL", "Quality: PASS | FAIL", "Case:", "Not verified:"])
      assert.ok(agent("shadow-reviewer").includes(part), part);
  });
});

describe("shadow-finish and shadow-docs", () => {
  test("finish writes every section of the archive, in the session", () => {
    for (const title of ["Summary", "Decisions", "Stories", "Commits", "Files changed", "Open shortcuts"])
      assert.ok(skill("shadow-finish").includes(`## ${title}`), title);
    assert.doesNotMatch(skill("shadow-finish"), /spec-archivist/);
    assert.ok(!agents.includes("spec-archivist"));
  });
  test("docs reads the list of files that finish writes", () => {
    for (const part of ["## Files changed", "hyked-dev:spec-writer", "`sonnet`"]) assert.ok(skill("shadow-docs").includes(part), part);
  });
});

describe("shadow-code", () => {
  test("replaces shadow-nano", () => {
    assert.ok(skills.includes("shadow-code"));
    assert.ok(!skills.includes("shadow-nano"));
  });
  test("follows the three skills instead of repeating them", () => {
    for (const name of ["shadow-plan", "shadow-run", "shadow-finish"]) assert.ok(skill("shadow-code").includes(name), name);
  });
});

describe("repository docs", () => {
  test("versions match in every manifest", () => {
    const market = JSON.parse(readFileSync(join(repo, ".claude-plugin", "marketplace.json"), "utf8"));
    const entry = market.plugins.find((p) => p.name === "hyked-dev");
    const versions = [market.version, entry.version, JSON.parse(read("plugin.json")).version];
    assert.deepEqual(versions, ["0.3.0", "0.3.0", "0.3.0"]);
  });
  test("no doc mentions a removed component", () => {
    for (const doc of ["CLAUDE.md", "AGENTS.md", "README.md"]) {
      const text = readFileSync(join(repo, doc), "utf8").replace(/^> Migrating[\s\S]*?\n\r?\n/m, "");
      assert.doesNotMatch(text, /shadow-nano|nano-(plan|run|finish)|spec-architect|spec-archivist|review-agent\.md/, doc);
    }
  });
});
