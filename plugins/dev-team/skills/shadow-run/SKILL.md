---
name: shadow-run
description: |
  Implements the pending User Stories of a feature in .shadow/wip/, with parallel workers or a single agent, reviews the result and runs the full test suite.
  Use when the user invokes /shadow-run, or wants a planned shadow feature implemented or resumed.
tags: [sdd, execution, implementation]
---

# shadow-run

You coordinate in this session. Workers write the code, reviewers read it, and only you edit `root.md`.

```
/shadow-run [FEATURE_ID] [--mode=parallel|single] [--parallel=N]
```

`N` is the number of workers at the same time: default 2, maximum 5.

**MUST read first:** [shadow-contract.md](../../references/shadow-contract.md). It defines the files, queues, mode, size and resume rules.

## 1. Prepare

1. Find the feature in `.shadow/wip/`. No ID and more than one feature: ask which one.
2. **Old format:** if the folder has `spec_state.json` or `spec/root.md`, STOP. Start no agent and change no file. Tell the user that it came from a version before 0.3.0, and that they can finish it with that version or plan it again with `/shadow-plan`.
3. Read `root.md` and the specs of the `[ ]` stories, and apply the **Resume** table. No `[ ]` left: skip to step 5, because the last run may have stopped before the full test suite.
4. Files of those stories with uncommitted changes: STOP and ask. They may be the user's work or the rest of an interrupted run.
5. On `main` or `master`, create `feature/<ID>-<slug>`.
6. If `Base` is `unset`, write the current commit there.

## 2. Queues and mode

Build the queues from the `[ ]` stories. Choose the mode in this order:

1. the `--mode` flag;
2. `Mode` already set in `root.md`;
3. one queue: `single`, say so and go on;
4. otherwise ask, with the recommendation from the contract:

> "There are 2 independent queues: US-1 → US-2 → US-3 and US-4 → US-5. How do you want to run it?
> **Parallel** (recommended): 2 workers, finishes sooner.
> **Single agent:** one worker at a time, in order. Similar cost, slower, easier to follow."

Write the choice to `Mode`.

## 3. Dispatch the workers

- **Parallel:** one worker per queue, up to `N`, all in the same message. Start the next queue when one ends.
- **Single:** one worker at a time, through the queues in order.
- **At most 3 stories per worker.** Skip those that already have a `done` result: they go straight to review. A new worker takes the next block. In single mode, prefer to switch where a queue ends.

| Role | Claude Code `Agent` | Model in Claude Code |
|---|---|---|
| Worker | `hyked-dev:code-specialist` | `sonnet` |
| Reviewer | `hyked-dev:shadow-reviewer` | `sonnet`; `opus` if any story in the diff is `Risk: high` |
| Last attempt | `hyked-dev:code-specialist` | `opus` |

MUST pass `model` in every Claude Code call; without it the agent inherits the model of this session, which usually costs more. In Antigravity, use `invoke_subagent` with the same names without `hyked-dev:` and no model.

The worker prompt has only:

```
Feature folder: <absolute path of wip/ID-slug>
Stories, in order: US-1, US-2, US-3
References folder: <absolute path of this plugin's references/>
Result format: "results/US-N.json" in <references>/shadow-contract.md
Already done, do not redo: <stories or none>
```

FORBIDDEN: pasting specs or code in the prompt. The worker reads them from disk.

Tell the user which workers started and with which stories. Then wait for their notifications; do not poll, and do not do their work meanwhile.

## 4. Review

When a worker ends, read its result files. Mark `blocked` stories `[~]` and do not start stories that depend on them. Review when the queue has no story left to run.

No finished story: nothing to review. Otherwise, write their diff to `results/review-<n>.diff`:

```
git diff <Base>..HEAD -- <files_changed of those stories>
```

- **Parallel:** one reviewer per queue, as soon as that queue ends.
- **Single:** one reviewer, after the last worker.
- **`small` feature:** no reviewer. Read the diff yourself against the spec, with the criteria in [shadow-reviewer.md](../../agents/shadow-reviewer.md).

The reviewer gets paths only: the diff, the specs, the result files and `root.md`.

**PASS:** mark the stories `[x]` at once and pass on the minor findings in the summary.

**FAIL:** mark `[x]` the stories without critical or important findings. For the others:

1. Send the findings to the **same worker** that wrote the story: `SendMessage` in Claude Code, `send_message` in Antigravity. It already has the context. If it can no longer be reached, start a new one with the findings and the story.
2. Send the same reviewer only the correction: `git diff <last reviewed commit>..HEAD -- <files>`.
3. Still failing after 2 rounds: one new worker on the last-attempt model, then one more review.
4. Still failing: mark `[~]` and tell the user the reason. Its commits stay; the user decides what to do with them.

## 5. Verify everything

With no worker running, run the project's build and full test suite, and show the real output. In a `large` feature, also check that what each queue produces matches what the others consume.

A failure goes back to the worker that owns the file, under the same limits as step 4. A failure that already existed at `Base`: say so and do not fix it.

## 6. Report

Stories approved and blocked, commits, build and test results, shortcuts taken, minor findings. Next command: `/shadow-finish <ID>`, or what is needed to unblock.

## Anti-Rationalization Table

| Rationalization | Why It's Wrong | Required Action |
|---|---|---|
| "I'll fix it myself, it's quick" | You would fill this context and skip the review | Send it to the worker |
| "The correction is small, no need to review it" | Corrections break things too | Send the correction diff to the reviewer |
| "One worker per story is safer" | Each one rereads the project, which is the main waste | One worker per queue |
| "The worker said the tests pass" | It ran only its own tests | Run the full suite |
| "I'll update root.md at the end" | An interruption loses the state | Update it after each verdict |
| "The user seems to want parallel, I won't ask" | The choice changes time and how easy it is to follow | Ask when there is more than one queue |
