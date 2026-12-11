---
title: "`Option::or` computes its fallback before it looks at the receiver, so an async fallback has to be a `match`"
slug: or-is-eager-so-the-async-fallback-is-a-match
date: 2026-12-11T20:45:00+05:30
authors: [abeeshake]
tags: [til, rust]
---

`.or(fetch_from_old_view().await?)` reads like "use this only if the first one missed", and
it is not that at all. Every argument is evaluated before the call, so the fallback read
runs every time — and its `?` can fail the whole function even when the first read already
returned `Some`. A `match` is the fix, and it is the only fix: `or_else` cannot `.await`
and cannot use `?`.

From reviewing a node lookup (`fetch_node_entity`) that tries the statement's fresh
`read_view` first and falls back to an older `input_read_view` snapshot.

```rust
// Before: two reads, always; and a slow fallback can sink a hit
let entity = fetch_node_entity(Arc::clone(&read_view), 42)
    .await?
    .or(fetch_node_entity(input_read_view, 42).await?);
```

Unrolled, that is:

```rust
let first  = fetch_node_entity(Arc::clone(&read_view), 42).await?; // Some("Alice_v2")
let second = fetch_node_entity(input_read_view, 42).await?;        // always runs
let entity = first.or(second);                                     // second is dropped
```

If `read_view` hits, the fallback's result is fetched and thrown away (50ms of nothing). If
the fallback instead times out, the `?` returns `Err` and the hit is lost with it.

```rust
// After: the fallback is reached only on a miss
let entity = match fetch_node_entity(Arc::clone(&read_view), 42).await? {
    Some(entity) => Some(entity),
    None => fetch_node_entity(input_read_view, 42).await?,
};
```

Why not `or_else`? A plain `|| ...` closure cannot `.await`, and its `?` would try to
return from the closure (expected `Option`) rather than the function (expected `Result`).
An `async` closure returns a future, while `or_else` wants a plain `Option`. Needing both
`.await` and `?` inside the fallback leaves `match`.

Meanwhile the `unwrap_or(NodeEntity { .. })` a few lines below is fine as it stands: it is
equally eager, but the default is a few zeroed words on the stack, not an I/O call.
