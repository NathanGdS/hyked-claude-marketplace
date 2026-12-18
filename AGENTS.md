# AGENTS.md

This file provides guidance to **Google Antigravity** (and other AI coding agents) when working in this repository.

---

## What This Is

A multi-plugin repository implementing **Spec-Driven Development (SDD)** — structured feature planning via User Stories, implementation by worker subagents with independent review, constitutional governance hooks, and gated finalization. No build system; components are markdown files with YAML frontmatter and a zero-dependency Node.js hook.

Workspace plugin discovery: `.agents/plugins.json` registers `./plugins` so opening this repository in Antigravity automatically discovers all three plugins.

---

## Plugin Structure

```text
plugins/
├── default/                    → hyked-default plugin (general utilities)
│   ├── plugin.json
│   └── skills/
│       ├── commiter/
│       ├── obsidian-note/
│       ├── skill-creator/
│       ├── skill-tester/
│       └── write-prd/
├── dev-team/                   → hyked-dev plugin (SDD workflow)
│   ├── plugin.json
│   ├── references/
│   ├── skills/
│   │   ├── shadow-code/
│   │   ├── shadow-plan/
│   │   ├── shadow-run/
│   │   ├── shadow-finish/
│   │   ├── shadow-docs/
│   │   └── tdd/
│   └── agents/
│       ├── code-specialist.md
│       ├── shadow-reviewer.md
│       └── spec-writer.md
└── constitution/               → hyked-constitution plugin (governance)
    ├── plugin.json
    ├── hooks.json              ← Antigravity PreToolUse hook (root)
    ├── skills/
    │   ├── constitution-init/
    │   └── constitution-keeper/
    └── hooks/
        ├── hooks.json          ← Claude Code PreToolUse hook
        ├── constitution-guard.js
        └── __tests__/
```

---

## Antigravity Conventions

- **Skill `name`**: Must match its parent directory name (`skills/<name>/SKILL.md`, e.g., `shadow-plan`, `commiter`).
- **Agent `name`**: Lowercase `kebab-case` without colons (`code-specialist`, `shadow-reviewer`, `spec-writer`). Avoid built-in agent names (`self`, `browser`, `research`, `deepagent`, `review-agent`).
- **Agent `model`**: Use Antigravity tiers (`inherit`, `flash_lite`, `flash`, `pro`).
- **Agent `tools`**: Use exact Antigravity tool names (`read_file`, `edit_file`, `write_file`, `run_command`, `ask_question`, `send_message`).
- **Hooks**: Native Antigravity plugins read `hooks.json` from `<plugin-root>/hooks.json` and use `edit_file|write_file` matchers with camelCase JSON stdin/stdout (`{"decision":"deny","reason":"..."}`).

## Validation

Run before committing changes:

```bash
agy plugin validate ./plugins/default
agy plugin validate ./plugins/dev-team
agy plugin validate ./plugins/constitution
node --test ./plugins/constitution/hooks/__tests__/constitution-guard.test.js
node --test "evals/*.test.mjs"
```

The shadow skills share one contract: `plugins/dev-team/references/shadow-contract.md`.

## Commits

Use the `commiter` skill. Conventional Commits format. No `Co-authored-by` or AI metadata in commit messages.
