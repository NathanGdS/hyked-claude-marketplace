---
name: shadow-finish
description: |
  Closes a shadow feature: checks that every User Story was approved, writes the archive in .shadow/features/ and removes the WIP folder.
  Use when the user invokes /shadow-finish, or wants a completed shadow feature archived.
tags: [sdd, finalization, archive]
---

# shadow-finish

You do this in the session, without agents.

```
/shadow-finish [FEATURE_ID]
```

Formats: [shadow-contract.md](../../references/shadow-contract.md).

1. **Find** the feature in `.shadow/wip/`. No ID and more than one feature: ask which one. If it has `spec_state.json` or `spec/root.md`, STOP: it came from a version before 0.3.0 and must be finished with that version.

   **HARD GATE:** every story in `root.md` MUST be `[x]`. With any `[ ]` or `[~]`, STOP, list them and change nothing. FORBIDDEN: marking a story yourself to pass the gate.

2. **Collect** commits and changed files from `results/*.json`, and search the changed files that still exist for `shortcut:`.

3. **Write** `.shadow/features/<ID>-<slug>.md`:

```markdown
# 0025 — Feature title

Completed: YYYY-MM-DD

## Summary
## Decisions
## Stories
## Commits
## Files changed
## Open shortcuts
```

   `Files changed` has one path per line, without duplicates. `Open shortcuts` has `path:line — limit, when to upgrade`, or `none`.

4. **Read the archive back.** It MUST exist and list every story. If not, STOP and keep the WIP folder.

5. **Delete** only `.shadow/wip/<ID>-<slug>/`. Do not touch `counter` or the code.

6. **Report** the archive path and open shortcuts. Suggest `/shadow-docs <ID>` if a flow document would help.
