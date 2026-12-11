---
title: "A Lean function takes one argument at a time, so `Nat.add 2` is itself a function"
slug: lean-day-1-types-and-terms
date: 2026-12-10T21:00:00+00:00
authors: [abeeshake]
tags: [til, lean]
---

`Nat.add` is not `Nat × Nat → Nat`. It is `Nat → Nat → Nat`: feed it one number and you
get back a function, because `→` is right-associative, so that type reads
`Nat → (Nat → Nat)`.

That was day 1 of *The Hitchhiker's Guide to Logical Verification* (2023 edition),
chapter 1, "Types and Terms". The habit worth keeping is small: ask Lean for a term's
**type** before asking it for a value.

<!--truncate-->

## `#check` gives types, `#eval` gives values

`#check` is a diagnostic command: it prints the type of a term and does not compute it.
`#eval` actually runs the term and prints the value.

`Nat.add` adds two natural numbers, but its type is not written `Nat × Nat → Nat`, it is
written `Nat → Nat → Nat`. Read the arrow as "takes the thing on the left, returns the
thing on the right", and read `→` as right-associative, so `Nat → Nat → Nat` means
`Nat → (Nat → Nat)`: a function that eats one number and hands back a function.

Feed it one number, and the result is itself a function:

```lean
#check Nat.add 2
-- Nat.add 2 : Nat → Nat
```

That leftover type is the whole trick. Supplying the second argument collapses the last
arrow:

```lean
#check Nat.add 2 3
-- Nat.add 2 3 : Nat

#eval Nat.add 2 3
-- 5
```

Same term, two commands: the type is `Nat`, the value is `5`. A **partially applied**
function is a perfectly ordinary function value — there is nothing half-broken about
`Nat.add 2`.

## Anonymous functions are worth predicting too

`fun x : Nat => Nat.mul x 2` is an anonymous function — `=>` separates the parameter from
the body. Predict the type before you run it:

```lean
#check fun x : Nat => Nat.mul x 2
-- fun x => x.mul 2 : Nat → Nat

#check fun x : Nat => Nat.mul 2
-- fun x => Nat.mul 2 : Nat → Nat → Nat
```

The second one is the useful surprise: the body `Nat.mul 2` is itself a function, so the
whole thing has two arrows. Lean warns that `x` is never used — a real diagnostic, not
noise.

## Where I actually tripped

The step that took two attempts was substituting into a nested anonymous function:

```lean
#eval (fun x : Nat => fun y : Nat => x) 7 9
-- 7
```

I could state the answer `7` immediately, but not the mechanism, and my first attempt at
the intermediate step was wrong ("only 9"). The correct move is textual: the outer body is
`fun y => x`, replace `x` by `7`, and you hold `fun y => 7`. The `7` is now baked into the
body as a literal, so applying `9` has nothing to change — the `9` is discarded, not
returned.

Lesson for tomorrow: for every application, write down the term you are left with after
the substitution, not just the final number.

All of the above ran on Lean 4.36.0, core only, no Mathlib, from a handful of `#check` and
`#eval` lines. Day 2 is a two-state lamp and `flipLamp`.
