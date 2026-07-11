---
name: React hooks after early returns
description: Hooks called after conditional early-return statements cause a "Rendered more hooks than during the previous render" crash.
---

## Rule
All React hook calls must appear before any conditional `return` statements in a component function. Hooks called after an early return will be skipped on some renders, violating the rules of hooks.

**Why:** React tracks hooks by call order. If a hook is skipped on one render (because an early return fired) but called on another, the count diverges and React crashes.

**How to apply:** When adding a new hook that depends on data available only after loading (e.g. `currentExercise?.verbId`), place the hook call unconditionally above all early returns, using optional chaining and a fallback value for undefined params, and gate execution with `enabled: condition && !!maybeUndefined` in the query options.
