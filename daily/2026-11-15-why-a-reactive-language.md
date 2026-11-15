---
title: "Why a new language when Solid already has a compiler?"
slug: why-a-reactive-language
date: 2026-11-15T00:00:00+05:30
authors: [abeeshake]
tags: [note]
---

Solid already has a compiler. It compiles JSX and can reject some invalid programs before runtime.

Yet there is a new experiment, [ReactiveScript](https://github.com/solidjs/reactivescript), that models reactive state more explicitly so the compiler can enforce stricter rules around writes, ownership, and failures.

<!-- truncate -->

Why a new language? Clankers are a different kind of intelligence. Like calculators, they do some things well and struggle with others. Remembering a rule from a paragraph is different from getting an error every time you break it.

```text
write code --> check --> error
    ^                      |
    +------- revise -------+
```

They seem particularly useful when they can compose things under constraints and get precise feedback. [Axiom's Stacks Project formalization](https://axiommath.ai/research/the-stacks-project-formalized/) is an example: agents build on definitions and theorems in Lean, and the checker verifies their proofs. Keeping those definitions consistent still required deliberate coordination.

ReactiveScript gives agents more of that feedback before execution. A write in a derivation becomes a compiler error. Ryan calls the motivation ["strictness. Not purely ergonomics."](https://hackmd.io/@0u1u3zEAQAO0iYWVAStEvw/BktlDvq9R)

The new language still uses Solid for rendering:

```text
.rx source
    |
check rules + lower
    |
Oxc AST --> Solid compiler --> JavaScript
```

The human gets explicit rules to read. The clanker gets rules it can compose and feedback when it gets them wrong.

I think we'll see more languages built around a particular domain this way. Rust's ownership and borrow checking are a useful precedent: model the constraint in the language, then make the compiler check it.

For the technical details, I wrote a [walkthrough of ReactiveScript's AST handoff to Solid](/reactivescript-solid-ast), with code and ASCII diagrams.
