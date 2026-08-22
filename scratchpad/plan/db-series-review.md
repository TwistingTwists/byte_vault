# Review: DB Isolation series (10 posts, ~15.5k words)

Read-only review. Nothing was changed. Each finding gives file, location, evidence
and a DESCRIBED fix.

**Build status:** `npx tsc --noEmit` clean (exit 0). `npx docusaurus build` succeeds
(exit 0). Warnings relating to these posts: undefined tags (`postgres`, `locking`) in
9 of 10, and a missing truncation marker in DB-007. No broken-link failures -- but see
H7, where the worst breakage is invisible to `onBrokenLinks`.

## Post -> file map (filenames deliberately frozen to preserve URLs)

| Post | File |
|---|---|
| DB-001 Dirty Reads | blog/2025-04-21-db-isolation-001-dirty-reads.mdx |
| DB-002 Dirty Writes p1 | blog/2025-04-22-db-isolation-002-dirty-writes.mdx |
| DB-003 Dirty Writes p2 | blog/2025-04-23-db-isolation-003-dirty-writes2.mdx |
| DB-004 Lost Updates | blog/2025-04-23-db-isolation-004-lost-updates.mdx |
| DB-005 Non-repeatable Read | blog/2025-04-23-db-isolation-006-non-repetable-read.mdx |
| DB-006 Phantom Reads | blog/2025-04-23-db-isolation-008-phantom-reads.mdx |
| DB-007 Tuple Versions | blog/2026-08-22-mvcc-tuple-versions.mdx |
| DB-008 Visibility Rules (keystone) | blog/2025-04-23-db-isolation-007-visibility-rules.mdx |
| DB-009 Write Skew / SSI | blog/2025-06-12-db-isolation-009-mvcc-dirty-writes.mdx |
| DB-010 Finale | blog/2025-06-12-db-isolation-010-dual-anomalies.mdx |

---

# HIGH

## H1 -- DB-001's WatchFor describes an animation that does not exist
`db-isolation-001-dirty-reads.mdx:142-152` vs `src/components/Database/DirtyReadsTimeline.tsx:55-160`

Post claims: "Step 2: T1 writes 5000 without committing... Step 4: T2 reads the balance
-- and gets 5000... Step 6: T1 aborts. The 5000 was never real, but T2 already
authorised the withdrawal against it."

Component actually scripts: data item is `name` (value `abhishek`); **T2** is the writer
(`john`, `writerTx: 'T2'`); **T1** is the dirty reader; at step 5 **T2 COMMITS**; step 6
is "T1: Commits."

Roles swapped, values wrong, and -- most damaging -- **no abort anywhere**. VERIFIED
INDEPENDENTLY: `grep -ci "abort\|rollback" DirtyReadsTimeline.tsx` returns **0**. The
post's whole argument is that dirty reads are dangerous *because the writer may abort*,
and it points at a picture where the writer commits and the dirty read turns out fine.

FIX: rewrite the bullets honestly, or (preferred) replace `DirtyReadsTimeline` with an
inline kit `<Timeline>` matching the 5000/abort schedule -- DB-002 already proves this
pattern works.

## H2 -- DB-009 fabricates what its visualiser shows, and reintroduces the DB-002 bug
`...009-mvcc-dirty-writes.mdx:32-47` vs `MvccDirtyWritesVisualiser.tsx:104,127-130`

Post claims: "Two sessions increment the same counter: both SELECT the value (say 10),
both compute +1, both write 11 back. One increment vanishes."

Component actually: T1 writes DataA=110 uncommitted; T2 writes DataA=120, "overwrites
T1's invalidation marker on vA0" (its own words: "a write-write conflict"); T2 commits;
T1 aborts; final 120. No counter, no 10, no +1, no 11.

Worse, the component's own `description` says: *"Robust Snapshot Isolation
implementations prevent this with 'first-updater-wins'... **This simulation relaxes that
rule to show the potential anomaly.**"* This is the DB-002 lock-free-counterfactual
situation again -- undeclared. The post presents it as PG under snapshot isolation, then
says PG would have caught it, two paragraphs apart. Also contradicts DB-002/DB-003.

FIX: add the DB-002-style caveat; rewrite the description to the real 100/110/120
script. The component's ending (T1's abort erasing T2's committed write) is exactly
DB-003's undo-ambiguity argument -- a free callback.

## H3 -- DB-010's walkthrough misdescribes its own centerpiece
`...010-dual-anomalies.mdx:18-42` vs `NoMvccCombinedAnomalyVisualizer.tsx:95-133`

Post invents "T3 has been updating B concurrently... one of T3's changes silently
vanishes."

Component: 1000 -> T1 writes 900 uncommitted (undo log records 1000) -> T2 dirty-reads
900, computes 900*1.1=990, writes 990 -> **T3 merely dirty-reads 990 and writes nothing**
-> T2 commits -> **T1 aborts, undo restores 1000, erasing T2's committed 990.**

So the lost update is T2's, destroyed by T1's rollback. The post attributes it to the
wrong transaction by the wrong mechanism. The hedge in the prose ("it adjusts B (or
writes its derived result)") suggests the animation was never watched. The real
mechanism is DB-003's exact argument -- the finale had a perfect closing callback and
described something else.

FIX: rewrite Steps 1-2 against the real script; T3 is a second dirty reader, not a
writer; add one sentence linking to DB-003.

## H4 -- DB-008 says PG uses predicate locks at REPEATABLE READ; DB-006 says the opposite
`...007-visibility-rules.mdx:137`

> "(Why REPEATABLE READ nonetheless blocks phantoms in PostgreSQL -- via predicate locks
> on ranges rather than rows -- is a detail for another day...)"

Manual (`pgbook/ch13`): *"To guarantee true serializability PostgreSQL uses predicate
locking... to identify and flag dependencies among concurrent Serializable
transactions."* Predicate locks (SIReadLock) are SERIALIZABLE-only.

DB-006 (`...008-phantom-reads.mdx:157`) states the correct position: *"PostgreSQL...
doesn't do predicate locking at REPEATABLE READ at all; it makes phantoms impossible
with snapshots instead."*

The keystone contradicts the post before it, on the series' self-declared "second big
PG-specific payoff", and plants a forward reference never paid off.

FIX: delete the parenthetical, or replace with "-- purely via the frozen snapshot, as
DB-006 showed; predicate locks are a SERIALIZABLE-only mechanism, arriving in DB-009."

## H5 -- DB-005 attributes a FABRICATED quote to manual 13.2.2
`...006-non-repetable-read.mdx:142-144`

Post block-quotes, with section citation: *"REPEATABLE READ ... a snapshot is taken as
of the start of the transaction... whereas a snapshot is taken at the start of each
statement in READ COMMITTED."*

That sentence does not exist in the manual under any whitespace normalisation. Real
13.2.2: *"a query in a repeatable read transaction sees a snapshot as of the start of
the **first non-transaction-control statement** in the transaction, not as of the start
of the current statement."*

The paraphrase loses the one nuance that matters: frozen at first *statement*, not at
BEGIN. The post's own SqlSessions note (line 113) says "The snapshot is frozen HERE"
against the first SELECT -- the transcript is right and the "quote" is wrong. 13.4
reinforces: *"actually frozen at the start of its first query or data-modification
command."*

FIX: use the real sentence. It is shorter and makes the point better.

## H6 -- DB-009's "first-committer-wins" contradicts the series' own transcript
`...009-mvcc-dirty-writes.mdx:40-44`

> "if two transactions modify the same row, the second one to commit gets a snapshot
> conflict and fails. First-committer-wins."

Both halves wrong for PG:
- **Fails at the UPDATE, not COMMIT.** `out/lost-update-rr.txt` -- the transcript DB-004
  renders -- puts the error on the `[T2] UPDATE` line; `[T2] COMMIT` reports `-- ROLLBACK`.
- **PG is first-updater-wins.** "first-committer-wins" appears nowhere in ch13. The
  component on this very page (`MvccDirtyWritesVisualiser.tsx:104`) uses the correct
  term. The post contradicts the component it embeds.

FIX: "the second transaction to *update* blocks; once the first commits, the second is
aborted with 40001 at that statement -- first-updater-wins," linking to DB-004's RR
transcript.

## H7 -- DB-007's SeriesNav renders two dead, unlabelled links
`2026-08-22-mvcc-tuple-versions.mdx:166`

```jsx
<SeriesNav prev="/database/database-isolation-phantom-read" next="/database/database-isolation-visualised-mvcc-visibility-rules" />
```

Two defects:
1. `SeriesNavProps.prev/next` are `{title, slug}` objects (`kit/SeriesNav.tsx:8-22`), not
   strings -> `target.slug` and `target.title` both `undefined`.
2. `/database/` is not a route; `routeBasePath: '/'` means posts live at `/<slug>`.

VERIFIED in `build/mvcc-tuple-versions.html`: both nav cards render as `<a>` with **no
href attribute** and an **empty title span**. Reader sees an arrow and "Previous"/"Next"
and nothing else; clicking does nothing. `onBrokenLinks: "throw"` cannot catch this
because the URL never reaches the router. The single break in the chain, at the hinge
between Part I and Part II.

(By contrast DB-009's slugs missing a leading `/` DO work -- Docusaurus normalises them.
Cosmetic only.)

FIX:
```jsx
<SeriesNav current={7}
  prev={{ title: "Phantom Reads", slug: "/database-isolation-phantom-read" }}
  next={{ title: "Snapshot Visibility Rules", slug: "/database-isolation-visualised-mvcc-visibility-rules" }} />
```

## H8 -- DB-008 defines cmin/cmax as transaction ids
`...007-visibility-rules.mdx:80`

> "Given a candidate tuple with creating transaction `cmin` (its xmin) and killing
> transaction `cmax` (its xmax)..."

cmin/cmax are **command identifiers** -- the statement sequence number *within* a
transaction, so a transaction can see its own earlier commands but not the current one.
Not transaction ids, not aliases for xmin/xmax. This is the first line of the section
the post calls "the highest-leverage diagram in this series". DB-007 defines xmin/xmax
correctly one post earlier and never mentions cmin/cmax, so the reader has no reason to
distrust it.

FIX: drop cmin/cmax; the sentence works with xmin/xmax alone. If they deserve a mention
it belongs in DB-007 with their real meaning.

## H9 -- DB-010 promises matrix links that do not exist, and overclaims coverage
`...010-dual-anomalies.mdx:58-60`

> "If any cell surprises you, that cell links back to the post that covers it."

`AnomalyMatrix` renders verdicts as `<span>` inside `<td>` (`kit/AnomalyMatrix.tsx:103-140`).
No links, and no prop would add any. The finale's one navigational affordance is false.

Same paragraph: *"You've now read every cell of this table as its own post."* Table 13.1
has 16 cells / 4 phenomena; the series covers dirty read (001), non-repeatable (005),
phantom (006), serialization anomaly (009). The other six posts correspond to NO cell --
and DB-002 has a whole section titled "Why 'dirty write' is not in the isolation table".
The finale contradicts DB-002 for a tidier closing line.

FIX: delete the sentence; replace the overclaim with a 4-phenomenon -> post mapping plus
a note that dirty writes and lost updates are not in the table, pointing at DB-002.

## H10 -- DB-003's SQL transcript is asserted as real but has no lab capture
`...003-dirty-writes2.mdx:99-141`

> "Same scenario, run against PostgreSQL 18.4 at the default READ COMMITTED level."

No scenario in `scratchpad/lab/` produces it. The statements shown (`balance = balance -
200` twice, T2's SELECT returning 800, T2's ROLLBACK, final 800) appear in no `.scn` and
no `out/*.txt`. Closest capture `out/dirty-write.txt` uses literal `=800`/`=700`, ends at
700, both commit, no rollback. The blocked-statement note is copied from DB-002's genuine
capture.

The behaviour claimed is correct -- this is not a wrong transcript, it is an UNVERIFIED
one dressed as verified, in a series whose selling point is "captured output, not a
sketch". DB-003 is also the only post claiming ROLLBACK semantics without a rollback
ever being captured.

FIX: add `scratchpad/lab/dirty-write-abort.scn`, run it, paste real output. Otherwise
downgrade the framing and drop the version claim.

## H11 -- DB-002's deadlock block has a drifted pid making it self-contradictory
`...002-dirty-writes.mdx:236-250` vs `out/deadlock.txt`

Post prints `blocked_by_pid=[455]`; capture says `[456]`. The DETAIL lines the post
reproduces immediately below establish T1=455 and T2=456. So the post shows T1 blocked
by its own pid, and refutes itself three lines later -- exactly where it invites the
reader to "read the two DETAIL lines together".

(Note: this is my own earlier realignment edit introducing an off-by-one. I changed
`[426]`->`[455]` when it should have been `[456]`.)

Smaller drifts in the same block: the capture's `>> [T1] unblocked: -- UPDATE 1` and the
closing `[T2] COMMIT -> -- ROLLBACK` are omitted, so the post asserts "T2 rolls back
here" without showing it. Prose bullets at 230-231 say both T1 statements are
`balance-10`; the code block correctly shows `+10` for the second.

FIX: restore `[456]`; paste the capture verbatim including unblock and rollback lines.

## H12 -- DB-004's Schedule contradicts its own transcript and its own table
`...004-lost-updates.mdx:63-72`

Schedule orders: `T1 SELECT -> T2 SELECT -> T1 UPDATE 80 -> T2 UPDATE 150 -> T1 COMMIT
-> T2 COMMIT`.

Both other renderings of the same schedule put **T1's COMMIT before T2's UPDATE**: the
ASCII table (54-59) and both `<SqlSessions>` blocks, which match `out/lost-update-rc.txt`
and `out/lost-update-rr.txt` exactly.

Not cosmetic: the Schedule's ordering is W1 -> W2 with neither committed -- a **dirty
write**, which DB-002 and DB-003 just proved PG cannot reach. In real PG, T2's UPDATE
blocks there. The post's own thesis at line 61 ("both wrote after their predecessor
committed") is falsified by the diagram two lines below it.

FIX: reorder to `SELECT, SELECT, UPDATE 80, COMMIT, UPDATE 150, COMMIT`; keep
`highlight` on `UPDATE 150`; add `sessions`, `title`, `caption` for consistency.

---

# MEDIUM

- **M1 DB-007 dated 2026-08-22, lands first on the whole blog.** 15 months ahead of the
  rest. Reader order: DB-007, then ~11 unrelated posts, then DB-010...DB-001. The post
  explaining the machinery behind the previous six is the first thing anyone sees.
  FIX: `date: 2025-05-10` (between DB-006 04-23 and DB-008 05-23), rename file; slug
  frozen and unaffected.
  **WARNING:** DB-008's frontmatter date (2025-05-23) deliberately differs from its
  filename (04-23) and is load-bearing for ordering. Do NOT apply the outline's
  "fix frontmatter dates to match filenames" item to DB-008 without also renaming it.
- **M2 DB-007 has no `{/* truncate */}`.** With M1, the entire post -- 2 mermaid diagrams,
  5 code blocks -- renders inline at the top of the blog index.
- **M3 DB-008's decision tree omits the `xmin >= snapshot xmax` branch.** Prose (line 42)
  makes the point; the flowchart tests it only on the xmax path (node G). A tuple created
  by a txn above the snapshot's xmax is committed and not in xip, so the tree routes it
  to VISIBLE -- wrong, in the diagram the post calls highest-leverage.
  FIX: insert `{"xmin >= my snapshot's xmax?"} -- yes --> NV` between nodes B and C.
- **M4 DB-008's "uncommitted 110 in earlier posts" points nowhere.** 110 appears in no
  earlier post; it is from THIS post's visualiser (`MvccVisibilityRules` step 4).
  FIX: "...in the visualiser below."
- **M5 DB-004 imports `LostUpdateV1` and never renders it.** `git log -S'LostUpdateV1 />'`
  returns nothing -- never rendered in any commit, predates e38839d. DB-004 is the only
  Part I post with no animation.
- **M6 DB-006 imports `AnomalyMatrix` and never renders it.** This is the post whose
  payoff is the Repeatable-read x Phantom-read cell reading "Allowed, but not in PG" --
  the exact cell the highlight prop was built for.
- **M7 DB-008's payoff skips lost updates; nothing explains the RR abort mechanically.**
  Reader has seen 40001 in DB-002, DB-004 and DB-005 and is never told how snapshots
  produce it. The tree arbitrates only what a reader *sees*; the RR write conflict is an
  xmax check at update time. DB-009 then builds on that mechanism (133-138), introduced
  for the first time in the post meant to show its limits.
  FIX: one subsection in DB-008 -- "Lost update (004) -> the write-side check".
  Largest mechanical gap in the arc; costs a paragraph.
- **M8 DB-007 shows `lp_flags = 2` but explains only 0.** 2 is LP_REDIRECT, from HOT
  pruning. HOT is never mentioned, though the page dump is evidence of it and HOT is the
  biggest qualifier on the post's thesis. FIX: a paragraph on HOT; decode lp_flags 0/1/2.
- **M9 DB-010 says a reader "would wait" at READ COMMITTED.** Readers never wait in PG --
  as DB-001, DB-005, DB-007 and DB-008 all state. FIX: delete "wait or".
- **M10 DB-009 contains an abandoned sentence.** "If T1 reads a value written... more
  precisely, draw edges..." -- half-written, in the paragraph introducing the key concept.
  Same figure: the mermaid `note[...]` node is unconnected and floats free; Fix-2's code
  comment ends `-- now >= 1 guaranteed?` -- an unanswered question in a stated remedy.
- **M11 DB-006 misattributes predicate/next-key locking to 13.7.** 13.7 is about
  short-term internal page locks per access method. Correct cite is 13.2.3/13.4.1.
  Substance right, citation wrong.
- **M12 DB-010 has no `authors:` key.** The finale publishes without a byline.
- **M13 DB-010's flowchart recommends RR for phantoms, which DB-006 disproved.** Node H
  asks about "phantom-driven invariant breaks" on the branch where RR is already chosen;
  rule 2 says phantom breaks "need snapshot semantics (RR)". In PG, RR already kills
  phantoms; write skew alone is the escalation trigger.

---

# LOW

- Duplicated H1s in DB-004, DB-007, DB-009 (repeat the frontmatter title; add a spurious
  top-level TOCInline entry). Other seven don't.
- `current` prop missing on DB-004, 007, 009, 010 -> "N of 10" indicator appears on six
  posts and vanishes on four.
- DB-009 SeriesNav slugs lack leading `/` (217-218). Harmless (Docusaurus normalises) but
  the only post doing it; would break under `trailingSlash: true`.
- DB-009 dead links: `[DB-008](#)` (133) links to top of current page; `[Part I](/)` (19)
  points at the blog index.
- Unused imports: `TupleChain` (007), `Verdict` (008), `IsoBadge`/`Verdict` (010).
- Undefined tags: `postgres` (all 10), `locking` (002, 003, 006) not in tags.yml ->
  9 build warnings.
- DB-006 name mismatch: Schedule/WatchFor/visualiser say Charlie; SQL inserts `'cy'`
  (faithful to out/phantom.txt).
- DB-003 number mismatch: hook and Schedule use x=120/80; SQL uses 1000->800.
- DB-005 invented step: RC SqlSessions adds a `T2 COMMIT` not in
  out/nonrepeatable-rc.txt (writer ran autocommit). Behaviourally identical.
- DB-005 final step mislabelled `tx: "T1"` after T1 committed, with no BEGIN -- it is a
  new transaction.
- DB-007 phrasing: "one live row occupying 16 kB" -- 16 kB is `pg_table_size` (whole
  relation incl. FSM/VM). `t_ctid` described as both "physical location" and "forward
  pointer"; it is the forward pointer (self-referential when current).

---

# VERIFIED CORRECT -- do not re-check

- `npx tsc --noEmit` clean; `npx docusaurus build` succeeds.
- **The DB-002 editorial constraint is fully satisfied, handled better than required.**
  `DirtyWritesTimeline` is no longer imported by any post. DB-002 replaced it with an
  inline kit `<Timeline>` matching its schedule, with an explicit caveat (line 69) and a
  closing caption: *"Step 6 is the frame PostgreSQL never reaches."* This is the model
  the other posts should have followed.
- **The DB-002 anomaly-conflation bug is fixed.** W1(x)->W2(x) defined correctly,
  contrasted against W1(x)->R2(x); Schedule shows T2 reading 1000 (not 800). The W->R vs
  W->W distinction is consistent across DB-001, DB-002, DB-005.
- **Commit e38839d lost NO content.** (My suspicion was a FALSE ALARM.) The 259/-90 diff
  is a mechanical port of `<SqlSessions transcript={`...`}>` to `steps={[...]}`, plus
  Schedule prop renames, frontmatter, and de-`/blog/`-prefixed SeriesNav slugs. All three
  fixes survive with tradeoff prose intact: SELECT FOR UPDATE (blocks), atomic
  `balance = balance +/- delta` (no round trip, can't express complex logic), RR + retry
  (throughput variance, external side effects). Cost table untouched. Every SQL value,
  pid and error string carried over verbatim.
- All five DB-004 SQL transcripts match captures exactly, incl. the RR error landing on
  the UPDATE and pid 430 / pid 414.
- DB-001, 002, 005, 006 transcripts match captures, incl. RR phantom "still 2 inside,
  3 after" and RR non-repeatable post-commit 150.
- DB-008 snapshot numbers exact: `935:937:935`, A=935, B=936, C reads 100 not 999.
  `<Snapshot xmin={935} xmax={937} xip={[935]}/>` props right; prose definitions correct.
- DB-009 write-skew transcripts exact, incl. "Canceled on identification as a pivot,
  during commit attempt" and final alice False / bob True. Write-skew definition,
  rw-antidependency explanation and both fixes correct.
- DB-007 tuple output faithful: (0,1)/878, (0,2)/879, (0,3)/880, 16 kB, heap_page_items
  and post-VACUUM dumps. Correctly flags the xid discontinuity as "our second lab run".
- Every manual quote EXCEPT DB-005's is genuine (whitespace-normalised check): DB-001's
  13.2 passage, DB-002's 13.3.2 and 13.2.1 passages, DB-006's Table 13.1 footnote.
- AnomalyMatrix data correct -- all 16 cells match Table 13.1 incl. both
  "Allowed, but not in PG" entries.
- `PhantomReadVisualiser`, `NonRepetableRead`, `MvccVisibilityRules` and `TransactionsV5`
  all match their posts' descriptions. DB-006's WatchFor is step-for-step accurate;
  DB-005's "watch the version NOT change" matches (component captions itself
  "NON-REPEATABLE READ PREVENTED"); DB-008's WatchFor matches component op timings;
  DB-003's claim its component "demos precisely this sequence" is correct.
- SeriesNav chain otherwise unbroken and correctly ordered 001->...->010, every slug
  resolving. DB-007 (H7) is the only break.
- All markdown internal links use `/<slug>`, never `/blog/<slug>`. Nine targets, all valid.
- No component passed a prop its interface rejects, other than H7. DB-010's `<WatchFor>`
  with children is explicitly supported. DB-004's `<Schedule>` without `sessions`
  correctly falls back to `['T1','T2']`.

---

# Overall assessment

**The arc holds.** Anomalies -> machine -> limits is real and well-motivated. DB-002's
dirty-read/dirty-write contrast table, DB-006's row-vs-predicate scope argument, and
DB-008's "one sentence explains six posts" (per-statement vs per-transaction snapshots)
are genuinely good technical writing. Where prose is grounded in `out/*.txt` it is
accurate to the character.

**Biggest gap: nobody watched the animations.** Four posts describe an embedded
visualiser showing something materially different -- DB-001 (wrong actors, wrong values,
no abort, and the abort is the entire point), DB-009 (wrong scenario + undeclared
lock-free counterfactual), DB-010 (finale's lost update attributed to the wrong
transaction by the wrong mechanism), DB-004 (Schedule depicting a dirty write the series
just proved impossible). DB-002 was audited and fixed; the audit stopped there. One root
cause, four instances, and worse than a factual slip because these are the centerpieces:
the reader is told to look, told what they will see, and sees something else.

**Close second: the keystone is the least reliable post.** DB-008 carries H4 (contradicts
DB-006), H8 (cmin/cmax), M3 (hole in its flagship flowchart), M4 (dangling reference),
and M7 (declines to explain the lost update whose mechanism DB-009 then assumes). It is
the post the series is built to arrive at, and the one most needing a second pass.

Fix H1/H2/H3/H12 (animations), H4/H5/H6/H8 (factual), H7 (dead nav) and the series is in
good shape.
