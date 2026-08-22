# PostgreSQL Isolation Series — Gap Review

Reviewer: ox-alpha subagent. Target: 10 posts (`blog/*db-isolation*.mdx` + `blog/2026-08-22-mvcc-tuple-versions.mdx`).
Ground truth: `scratchpad/plan/db-series-outline.md`, `scratchpad/lab/out/*.txt`, `src/components/Database/kit/*.tsx`, `scratchpad/pgbook/ch13-concurrency-control.md`.

## Summary table

| # | Post | Gaps | Worst |
|---|------|------|-------|
| 001 | dirty-reads | 3 (1 MAJOR, 1 MINOR, 1 NIT) | MAJOR — `SET ... READ UNCOMMITTED` snippet's claimed SHOW output is wrong |
| 002 | dirty-writes | 4 (1 MAJOR, 1 MINOR, 2 NIT) | MAJOR — deadlock prose `-10` vs captured `+10` |
| 003 | dirty-writes2 | 3 (2 MINOR, 1 NIT) | MINOR — transcript has no backing lab file |
| 004 | lost-updates | 6 (2 MAJOR, 2 MINOR, 1 NIT, chain-ok) | MAJOR — LostUpdateV1 imported, never rendered; invalid `title` prop on SqlSessions ×4 |
| 005 | non-repeatable-read | 1 NIT; otherwise clean | NIT — stale filename |
| 006 | phantom-read | 2 NIT; otherwise clean | NIT — dash-count drift vs lab |
| 007 | mvcc-tuple-versions | 4 (1 MAJOR, 1 MINOR, 2 NIT) | MAJOR — SeriesNav passed strings + wrong `/database/` prefix slugs |
| 008 | mvcc-visibility-rules | 3 (1 MAJOR, 2 MINOR) | MAJOR — predicate-lock claim contradicts post 006 and the manual |
| 009 | mvcc-dirty-writes | 4 (2 MINOR, 2 NIT) | MINOR — dead `[DB-008](#)` link |
| 010 | dual-anomalies | 2 (1 MINOR, 1 NIT); otherwise clean | MINOR — tag inconsistency |

**Totals:** 0 BLOCKER · 6 MAJOR · 9 MINOR · 11 NIT across the series.

## Top 3 fixes

1. **Post 008:137 — delete the "predicate locks on ranges" claim about REPEATABLE READ.** It directly contradicts post 006 (and PG reality: RR blocks phantoms via snapshots only; predicate/SIREAD locks exist under SERIALIZABLE). This is a factual error in the keystone post.
2. **Post 004 — render `<LostUpdateV1 />` (outline centerpiece) or drop the import, and replace the four invalid `title=` props on `<SqlSessions>` with `caption=` / add the prop to the kit.** Build-correctness issues.
3. **Post 007 — rewrite its `<SeriesNav>` to the object form used by all nine siblings (`prev={{title, slug}} next={{...}} current={7}`) with correct `/mvcc-tuple-versions` and `/database-isolation-visualised-mvcc-visibility-rules` routes (drop the bogus `/database/` prefix).**

Runners-up: 001's wrong `SHOW transaction_isolation` output (118-124), 002's `-10`/`+10` deadlock mismatch, series-wide SeriesNav `current=` gaps on 004/007/009/010, and a tag-consistency pass.

---

## Post 001 — Dirty Reads (`blog/2025-04-21-db-isolation-001-dirty-reads.mdx`)

- **MAJOR** `001-dirty-reads.mdx:118-124` — the inline SQL block claims that after `SET TRANSACTION ISOLATION LEVEL READ UNCOMMITTED`, `SHOW transaction_isolation` prints `read committed`. The verified transcript (`scratchpad/lab/out/dirty-read.txt`) shows the opposite: PG stores the GUC as `read uncommitted` (only its *behaviour* maps to RC). As written, the snippet's claimed output is wrong/unreproducible (outside a txn you get a WARNING and no set; inside one, SHOW prints `read uncommitted`). Contradicts both reality and this very post's SqlSessions step 3.
- **MINOR** outline beat missed: outline line 43 says verify should show `default_transaction_isolation`; post only shows `transaction_isolation`. Cosmetic deviation from the promise.
- **NIT** `SeriesNav.tsx:10` documents slug as route `/blog/<slug>`, posts pass bare `"/<slug>"` — confirm Docusaurus `routeBasePath`; if posts live under /blog, all nav links may 404 (series-wide check).
- Otherwise clean: transcript matches `dirty-read.txt` verbatim; Schedule/AnomalyMatrix/SqlSessions props valid ({level, phenomenon} highlight OK); truncate marker present at line 29; SeriesNav prev omitted correctly for part 1.

---

## Post 002 — Dirty Writes part 1 (`blog/2025-04-22-db-isolation-002-dirty-writes.mdx`)

- **MAJOR** `002-dirty-writes.mdx:230-250` — deadlock snippet contradicts its own setup: prose defines the scenario with `balance=balance-10` (lines 230-231), but the captured output shows `balance=balance+10`. One of them isn't what ran. Re-capture or fix the prose.
- **NIT** same snippet: "T2 rolls back here" (line 252) isn't derivable from the DETAIL lines shown (455/456 vs T1/T2 mapping never stated). Add one clause naming which pid was which session.
- **MINOR** outline beat deviation: outline promises `<DirtyWritesTimeline/>` as centerpiece; post instead uses generic kit `<Timeline>` configured to show the hypothetical lock-free engine. Arguably satisfies the editorial constraint better (constraint framing followed exactly), but the named component is unused — confirm it's intentional and either delete DirtyWritesTimeline or note why.
- Otherwise clean: SqlSessions matches `dirty-write.txt` verbatim including BLOCKED wait=Lock/transactionid, unblock-on-commit, final 700; editorial constraint (animation = hypothetical engine, stated explicitly at line 69) satisfied; WatchFor/AnomalyMatrix/IsoBadge/Verdict props valid; truncate marker line 30; SeriesNav chain 001→003 correct.

---

## Post 003 — Dirty Writes part 2 (`blog/2025-04-23-db-isolation-003-dirty-writes2.mdx`)

- **MINOR** `003-dirty-writes2.mdx:103-141` — the SqlSessions transcript (`balance = balance - 200`, block, commit, SELECT 800, ROLLBACK) has **no corresponding verified lab file** in `scratchpad/lab/out/` (`dirty-write.txt` is the part-1 scenario with literal values). Post claims captured output ("not a sketch" pattern from siblings); either capture it via interleave.sh or soften the claim.
- **MINOR** outline beat deviation: outline names `<TransactionsV5/>` as the demoing component; post uses `<FullScreenTransactionVisualizer/>`. Confirm intentional rename or that TransactionsV5 still exists/is referenced anywhere.
- **NIT** `003-dirty-writes2.mdx:32` — WatchFor item cites "Step 8: T2 aborts", but the adjacent Schedule has 5 steps; presumably refers to the visualizer's internal steps. Clarify which component the numbering belongs to.
- Otherwise clean: D-A undo-ambiguity diagram present (mermaid, lines 63-85); prose/transcript internally consistent (T2's blocked UPDATE then rollback leaves 800); props valid; truncate marker line 49; SeriesNav chain 002→004 correct.

---

## Post 004 — Lost Updates (`blog/2025-04-23-db-isolation-004-lost-updates.mdx`)

- **MAJOR** `004-lost-updates.mdx:11` — `LostUpdateV1` is imported but **never rendered**. Outline names it as the post's centerpiece visualizer. Either drop the import or add the component.
- **MAJOR** `004-lost-updates.mdx:83,104,140,161` — `title="..."` passed to `<SqlSessions>`, but `SqlSessionsProps` (`kit/SqlSessions.tsx`) has no `title` prop (only sessions/steps/isolation/caption/className). Silently ignored at best, TS/build error at worst. Use `caption` or add the prop.
- **MINOR** `004-lost-updates.mdx:19-31` — the opening SqlSessions is a byte-for-byte duplicate of the "READ COMMITTED" one at lines 82-95. Show it once; use the slot for something else.
- **NIT** transcript fidelity: post's `output` blocks omit psql's `-------` underline rows that the lab files (`lost-update-rc.txt`, `-rr.txt`, `-fix-forupdate.txt`, `-fix-atomic.txt`) contain, and fold the final-state table into T2's COMMIT output. Values/blocked markers/pids all match the lab; formatting is not verbatim.
- **MINOR** outline kit beats partially missed: no `<AnomalyMatrix>`, `<IsoBadge>`, or `<Verdict>` anywhere, though outline says every post carries them. Also `SeriesNav` lacks `current={4}` so the position pill won't render.
- Chain OK: prev 003 dirty-writes2, next 005 non-repeatable-read slug correct.

---

## Post 005 — Non-repeatable Read (`blog/2025-04-23-db-isolation-006-non-repetable-read.mdx`)

- **NIT** filename still says `006-non-repetable-read` (old numbering, misspelled "repetable") while the post is DB-005. Slugs are frozen so the URL is safe, but the filename will confuse contributors — rename file if cheap.
- Otherwise **No gaps found**: both SqlSessions match `nonrepeatable-rc.txt` / `-rr.txt` verbatim including the post-commit 150 read; "how MVCC saves you" framing per outline note delivered deliberately (Verdict allowed vs prevented); Schedule matches outline shape R1/W2/commit2/R1; AnomalyMatrix/IsoBadge/Verdict props valid; truncate marker line 31; SeriesNav chain 004→006 correct with current={5}; cost section covers serialization failures + snapshot/bloat/wraparound as promised.

---

## Post 006 — Phantom Read (`blog/2025-04-23-db-isolation-008-phantom-reads.mdx`)

- **NIT** filename says `008-phantom-reads` but post is DB-006 (old numbering); same rename-if-cheap note as 005.
- **NIT** `008-phantom-reads.mdx:86,97,119,130` — output underlines rendered as `-------` (7 dashes); lab files show `-----` (5). Cosmetic verbatim drift only; values match `phantom.txt` / `phantom-rr.txt` exactly.
- Otherwise **No gaps found**: row-vs-predicate contrast delivered as outline's key idea; "cannot lock a row that doesn't exist yet" present (line 52); standard-vs-PG divergence quoted from Table 13.1 footnote (lines 140-144) as promised; both transcripts verified; props valid; truncate marker line 37; SeriesNav chain 005→007 (`/mvcc-tuple-versions`) correct.

---

## Post 007 — Tuple Versions (`blog/2026-08-22-mvcc-tuple-versions.mdx`)

- **MAJOR** `mvcc-tuple-versions.mdx:166` — `<SeriesNav prev="/database/database-isolation-phantom-read" next="/database/database-isolation-visualised-mvcc-visibility-rules" />` is wrong twice: props must be `SeriesLink` objects `{title, slug}` (strings will render broken links), and the slugs carry a `/database/...` prefix no other post uses. Also missing `current={7}`. Should match sibling posts' pattern.
- **MINOR** `mvcc-tuple-versions.mdx:12` — `TupleChain` imported but never rendered; outline's D3 version-chain diagram was hand-rolled as mermaid instead (lines 75-84). Use `<TupleChain>` or drop the import.
- **NIT** xid drift between sections: Tuple figures + live-proof use txns 878–880 (`tuple-versions.txt`), but the heap_page_items/VACUUM blocks use 838–840 from a separate run. Disclosed as "second lab run", but a single consistent run would read cleaner.
- **NIT** outline beat "one paragraph each" consequences chain delivered ✓ (dead tuples/bloat/VACUUM/wraparound); "after VACUUM" verification present but not covered by `tuple-versions.txt` alone — confirm `dead-tuples.txt` backs lines 126-153.
- Otherwise clean: live-proof output matches `tuple-versions.txt` verbatim; `dead-tuples.txt` fully backs the heap_page_items + VACUUM blocks (lines 126-153); Tuple props valid; truncate marker line 18.

---

## Post 008 — Snapshot Visibility Rules (`blog/2025-04-23-db-isolation-007-visibility-rules.mdx`)

- **MAJOR** `007-visibility-rules.mdx:137` — contradicts post 006 head-on. Here: PG's RR blocks phantoms "via predicate locks on ranges rather than rows". Post 006 (line 157) says, correctly, that PostgreSQL does **not** do predicate locking at REPEATABLE READ at all — snapshots make phantoms impossible; true predicate locks exist only under SERIALIZABLE/SSI. Fix 008 to match 006 and the manual.
- **MINOR** outline beat deviation: outline names `<MvccVisibilityRules/>` as the visualizer; post uses `FullScreenMvccVisibilityRulesVisualizer`. Confirm intentional.
- **MINOR** frontmatter date `2025-05-23` doesn't match filename date `2025-04-23` (outline cross-cutting item #1).
- Otherwise clean: snapshot walkthrough matches `snapshot-internals.txt` verbatim including `935:937:935` and both post-commit re-reads; D4 decision tree present as promised ("highest-leverage diagram"); payoff replays 001/005/006 through the tree per outline; per-statement vs per-transaction line delivered (line 141); Snapshot component props valid; truncate marker line 30; SeriesNav chain 007→009 correct with current={8}; write-skew forward-ref to 009 present.

---

## Post 009 — Snapshot isolation is not serializable (`blog/2025-06-12-db-isolation-009-mvcc-dirty-writes.mdx`)

- **MINOR** `009-mvcc-dirty-writes.mdx:133` — `[DB-008](#)` is a dead link; should be `/database-isolation-visualised-mvcc-visibility-rules`.
- **MINOR** `009-mvcc-dirty-writes.mdx:19` — `[Part I](/)` links to the site root, not Part I. Dead-ish link.
- **NIT** `SeriesNav` slugs (lines 217-218) lack the leading `/` every other post uses — inconsistent; verify Docusaurus resolution.
- **NIT** missing `current={9}` on SeriesNav (position pill won't render).
- Otherwise clean: RR + SERIALIZABLE transcripts match `writeskew-rr.txt` / `writeskew-ser.txt` verbatim incl. pivot reason code and final states; two-doctors canonical example per outline; D7 rw-antidependency mermaid present; "reads leave no trace" argument delivered; both fixes (SSI / materialised lock row) present; filename rename from "...copy.mdx" done (outline cross-cutting #2 ✓); truncate marker line 30.

---

## Post 010 — When anomalies compound (`blog/2025-06-12-db-isolation-010-dual-anomalies.mdx`)

- **MINOR** tags are `[databases, transactions, postgres]` but outline cross-cutting #6 wants consistent `[databases, transactions]` + mvcc where relevant; siblings all carry `mvcc`. Also this is the only post whose tags dropped `mvcc`... and 002/003 use `locking` instead — series-wide tag pass needed.
- **NIT** SeriesNav missing `current={10}` (position pill won't render); prev slug correct, correctly no next for the finale.
- Otherwise **No gaps found**: dirty-read→lost-update chain walked as promised; full `<AnomalyMatrix />` with no highlight ✓; D8 decision flowchart ✓; cost table ✓; retry-loops-not-optional beat (ch13.5) ✓; closing "3 real levels, not 4" line verbatim from outline; `<WatchFor>` children usage is a supported prop form (kit WatchFor.tsx:10-13); truncate marker line 16; correct finale nav.

---
