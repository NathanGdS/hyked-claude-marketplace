---
name: shadow-docs
description: |
  Generates technical documentation with Mermaid diagrams for a feature archived in .shadow/features/.
  Use when the user invokes /shadow-docs, or wants the flow of a finished shadow feature documented.
tags: [sdd, documentation, flow]
---

# shadow-docs

```
/shadow-docs [FEATURE_ID] [--dist=PATH]
```

`--dist` defaults to `./docs`.

1. Find `.shadow/features/<ID>-*.md`. No ID: use the highest one and say which. Not found: STOP and say so.
2. Get the files from `## Files changed`. Archives written before 0.3.0 may not have it: use the paths cited in the text, or ask the user for the list. FORBIDDEN: guessing files.
3. Dispatch one `spec-writer`: in Claude Code, `Agent` with `subagent_type: "hyked-dev:spec-writer"` and model `sonnet`; in Antigravity, `invoke_subagent` with `spec-writer` and no model.

```
Archive: <absolute path>
Files to read: <paths>
Output: <dist>/<ID>-<slug>-flow.md
```

4. Check that the output file exists and cites only files that exist. Report its path.
