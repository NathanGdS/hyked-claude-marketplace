# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

---

## What This Is

A Claude Code plugin marketplace implementing **Spec-Driven Development (SDD)** — structured feature planning via User Stories, implementation by worker agents with independent review, and gated finalization. No build system; all components are markdown files.

Registry: `.claude-plugin/marketplace.json` — source of truth for plugin names, versions, and paths.

---

## Plugin Structure

```
plugins/
├── default/          → hyked-default plugin (general utilities)
│   └── skills/
│       ├── commiter/
│       ├── obsidian-note/
│       ├── skill-audit/
│       ├── skill-creator/
│       ├── skill-tester/
│       └── write-prd/
└── dev-team/         → hyked-dev plugin (SDD workflow)
    ├── skills/
    │   ├── shadow-code/
    │   ├── shadow-plan/
    │   ├── shadow-run/
    │   ├── shadow-finish/
    │   ├── shadow-docs/
    │   └── tdd/
    ├── references/       → shadow-contract.md + TDD references
    └── agents/
        ├── code-specialist.md
        ├── shadow-reviewer.md
        └── spec-writer.md
```

Skills are auto-discovered from `SKILL.md` files. Agents are auto-discovered from `agents/*.md` files. Both use YAML frontmatter for registration.

---

## Frontmatter Schemas

**Skill (`SKILL.md`):**
```yaml
---
name: {skill-name}               # same as the folder, e.g., shadow-plan
description: |
  What it does and when to trigger
tags: [tag1, tag2]
---
```

**Agent (`agents/*.md`):**
```yaml
---
name: {agent-name}               # same as the file, e.g., code-specialist
description: What this agent does
model: inherit                   # Antigravity compatible; the skill sets the model per call
subagent: true
mainAgent: false
commandExecutionPolicy: sandbox
---
```

---

## SDD Workflow (Shadow Pipeline)

The `.shadow/` directory is created at runtime — not committed initially.

```
.shadow/
├── counter                          ← last ID used, e.g. "0003"
├── wip/
│   └── 0003-feature-name/
│       ├── root.md                  ← context, mode and story status
│       ├── spec/
│       │   ├── US-1.md
│       │   └── US-2.md
│       └── results/
│           ├── US-1.json            ← written by code-specialist
│           └── US-2.json
└── features/
    └── 0003-feature-name.md         ← archived by shadow-finish
```

Formats, IDs, queues and modes: `plugins/dev-team/references/shadow-contract.md` is the only source. Skills link to it instead of repeating it.

**Pipeline phases:**
1. `/shadow-plan` → the session researches, drafts User Stories, gets approval → writes `root.md` and `spec/`
2. `/shadow-run` → groups stories into queues → one `code-specialist` per queue (or a single agent) → one `shadow-reviewer` per queue → full test suite
3. `/shadow-finish` → the session requires every story `[x]` → archives to `features/` → deletes `wip/`
4. `/shadow-docs` → `spec-writer` reads the archive and changed files → generates Mermaid flow docs
5. `/shadow-code` → runs plan, run and finish with one approval; resumes by ID

**Gate:** `shadow-finish` MUST NOT archive if any `[ ]` or `[~]` remains in `root.md`.

---

## Rules for Adding Skills

1. **TDD discipline is mandatory.** Use `hyked:skill-creator` — it enforces RED-GREEN-REFACTOR. Do not write the skill before testing scenarios without it.
2. **Anti-rationalization tables** — every discipline-enforcing skill needs one. Format:
   ```
   | Rationalization | Why It's Wrong | Required Action |
   ```
3. Place under `plugins/{plugin}/skills/{skill-name}/SKILL.md`.
4. `name` in the frontmatter MUST match the folder. The plugin name adds the prefix in Claude Code (`hyked-dev:`, `hyked-default:`).
5. After changing a shadow skill or agent, run `node --test "evals/*.test.mjs"` and update `evals/scenarios.md`. Paid agent runs need the user's approval.

## Rules for Adding Agents

Agents are executors, not decision-makers. Every agent MUST include:
- **Blocker Criteria** — when to STOP and report, not proceed
- **Anti-Rationalization Table** — prevent skipping gates under pressure
- **Negative Constraints** — explicit list of what the agent must NOT do

Use STRONG language: MUST, STOP, FORBIDDEN, CANNOT, HARD GATE. Avoid: should, consider, try to, optional.

Enforcement words belong at the **beginning** of instructions. "MUST verify before proceeding" not "You should verify before proceeding, this is MUST."

---

## Skill Invocation

Skills are invoked via the Skill tool or `/` command:
```
/shadow-code "Feature Name" --desc="Description"
/shadow-code [FEATURE_ID]                 # resume
/shadow-plan "Feature Name" --desc="Description"
/shadow-run [FEATURE_ID] --mode=parallel|single --parallel=N    # default 2, max 5
/shadow-finish [FEATURE_ID]
/shadow-docs [FEATURE_ID] --dist=[PATH]
/write-prd
```

Skills dispatch agents with `Agent(subagent_type: "hyked-dev:<agent>", model: ...)` in Claude Code and `invoke_subagent` with the unprefixed name in Antigravity.

---

## Commits

Use `hyked:commiter` skill. Conventional Commits format. No "Co-authored-by" or AI metadata in commit messages.
