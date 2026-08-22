# DB-001..010 Series — Review & Improvement Plan

## Audit (as-is)

| # | File | Prose | Draft | Component | Component scenario | Verdict |
|---|------|-------|-------|-----------|--------------------|---------|
| 001 | dirty-reads | 444w | no | DirtyReadsTimeline | dirty read | shallow but correct |
| 002 | dirty-writes | 437w | YES | DirtyWritesTimeline | T1 W$800 uncommitted, T2 W$700 | **PROSE WRONG** — copy-paste of 001, describes a dirty READ |
| 003 | dirty-writes2 | 0 | YES | TransactionsV5 | T1 W120, T2 overwrites W80, T1 commits, T2 aborts | empty |
| 004 | lost-updates | 0 | YES | LostUpdateV1 | 100-20=80 vs 100+50=150 | empty |
| 005 | phantom-reads | 0 | YES | PhantomReadVisualiser | range scan + insert | empty + DUPLICATE of 008 |
| 006 | non-repeatable-read | 0 | YES | NonRepetableRead | shows PREVENTED under MVCC | empty + title/content mismatch |
| 007 | mvcc-visibility-rules | 0 | published | MvccVisibilityRules | snapshots, T3 sees old versions | empty |
| 008 | phantom-read | 0 | published | PhantomReadVisualiser | same as 005 | empty + DUPLICATE |
| 009 | mvcc-dirty-writes `copy.mdx` | 0 | YES | MvccDirtyWritesVisualiser | lost update under SI | empty + bad filename |
| 010 | dual-anomalies | 0 | no | NoMvccCombinedAnomalyVisualizer | dirty read -> lost update chain | empty |

**Bottom line:** the React visualizers are good and encode correct, specific scenarios.
8 of 10 posts have ZERO prose. The one post with substantial prose besides 001 is factually wrong.
The visualizations carry the whole series and no text explains them.

## Structural defects
1. 002 prose describes dirty read, not dirty write (component is right, text is wrong)
2. 005 and 008 are the same post, same component
3. 002 and 003 are both "dirty writes"
4. 006 titled "non-repeatable read", visualizer demos *prevention*
5. `2025-06-12-db-isolation-009-mvcc-dirty-writes copy.mdx` — space + "copy" in filename
6. Only 001/007/008/010 are published => live reader sees: dirty read -> (jump) -> MVCC visibility -> phantom -> dual anomalies. Broken arc.
7. Dates in frontmatter disagree with filename dates (004: file 04-23, date 05-20)
8. No SQL anywhere. No isolation-level matrix. No "how to fix". No cross-links.
9. Toy data (`name=abhishek`) instead of a failure that costs money.

## Reference material extracted
`scratchpad/pgbook/` (from postgresql-18-A4.pdf, 3000pp -> sliced):
- ch13-concurrency-control.md (1013 lines) — Table 13.1 isolation matrix, RC/RR/SSI semantics, lock tables 13.2/13.3, 13.7 locking & indexes
- ch66-67-storage-txn.md — HeapTupleHeaderData (xmin/xmax/t_ctid), page layout, HOT, txn identifiers
- ch24-vacuum.md — dead tuples, wraparound
- ch28-wal.md — durability
Full text at `scratchpad/pg18.txt` for further greps.

## Diagram plan (mermaid + existing MermaidPopup; theme-mermaid already enabled)

**D1. The Anomaly Matrix** (recurring "you are here")
4 isolation levels x 4 phenomena, SQL-standard vs what PG actually does
(PG: Read Uncommitted == Read Committed; RR forbids phantoms). Highlight the current post's cell.
=> gives every post a place in the map. Source: Table 13.1.

**D2. Conflict Taxonomy** — the unifier
Every anomaly is a pattern of two ops on one item:
  W->R uncommitted     = dirty read
  W->W uncommitted     = dirty write
  R,R,W,W              = lost update
  R,W(commit),R        = non-repeatable read
  same but on PREDICATE= phantom read
One diagram makes 001-006 derivable instead of memorized.

**D3. Tuple anatomy** — xmin / xmax / t_ctid, version chain after UPDATE.
Turns "MVCC" from a word into a picture. Source: ch66 HeapTupleHeaderData.

**D4. Snapshot visibility decision tree** — snapshot = (xmin, xmax, xip[]).
Flowchart: is xmin committed? in xip? < snapshot xmin? -> visible/not.
Highest-leverage diagram in the series: 001-006 all become corollaries of it.

**D5. Row vs predicate scope** — why non-repeatable read and phantom are the same
shape at different scope, and why that forces different machinery
(row lock vs index-range/SIREAD predicate lock). Source: 13.7.

**D6. Lock conflict matrix** — Tables 13.2/13.3, for the "how to fix" half.

**D7. SSI dangerous structure** — rw-antidependency cycle; why SERIALIZABLE
catches what snapshot isolation can't. Currently absent from the whole series.

**D8. "Which isolation level do I need?"** decision flowchart — the practical payoff.

## Proposed arc (anomalies -> mechanism -> limits of mechanism)
1-6 anomalies, 7-8 the MVCC machine, 9-10 where the machine still loses.
NOTE: renumbering breaks 4 live slugs (001/007/008/010). Decision needed:
 (A) keep slugs frozen, fix content in place, repurpose duplicate 005
 (B) renumber for a clean arc + add client-side redirects

## Per-post template (the actual quality lift)
- Cold open: a concrete failure that costs money/inventory, not name=abhishek
- Runnable SQL: two psql sessions, exact interleaving, real observed output
- What PG actually does at each isolation level (cited to ch13)
- The mechanism: why MVCC allows or prevents it
- The fix + what the fix costs you
- The visualizer, introduced so the reader knows what to watch for
- D1 matrix with this post's cell lit + prev/next links
