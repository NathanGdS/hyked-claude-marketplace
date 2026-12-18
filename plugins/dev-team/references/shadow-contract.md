# Shadow contract

State, ID, queue and mode rules shared by every shadow skill. Follow them exactly: another session resumes from these files alone.

## Layout

```
.shadow/                       never committed
├── counter                    last ID used, 4 digits
├── wip/0025-feature-name/
│   ├── root.md                edited only by the main session
│   ├── spec/US-1.md
│   └── results/US-1.json      written only by the worker that owns the story
└── features/0025-feature-name.md
```

**Next ID** = max(`counter`, highest 4-digit prefix in `wip/` and `features/`) + 1. A missing `counter` counts as 0. Write `counter` only after the user approves the plan.

## root.md

```markdown
# 0025 — Feature title

Size: small | medium | large
Mode: unset | parallel | single
Base: unset | <commit before the first story>

## Goal
## Decisions
## Context
## Constraints
## Out of scope
## Stories
- [ ] US-1: Title
```

`[ ]` pending, `[x]` reviewed and approved, `[~]` blocked.

## spec/US-N.md

```markdown
# US-1: Title

Depends on: none | US-2, US-3
Risk: normal | high
TDD: required | trivial: <reason>

## Files
- create: path
- modify: path
- test: path

## Behavior
## Acceptance criteria
## Interfaces
Consumes: ...
Produces: ...

## Verification
`command` → expected result
```

- `Risk: high` when the story touches login, permissions, secrets, payment, migrations or data deletion.
- `TDD: trivial` only for text, style, renames or configuration without logic. In doubt, `required`.

## results/US-N.json

```json
{
  "us": "US-1",
  "status": "done",
  "commit": "abc1234",
  "files_changed": ["src/cart.js", "test/cart.test.js"],
  "tests": { "command": "node --test test/cart.test.js", "result": "3 passed" },
  "shortcuts": [],
  "notes": ""
}
```

`status` is `done` or `blocked`. When blocked, `commit` is `null` and `notes` holds the reason. After a correction, `commit` is the latest commit.

## Queues

1. Link two stories when one depends on the other, directly or not, or when the same path appears in both `## Files`.
2. Each linked group is one queue. A story linked to nothing is a queue of its own.
3. Order a queue by dependencies, then by story number.
4. Circular dependency: STOP and show the cycle.

One worker takes at most 3 stories. A new worker continues a longer queue.

## Mode

- One queue: `single`. Do not ask.
- More than one: recommend `parallel` when the stories outside the largest queue are at least 1/3 of the total; otherwise `single`.

## Size

- `small`: 1 story, up to 2 files not counting tests, `Risk: normal`.
- `medium`: up to 5 stories.
- `large`: more than 5.

## Resume

| Story in root.md | Result file | Action |
|---|---|---|
| `[x]` or `[~]` | any | skip |
| `[ ]` | `done` | send to review, do not implement again |
| `[ ]` | `blocked` | mark `[~]` |
| `[ ]` | none | implement |

When a user unblocks a `[~]` story, set it back to `[ ]` and delete its result file.
