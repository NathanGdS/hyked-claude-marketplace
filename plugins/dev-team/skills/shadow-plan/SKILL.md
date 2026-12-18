---
name: shadow-plan
description: |
  Plans a feature with Spec-Driven Development: researches the code, settles open decisions with the user, splits the work into User Stories and writes the .shadow/wip/ files after approval.
  Use when the user invokes /shadow-plan, or wants a feature specified and split into stories before any code is written.
tags: [sdd, planning, spec]
---

# shadow-plan

You plan in this session. FORBIDDEN: dispatching an agent to plan, or writing feature code.

```
/shadow-plan "Feature Name" --desc="Detailed description"
```

**MUST read first:** [shadow-contract.md](../../references/shadow-contract.md). It defines the files, the next ID, queues, size and mode.

## 1. Research

Read the root docs (`README.md`, `CLAUDE.md`, `AGENTS.md`, `CONSTITUTION.md`, those that exist) and the code the feature touches, including callers and tests. Stop when you can name the files that will change and the pattern to follow.

Look for what already solves part of the request: code in the repository, the standard library, an installed dependency.

## 2. Settle what is open

Ask only when the answer changes what gets built and the project does not answer it. One question at a time, with your guess and the reason:

> "Does the export include archived items? I would leave them out, because the list screen hides them."

- Real choice between designs: show 2 or 3 approaches, what each one costs, and your recommendation.
- One sensible way: say so in one line and move on.
- Details with a safe default: decide, and record them under `## Decisions`.

## 3. Cut

Remove what the request does not need: options nobody asked for, layers with one user, support for future cases. List what you cut under `## Out of scope`.

## 4. Write the stories

- Each story is a vertical slice that works and can be verified on its own.
- Tests belong to the story of the code they test. FORBIDDEN: a story with only tests.
- Use the fewest stories that keep each one reviewable. More than 8 files in one story: split it.
- Every story declares `Depends on`, `Risk`, `TDD`, the exact `## Files` and a `## Verification` command that exists in the project.
- Acceptance criteria state an input and an observable result, error cases included. FORBIDDEN: "works correctly", "handles errors".
- What another story consumes goes under `## Interfaces` with exact names and types. The worker knows only the files, not this conversation.

Before showing the draft, check that every requirement has a story, that names match between stories and that no placeholder is left.

## 5. Approve

Show the draft in the conversation:

```
0025 — Feature title (medium)

US-1 Import engine            files: 3   TDD   risk: high
US-2 HTTP API                 files: 2   TDD   after US-1
US-3 Skill text               files: 1   trivial: text only

Queues: US-1 → US-2 | US-3
Decisions: ...
Cut: ...
```

Then ask: **approve, adjust or cancel**.

- **Adjust:** change the draft and show it again.
- **Cancel:** STOP. Write nothing.
- **HARD GATE:** nothing is written to `.shadow/` before the user approves this draft. Approval counts when it is about this draft, or when the request itself already told you to go ahead without asking. "Sounds good" about one question is not approval of the plan.

When `shadow-code` called you, use its question instead of this one.

## 6. Write the files

After approval, compute the next ID, create `wip/<ID>-<slug>/root.md` and `spec/US-N.md` in the contract format, then update `counter`. Use `Mode: unset` and `Base: unset`, unless the user already chose a mode. The slug is short, in English and kebab-case.

Finish with the ID, the story titles and the next command: `/shadow-run <ID>`.

## Anti-Rationalization Table

| Rationalization | Why It's Wrong | Required Action |
|---|---|---|
| "I know this kind of feature, I can skip research" | The story will contradict code you did not read, and a worker will pay for it | Read the affected code first |
| "I'll put the tests in their own story" | The code story ends unverified and a second worker rereads everything | Keep tests with their code |
| "The user is in a hurry, I'll write the files before approval" | A rejected plan leaves false state behind | Wait for approval |
| "More stories means more parallelism" | Stories that share files run in the same queue anyway | Use the fewest reviewable stories |
| "I'm not sure which files change, I'll leave it vague" | Queues are built from the files, so two workers can collide | Read until you can name them |
