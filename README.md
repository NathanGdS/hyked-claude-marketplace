# Hyked Marketplace

> A zero-build, markdown-native plugin suite for **Google Antigravity** and **Claude Code** that extends your workflow with **Spec-Driven Development (SDD)**, productivity utilities, knowledge management, and constitutional governance — all discoverable as plain markdown files with YAML frontmatter.

---

## Why This Exists

Traditional AI coding assistants jump straight into implementation. Hyked flips that model: **spec first, code second**. Every feature is decomposed into approved User Stories before a single line is written. Worker agents implement the stories, a separate reviewer checks them, and hard gates prevent incomplete work from being merged.

No build system. No dependencies. Just markdown files that Antigravity and Claude Code auto-discover.

## Installation (Antigravity)

Install individual plugins directly from GitHub or a local clone using `agy`:

```bash
agy plugin install https://github.com/NathanGdS/hyked-claude-marketplace/tree/master/plugins/dev-team
agy plugin install https://github.com/NathanGdS/hyked-claude-marketplace/tree/master/plugins/default
agy plugin install https://github.com/NathanGdS/hyked-claude-marketplace/tree/master/plugins/constitution
```

Or clone the repository and open it in Antigravity — `.agents/plugins.json` registers `./plugins` for automatic workspace discovery.

---

## Quick Start

```
/shadow-code "Add user authentication" --desc="OAuth2 login with Google and GitHub"
```

It plans the feature, asks for one approval, implements, reviews and archives. To resume an interrupted feature: `/shadow-code 0003`.

To control each step yourself:

```
/shadow-plan "Add user authentication" --desc="OAuth2 login with Google and GitHub"
/shadow-run                          # asks: parallel workers or a single agent
/shadow-finish                       # checks every story and archives
/shadow-docs                         # generates Mermaid flow diagrams
```

> Migrating from 0.2.0: `/shadow-nano` is now `/shadow-code`, and the files in `.shadow/wip/` changed format. Finish open features before updating. Archived features keep working.

---

## Plugins

### hyked-dev — Spec-Driven Development Toolkit

The core SDD engine. Manages the `.shadow/` workspace, orchestrates parallel agents, and enforces quality gates.

**Skills:**

| Command | What It Does |
|---|---|
| `/shadow-code` | Runs plan, run and finish in one command, with one approval. Also resumes by ID |
| `/shadow-plan` | Researches the code, splits the feature into User Stories and writes the specs after approval |
| `/shadow-run` | Implements the stories with parallel workers or a single agent, reviews them and runs the full suite |
| `/shadow-finish` | Requires every story `[x]`, archives to `features/`, deletes `wip/` |
| `/shadow-docs` | Reads the archive and the changed files, generates Mermaid flow docs |
| `/tdd` | Enforces red-green-refactor discipline |

**Agents:**

| Agent | Model in Claude Code | Role |
|---|---|---|
| `code-specialist` | sonnet (opus on the last attempt) | Implements a queue of up to 3 related stories with TDD |
| `shadow-reviewer` | sonnet (opus for high-risk stories) | Reviews the diff of a queue, read-only |
| `spec-writer` | sonnet | Writes documentation from an archived feature |

The skill sets the model in each call. The agent files keep `model: inherit`, which is what Antigravity uses.

**How stories are split:** stories that depend on each other or change the same file form a queue. Each worker takes a queue, so it reads the code once. Small features use one worker, and the session reviews the result.

### hyked-default — General-Purpose Skills

Productivity, knowledge management, and cross-tool utilities.

| Command | What It Does |
|---|---|
| `/commiter` | Creates atomic conventional commits |
| `/obsidian-note` | Converts text into Obsidian markdown notes |
| `/skill-audit` | Audits third-party skills/plugins before install and scans installed skills against known malware campaigns |
| `/skill-creator` | Creates new skills with TDD discipline |
| `/skill-tester` | Tests skills against anti-rationalization scenarios |
| `/write-prd` | Generates a PRD from client brief with mandatory interview + repo exploration |

### hyked-constitution — Architectural Rule Enforcement

Bootstraps and enforces a per-project `CONSTITUTION.md` / `AMENDMENTS.md` pair. A deterministic
Node.js hook blocks clear-cut violations and silent self-edits; a skill handles nuanced judgment
calls and the amendment process.

| Command | What It Does |
|---|---|
| `constitution-init` | Interviews the user, bootstraps `CONSTITUTION.md` + `AMENDMENTS.md`, stages both |
| `constitution-keeper` | Enforces every article before code changes; runs the amendment interview if the user insists on proceeding past a violation |

**Hook:** `constitution-guard.js` (plain Node.js, zero dependencies) runs on every `edit_file`/`write_file` in Antigravity (and `Edit`/`Write`/`MultiEdit` in Claude Code). No-ops instantly in any project without a `CONSTITUTION.md`. Denies edits that match a `Forbidden Patterns` row, and denies silent edits to `CONSTITUTION.md` itself unless `AMENDMENTS.md` already has a same-day entry for the changed article.

---

## The `.shadow/` Workspace

Created at runtime, never committed. Tracks feature lifecycle:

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

**Hard Gate:** `shadow-finish` refuses to archive while any story in `root.md` is pending (`[ ]`) or blocked (`[~]`).

File formats, IDs and queue rules are in [shadow-contract.md](plugins/dev-team/references/shadow-contract.md).

---

## Project Structure

```
.
├── .claude-plugin/
│   └── marketplace.json              ← Plugin registry (source of truth)
├── plugins/
│   ├── default/                      ← hyked-default plugin
│   │   └── skills/
│   │       ├── commiter/
│   │       ├── obsidian-note/
│   │       ├── skill-audit/
│   │       ├── skill-creator/
│   │       ├── skill-tester/
│   │       └── write-prd/
│   └── dev-team/                     ← hyked-dev plugin
│       ├── skills/
│       │   ├── shadow-code/
│       │   ├── shadow-plan/
│       │   ├── shadow-run/
│       │   ├── shadow-finish/
│       │   ├── shadow-docs/
│       │   └── tdd/
│       ├── references/               ← Shared reference docs for agents
│       │   ├── shadow-contract.md    ← State, IDs, queues and modes
│       │   ├── tests.md
│       │   ├── mocking.md
│       │   ├── refactoring.md
│       │   ├── interface-design.md
│       │   └── deep-modules.md
│       └── agents/
│           ├── code-specialist.md
│           ├── shadow-reviewer.md
│           └── spec-writer.md
│   └── constitution/                 ← hyked-constitution plugin
│       ├── skills/
│       │   ├── constitution-init/
│       │   └── constitution-keeper/
│       └── hooks/
│           ├── hooks.json
│           ├── constitution-guard.js
│           └── __tests__/
├── evals/                            ← Free checks for the shadow skills
├── CLAUDE.md                         ← Development conventions
└── README.md
```

---

## Adding a Skill

1. Create `plugins/{plugin}/skills/{skill-name}/SKILL.md`
2. Add YAML frontmatter:
   ```yaml
   ---
   name: {skill-name}               # same as the folder
   description: |
     What it does and when to trigger
   tags: [tag1, tag2]
   ---
   ```
3. Use `hyked:skill-creator` to enforce TDD — test scenarios **before** writing the skill
4. Add an anti-rationalization table if the skill enforces discipline:
   ```
   | Rationalization | Why It's Wrong | Required Action |
   ```

## Adding an Agent

Create `plugins/{plugin}/agents/{name}.md` with frontmatter:

```yaml
---
name: {agent-name}     # same as the file
description: What this agent does
model: inherit         # the skill picks the model in each call
subagent: true
mainAgent: false
commandExecutionPolicy: sandbox
---
```

Every agent **MUST** include:
- **Blocker Criteria** — when to STOP and report, not proceed
- **Anti-Rationalization Table** — prevent skipping gates under pressure
- **Negative Constraints** — explicit list of what the agent must NOT do

Use enforcement language: MUST, STOP, FORBIDDEN, CANNOT, HARD GATE. Avoid: should, consider, try to, optional.

---

## Architecture Principles

- **Markdown-native** — skills and agents are plain `.md` files with YAML frontmatter
- **Auto-discovery** — no registration needed beyond file placement
- **Spec-first** — features are planned and approved before implementation
- **Few agents, used well** — one worker per queue of related stories, one reviewer per queue
- **Gated finalization** — incomplete work cannot be archived
- **Zero build** — no compilation, no dependencies, no tooling

---

## License

MIT
