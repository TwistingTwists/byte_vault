# DB Series — Table of Contents & Outlines

Slugs are FROZEN (they contain no numbers, so renumbering titles/filenames breaks no URLs).
Live posts marked (LIVE) — their slug must not change.

## Component kit — small, inline, reused across posts

Built once in `src/components/Database/kit/`, dropped into prose at the moment they're needed
instead of one big visualizer at the end.

| Component | Use | Appears in |
|---|---|---|
| `<AnomalyMatrix highlight="dirty-read"/>` | 4 levels x 4 phenomena, current cell lit | every post (top) |
| `<Schedule/>` | static 2-session interleaving strip, no animation | every post, early |
| `<SqlSessions/>` | side-by-side T1/T2 psql with VERIFIED output | every post |
| `<Tuple xmin xmax ctid/>` | one heap tuple, inline | 007, 008, 009 |
| `<Snapshot xmin xmax xip/>` | snapshot triple as a pill | 008, 009, 010 |
| `<IsoBadge level="READ COMMITTED"/>` | inline isolation pill | every post |
| `<Verdict kind="allowed|prevented|error"/>` | what PG actually does | every post |
| `<WatchFor/>` | "what to look for in the animation below" | before each big visualizer |
| `<SeriesNav prev next/>` | arc navigation | every post (bottom) |

Big existing visualizers stay as the centerpiece of their post. Kit components do NOT
re-animate what those already show.

---

# PART I — Anomalies (what goes wrong)

## DB-001 — Dirty Read
slug `database-isolation-visualised-dirty-reads` (LIVE) | `DirtyReadsTimeline`
Rewrite existing 444w.

- Hook: a balance check that authorises a withdrawal against money that never existed.
- What a dirty read is: reading another transaction's uncommitted write.
- `<Schedule>` W1(x) -> R2(x) -> abort1
- `<SqlSessions>`: prove PG will NOT do this even at READ UNCOMMITTED
- The punchline unique to PG: `SET TRANSACTION ISOLATION LEVEL READ UNCOMMITTED` is
  accepted and silently behaves as READ COMMITTED. PG has no dirty reads, ever. (ch13.2)
- Why: MVCC reads a snapshot, never in-flight tuples -> forward-ref to 007/008
- `<WatchFor>` + `<DirtyReadsTimeline/>`
- Fix/cost: nothing to fix; the cost was paid in MVCC's storage overhead
- Verify: show `default_transaction_isolation`, attempt READ UNCOMMITTED, show identical behaviour

## DB-002 — Dirty Write, part 1: the anomaly
slug `database-isolation-visualised-dirty-writes` | `DirtyWritesTimeline`
**REWRITE FROM SCRATCH — current prose describes a dirty read (copy-paste of 001).**

- Hook: two withdrawals, one balance, neither committed yet.
- Correct definition: T2 OVERWRITES T1's uncommitted write. W1(x) -> W2(x). Not a read at all.
- Contrast box: dirty read = W then R. dirty write = W then W. This is the distinction the
  current post gets wrong; make it the spine of the piece.
- `<Schedule>` matching DirtyWritesTimeline exactly: T1 reads 1000, writes 800; T2 reads 1000, writes 700
- `<SqlSessions>`: T2's UPDATE **blocks** on T1's row lock. Verified via pg_stat_activity
  showing wait_event_type=Lock. Then T1 commits -> T2 proceeds -> 700.
- Mechanism: every writer takes a row lock until commit; that lock is what makes dirty
  writes impossible in PG at every isolation level. (ch13.3.2)
- `<Verdict kind="prevented">` + `<DirtyWritesTimeline/>`
- Fix/cost: free, but it's where deadlocks come from -> forward-ref
- Verify: capture the real block, real wait event, real final value

### !! EDITORIAL CONSTRAINT for DB-002 (discovered from verified runs)

`DirtyWritesTimeline` ends on the caption **"Dirty Write Occurred!"** and its steps are:
  T1 begin / T1 read $1000 / T1 calc $1000-$200 / T1 write $800 (uncommitted)
  T2 begin / T2 read $1000 / T2 calc $1000-$300 / T2 write $700  <- highlighted
  "Dirty Write Occurred!"

Real PostgreSQL CANNOT reach that final step: T2's UPDATE blocks on
Lock/transactionid until T1 commits (verified, out/dirty-write.txt).

So the component depicts a HYPOTHETICAL lock-free engine, not PG. The post must
say so explicitly, or its own SQL transcript will contradict its animation.
Recommended framing: the animation shows what a database WITHOUT row locks would
do; the SQL shows what PG does instead; the gap between them IS the lesson.
Do not silently present the animation as PG behaviour.

Minor: the component's status strings skip "T2 reads balance=$1000" (jumps from
'Transaction T2 begins' to 'T2 calculates'). Cosmetic; note but do not fix
unless trivial.

Forward-ref material: out/deadlock.txt is a REAL deadlock with the cycle in the
DETAIL line -- the row lock that forbids dirty writes is exactly what makes
deadlocks possible. Good closing hook for part 1.

## DB-003 — Dirty Write, part 2: why rollback cannot save you
slug `database-isolation-visualised-dirty-writes2` | `TransactionsV5`
Distinct angle, not a duplicate of 002: 002 = the anomaly, 003 = why it breaks atomicity.

- Hook: the abort case. T1 W120, T2 overwrites W80, T1 commits, T2 ABORTS.
- The real damage: rollback must restore a value — but which one? T2's undo would restore
  a value T1 already replaced. Dirty writes make rollback ill-defined.
- `<Schedule>` + the undo-log reasoning
- Diagram D-A: **undo chain ambiguity** — the one genuinely new picture here
- `<TransactionsV5/>` (this component demos exactly the abort case)
- Ties to: this is why the row lock in 002 is not optional
- Verify: same scenario in PG, show the lock serialises it so the ambiguity never arises

## DB-004 — Lost Update
slug `database-isolation-visualised-lost-updates` | `LostUpdateV1`

- Hook: two deposits, one vanishes. Read-modify-write.
- The shape: R1, R2, W1, W2 — no dirty anything, every read is committed data, and it's
  STILL wrong. First anomaly that survives correct-looking code.
- `<Schedule>` 100-20=80 vs 100+50=150 (matches LostUpdateV1)
- `<SqlSessions>` at READ COMMITTED: the update is genuinely lost
- `<SqlSessions>` at REPEATABLE READ: `ERROR: could not serialize access due to concurrent update`
- Three fixes, three costs: SELECT FOR UPDATE (blocks) / atomic `SET balance=balance-20`
  (no round trip) / REPEATABLE READ + retry loop (ch13.5 serialization failure handling)
- `<LostUpdateV1/>`
- Verify: all three fixes, real output, real error code 40001

## DB-005 — Non-repeatable Read  [was 006]
slug `database-isolation-visualised-non-repeatable-read` | `NonRepetableRead`
NOTE: component demonstrates the anomaly being PREVENTED. Title/prose must match that —
this is a "how MVCC saves you" post, not a "here's a bug" post. Frame it deliberately.

- Hook: a report where the same row shows two values in one transaction.
- Shape: R1(x), W2(x), commit2, R1(x) -> different value.
- Difference from dirty read: T2 COMMITTED. The data was never dirty. Still inconsistent.
- `<SqlSessions>` READ COMMITTED -> anomaly occurs
- `<SqlSessions>` REPEATABLE READ -> stable, because the snapshot is frozen at first statement
- `<NonRepetableRead/>` framed as: watch the version NOT change
- Fix/cost: RR gives stability, pays with serialization failures and longer-lived snapshots
  (bloat, vacuum can't clean) -> forward-ref
- Verify: both levels

## DB-006 — Phantom Read  [was 008]
slug `database-isolation-phantom-read` (LIVE) | `PhantomReadVisualiser`
DELETE old 005 (draft, same component, same content).

- Hook: COUNT(*) twice, two answers. Or a "no conflicting booking" check that misses a row.
- The key idea, and D5's job: non-repeatable read is about a ROW that changed;
  phantom is about a PREDICATE whose membership changed. Same shape, different scope.
- Why scope matters: you can lock a row you found. You cannot lock a row that doesn't
  exist yet. That's the whole difficulty. (ch13.7 locking and indexes)
- `<SqlSessions>` READ COMMITTED -> phantom appears
- `<SqlSessions>` REPEATABLE READ -> PG does NOT allow phantoms, unlike the SQL standard.
  This is the second big PG-specific payoff of the series (Table 13.1 footnote).
- `<PhantomReadVisualiser/>`
- Verify: both levels; show the standard-vs-PG divergence concretely

# PART II — The machine (why the above behaves as it does)

## DB-007 — A row is not a row: tuple versions   [NEW POST]
new slug `mvcc-tuple-versions` | new small components, no big visualizer needed

- Hook: `UPDATE` does not update. It inserts.
- `<Tuple>` anatomy: xmin, xmax, t_ctid (ch66.6, HeapTupleHeaderData)
- Diagram D3: version chain across two updates; old version still on the page
- Live proof: `SELECT xmin, xmax, ctid, * FROM accounts` before/after an UPDATE — ctid moves
- Consequences chain: dead tuples -> bloat -> VACUUM -> wraparound (ch24), one paragraph each
- Why this post exists: 001-006 are all consequences of this one design choice
- Verify: real xmin/xmax/ctid output across an update, and after VACUUM

## DB-008 — Snapshot visibility rules   [was 007]
slug `database-isolation-visualised-mvcc-visibility-rules` (LIVE) | `MvccVisibilityRules`

- Hook: given the version chain from 007, which version do YOU see?
- `<Snapshot>` = (xmin, xmax, xip[])
- Diagram D4 (highest-leverage in series): the visibility decision tree.
  is xmin committed? in xip? >= snapshot xmax? -> visible / not visible
- Then the payoff: replay 001, 005, 006 through the tree. Every earlier anomaly becomes a
  corollary of one flowchart. This is the post that makes the series a series.
- Where the snapshot is taken: per-STATEMENT (READ COMMITTED) vs per-TRANSACTION
  (REPEATABLE READ). One line that explains six posts.
- `<MvccVisibilityRules/>` (T3's snapshot predates T1/T2 commits — exactly this)
- Verify: `pg_current_snapshot()`, `txid_current()`, show xip list directly

# PART III — Where the machine still loses

## DB-009 — Snapshot isolation is not serializable
slug `database-isolation-visualised-mvcc-dirty-writes` | `MvccDirtyWritesVisualiser`
Rename file (currently has a space and the word "copy").

- Hook: everything committed, no anomaly from Part I, result still impossible.
- Component actually demos a lost update under SI — lead with that, then generalise to
  **write skew**: two transactions read an overlapping set, each writes a disjoint part,
  each is individually fine, together they break an invariant.
- Canonical example: on-call rota, both doctors go off duty.
- Why the visibility tree from 008 cannot catch it: neither transaction sees a conflicting
  WRITE. The conflict is read-write, and reads leave no trace.
- Diagram D7: rw-antidependency; the dangerous structure (two rw edges in a cycle)
- `<MvccDirtyWritesVisualiser/>`
- Fix: SERIALIZABLE (SSI) or materialising the conflict (SELECT FOR UPDATE on a lock row)
- Verify: write skew at RR (succeeds, invariant broken) vs SERIALIZABLE (40001)

## DB-010 — When anomalies compound + choosing a level
slug `database-isolation-visualised-dual-anomalies` (LIVE) | `NoMvccCombinedAnomalyVisualizer`

- Hook: anomalies don't arrive one at a time. Component chains dirty read -> lost update
  across T1/T2/T3 in a non-MVCC engine.
- Walk the chain; show how one bad read poisons a downstream write
- Then the series payoff:
  - `<AnomalyMatrix>` full, no highlight — now every cell is a post the reader has read
  - Diagram D8: "which isolation level do I need?" decision flowchart
  - The cost table: what each level costs you (blocking, retries, bloat, throughput)
  - Retry loops are not optional above READ COMMITTED (ch13.5)
- `<NoMvccCombinedAnomalyVisualizer/>`
- Closing: PG gives you 3 real levels, not 4. Default is the weakest useful one. Choose deliberately.

---

## Cross-cutting work
1. Fix frontmatter dates to match filename dates (004 etc.)
2. Rename `...009-mvcc-dirty-writes copy.mdx` -> no space, no "copy"
3. Delete old 005 (duplicate phantom draft)
4. Decide draft flags: currently 6 of 10 are drafts, breaking the arc for live readers.
   Recommend publishing the whole arc at once once written.
5. Add `<SeriesNav>` to all 10
6. Consistent tags: [databases, transactions] + mvcc where relevant

## Verification harness
`scratchpad/lab/interleave.sh` — runs a two-session interleaved scenario against a
dedicated `bytevault-pg18` container (PG 18.4, port 5439). Scenario format `T1| SQL`.
KNOWN BUG: blocked-statement detection unreliable (psql -a echoes the completion marker
on read, not execution). Fix by polling pg_stat_activity for wait_event_type='Lock'
from a third connection.
