---
name: shadow-code
description: |
  Runs the whole shadow pipeline in one command: plan, approval, implementation with review, and archive. Also resumes a feature from where it stopped.
  Use when the user invokes /shadow-code, asks to "run the full shadow pipeline", or wants a feature planned and implemented end to end with Spec-Driven Development.
tags: [sdd, pipeline, planning, execution]
---

# shadow-code

```
/shadow-code "Feature Name" --desc="Description" [--mode=parallel|single] [--parallel=N]
/shadow-code <FEATURE_ID>
```

You run the three skills below in order, in this session. MUST read each one when its step begins and follow all its gates. FORBIDDEN: delegating the pipeline itself to an agent.

1. [shadow-plan](../shadow-plan/SKILL.md)
2. [shadow-run](../shadow-run/SKILL.md)
3. [shadow-finish](../shadow-finish/SKILL.md)

## One question

After the draft, ask once, with approval and mode together, and mark the mode the contract recommends:

- **Approve, parallel workers**
- **Approve, single agent**
- **Adjust**
- **Cancel**

With one queue, or with `--mode` given, offer only approve, adjust and cancel. If the request already allowed you to go ahead without asking, show the draft and use the recommended mode.

Write the choice to `Mode` and go on to the run without another approval.

## Resume

With an ID, read the files and start at the right step:

| State | Start at |
|---|---|
| Folder in `wip/` with any `[ ]` | run |
| Folder in `wip/`, all `[x]` | run, step 5 (full verification), then finish |
| Any `[~]` and no `[ ]` | STOP: list the reasons and ask how to unblock |
| Already in `features/` | nothing to do; say so |

## Before finishing

**HARD GATE:** go to finish only with every story `[x]` and the full build and tests passing, apart from failures that already existed at `Base`. Otherwise STOP and report what is missing.

End with one summary: what was built, commits, test results, open shortcuts and the archive path.
