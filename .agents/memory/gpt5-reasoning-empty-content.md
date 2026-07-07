---
name: gpt-5 reasoning models return empty content
description: Why gpt-5-mini/gpt-5 sometimes return empty completions and how to make them reliable
---

# gpt-5 reasoning models can return empty content

gpt-5 / gpt-5-mini (and other gpt-5.x) are **reasoning models**. With a small
`max_completion_tokens`, the model can spend the entire budget on internal
reasoning tokens and return `finish_reason: "length"` with `content: ""` — an
empty completion, no error thrown.

**Symptom:** short-output tasks (e.g. "write one sentence") intermittently return
empty strings; requests are slow (10–20s) because reasoning runs at default effort.

**Fix (verified reliable + fast, ~1s):**
- Set `reasoning_effort: "minimal"` (or `"low"`) on the chat completion
- Keep `max_completion_tokens` modest (512 was plenty for a one-sentence task)

**Why:** default reasoning effort burns tokens and latency on tasks that need no
reasoning; capping effort leaves budget for the actual output and cuts latency
dramatically.

**How to apply:** for any short-form generation on gpt-5.x via the Replit AI
proxy (chat.completions), pass `reasoning_effort: "minimal"`. Do NOT pass
`temperature` (gpt-5 rejects it) and use `max_completion_tokens` (not `max_tokens`).
Note the proxy also needs a non-trivial token budget — 100 tokens yields empty
output even with minimal effort.
