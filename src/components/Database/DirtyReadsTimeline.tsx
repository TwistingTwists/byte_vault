// src/components/Database/DirtyReadsTimeline.tsx
//
// The dirty-read schedule from DB-001, played out on the hypothetical engine the
// post describes: no MVCC, no read locks, so an uncommitted write is visible in
// the row. T1 writes 5000 over alice's real balance of 1000 and never commits;
// T2 reads it, commits a withdrawal against it, and only then does T1 abort.
//
// That last beat is the whole anomaly. A dirty read where the writer *commits*
// is indistinguishable in outcome from a non-repeatable read — the value the
// reader saw turns out to be true. Only the abort makes the read provably
// phantom, which is why the schedule here is ANSI A1: w1(x) r2(x) c2 a1.
//
// Step numbering is load-bearing: the <WatchFor> block directly above this
// component in the post calls out steps 2 (write), 4 (dirty read) and 6 (abort),
// and the paragraph below it says "step 4 cannot happen" in PostgreSQL. STEPS[0]
// is the pre-run initial state and deliberately gets no dot on the lanes, so
// event N on the timeline is step N in the prose.
//
// Each step is an explicit, self-contained snapshot rather than a diff applied
// on top of the previous one — "what does T1/T2 show at step N" is then trivially
// correct and auditable, with no incremental-update drift.

import React, { useCallback, useEffect, useRef, useState } from 'react';

type Actor = 'T1' | 'T2' | null;

interface DbState {
  committedValue: string;
  uncommittedValue: string | null;
  writerTx: Actor;
}

interface TxState {
  status: 'idle' | 'open' | 'holding_uncommitted_write' | 'dirty_read' | 'committed' | 'aborted';
  lastReadValue: string | null;
  isDirtyRead: boolean;
  /** The value this tx read has since been proven never to have existed. */
  readVanished: boolean;
}

interface StepState {
  actor: Actor; // who acts in this step; drives which timeline lane it sits on
  label: string; // short timeline label
  caption: string; // one-line narrative shown below the panels
  anomaly?: boolean;
  db: DbState;
  t1: TxState;
  t2: TxState;
}

const DB_KEY = 'balance';
const INITIAL_VALUE = '1000';
const WRITTEN_VALUE = '5000';

const IDLE: TxState = { status: 'idle', lastReadValue: null, isDirtyRead: false, readVanished: false };
const OPEN: TxState = { status: 'open', lastReadValue: null, isDirtyRead: false, readVanished: false };
const T1_WROTE: TxState = { status: 'holding_uncommitted_write', lastReadValue: null, isDirtyRead: false, readVanished: false };

const COMMITTED_DB: DbState = { committedValue: INITIAL_VALUE, uncommittedValue: null, writerTx: null };
const DIRTY_DB: DbState = { committedValue: INITIAL_VALUE, uncommittedValue: WRITTEN_VALUE, writerTx: 'T1' };

// STEPS[0] is the initial state, not an event: the lanes render STEPS[1..6], so
// timeline event N === STEPS[N] === "step N" as the post's WatchFor numbers them.
const STEPS: StepState[] = [
  {
    actor: null, label: 'start',
    caption: `Initial state: ${DB_KEY} = ${INITIAL_VALUE}, committed. Neither transaction has started.`,
    db: COMMITTED_DB, t1: IDLE, t2: IDLE,
  },
  {
    actor: 'T1', label: 'BEGIN',
    caption: `T1 begins.`,
    db: COMMITTED_DB, t1: OPEN, t2: IDLE,
  },
  {
    actor: 'T1', label: `W ${WRITTEN_VALUE}`,
    caption: `T1 writes ${DB_KEY} = ${WRITTEN_VALUE} and does not commit. In this engine that value lands directly in the row.`,
    db: DIRTY_DB, t1: T1_WROTE, t2: IDLE,
  },
  {
    actor: 'T2', label: 'BEGIN',
    caption: `T2 begins, while T1's write is still in flight.`,
    db: DIRTY_DB, t1: T1_WROTE, t2: OPEN,
  },
  {
    actor: 'T2', label: `R → ${WRITTEN_VALUE}`, anomaly: true,
    caption: `T2 reads ${DB_KEY} → ${WRITTEN_VALUE} — a dirty read: no commit stands behind this value.`,
    db: DIRTY_DB, t1: T1_WROTE,
    t2: { status: 'dirty_read', lastReadValue: WRITTEN_VALUE, isDirtyRead: true, readVanished: false },
  },
  {
    actor: 'T2', label: 'COMMIT',
    caption: `T2 commits, authorising the withdrawal against the ${WRITTEN_VALUE} it read.`,
    db: DIRTY_DB, t1: T1_WROTE,
    t2: { status: 'committed', lastReadValue: WRITTEN_VALUE, isDirtyRead: true, readVanished: false },
  },
  {
    actor: 'T1', label: 'ABORT',
    caption: `T1 aborts. The ${WRITTEN_VALUE} evaporates — ${DB_KEY} is ${INITIAL_VALUE} again, and T2 has already committed against money that never existed.`,
    db: COMMITTED_DB,
    t1: { status: 'aborted', lastReadValue: null, isDirtyRead: false, readVanished: false },
    t2: { status: 'committed', lastReadValue: WRITTEN_VALUE, isDirtyRead: true, readVanished: true },
  },
];

const LAST_STEP = STEPS.length - 1;
const EVENTS = STEPS.slice(1); // the six numbered events that get lane dots
const LAST_EVENT = EVENTS.length - 1;

// The uncommitted window: from T1's write (step 2) to T1's abort (step 6).
// Indices into EVENTS; the matching STEPS index is always one higher.
const WRITE_EVENT = 1;
const ABORT_EVENT = LAST_EVENT;
const WRITE_STEP = WRITE_EVENT + 1;
const ABORT_STEP = ABORT_EVENT + 1;

// Lane geometry. Rules, dots and the window bar all resolve through the same
// two constants, so they stay aligned at every width — mixing a rem inset for
// the rules with a percentage for the dots only agrees at one viewport size.
const LANE_LEFT = '2.25rem';
const LANE_RIGHT = '0.5rem';
const SPAN = `(100% - ${LANE_LEFT} - ${LANE_RIGHT})`;
const posAt = (f: number) => `calc(${LANE_LEFT} + ${SPAN} * ${f})`;
const spanOf = (f: number) => `calc(${SPAN} * ${f})`;
const fracOf = (i: number) => i / LAST_EVENT;

const actorColor = (actor: Actor) =>
  actor === 'T1'
    ? 'text-cyan-700 dark:text-cyan-400'
    : actor === 'T2'
    ? 'text-orange-700 dark:text-orange-400'
    : 'text-gray-400 dark:text-gray-500';

const statusLabel: Record<TxState['status'], string> = {
  idle: 'idle',
  open: 'open',
  holding_uncommitted_write: 'holding uncommitted write',
  dirty_read: 'dirty read',
  committed: 'committed',
  aborted: 'aborted',
};

const DirtyReadsTimeline: React.FC = () => {
  const [currentStep, setCurrentStep] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [speed, setSpeed] = useState(1);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const clearTimer = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const reset = useCallback(() => {
    clearTimer();
    setIsRunning(false);
    setCurrentStep(0);
  }, []);

  const stepForward = useCallback(() => {
    setCurrentStep(prev => Math.min(prev + 1, LAST_STEP));
  }, []);

  const handlePlay = useCallback(() => {
    if (currentStep >= LAST_STEP) setCurrentStep(0);
    setIsRunning(true);
  }, [currentStep]);

  const handlePause = useCallback(() => {
    setIsRunning(false);
    clearTimer();
  }, []);

  const handleStep = useCallback(() => {
    if (!isRunning && currentStep < LAST_STEP) stepForward();
  }, [isRunning, currentStep, stepForward]);

  useEffect(() => {
    if (isRunning && currentStep < LAST_STEP) {
      clearTimer();
      intervalRef.current = setInterval(stepForward, 1000 / speed);
    } else {
      clearTimer();
      if (isRunning && currentStep >= LAST_STEP) setIsRunning(false);
    }
    return clearTimer;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning, speed, currentStep]);

  const { db, t1, t2, caption } = STEPS[currentStep];

  const displayValue = db.uncommittedValue
    ? `${db.committedValue} → ${db.uncommittedValue} (uncommitted, ${db.writerTx})`
    : db.committedValue;

  const playLabel = currentStep >= LAST_STEP ? 'Replay' : isRunning ? 'Playing…' : 'Play';
  const stepLabel = currentStep === 0 ? 'start' : `step ${currentStep}/${EVENTS.length}`;

  // The window during which 5000 exists but is not committed. It grows with the
  // schedule rather than being drawn to its full future extent — at step 4 the
  // abort has not happened yet and the diagram must not telegraph it — and then
  // disappears entirely at the abort, which is the point of the whole graphic.
  const windowLive = currentStep >= WRITE_STEP && currentStep < ABORT_STEP;
  const windowEnd = Math.min(currentStep - 1, ABORT_EVENT);

  return (
    <div className="not-prose w-full my-6 text-sm border border-gray-300 dark:border-gray-700 rounded-md overflow-hidden">
      {/* Header: current db state, the one number that matters */}
      <div className="flex items-baseline justify-between gap-3 px-3 py-2 border-b border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60">
        <span className="font-mono text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
          Dirty read · {stepLabel}
        </span>
        <span className="font-mono text-xs text-gray-700 dark:text-gray-300 truncate">
          {DB_KEY}: <span className={db.uncommittedValue ? 'text-amber-600 dark:text-amber-400' : 'text-gray-900 dark:text-gray-100'}>{displayValue}</span>
        </span>
      </div>

      {/* Timeline: two lanes, one per transaction, events directly labeled */}
      <div className="px-4 pt-4 pb-3 border-b border-gray-200 dark:border-gray-800">
        <div className="relative h-24">
          {/* lane rules */}
          <div className="absolute h-px bg-gray-300 dark:bg-gray-700" style={{ left: LANE_LEFT, right: LANE_RIGHT, top: '25%' }} />
          <div className="absolute h-px bg-gray-300 dark:bg-gray-700" style={{ left: LANE_LEFT, right: LANE_RIGHT, top: '75%' }} />
          {/* lane labels */}
          <span className={`absolute left-0 text-xs font-semibold ${actorColor('T1')}`} style={{ top: '25%', transform: 'translateY(-50%)' }}>T1</span>
          <span className={`absolute left-0 text-xs font-semibold ${actorColor('T2')}`} style={{ top: '75%', transform: 'translateY(-50%)' }}>T2</span>

          {/* the uncommitted-write window on T1's lane — gone the moment T1 aborts */}
          {windowLive && (
            <div
              className="absolute h-0.5 bg-amber-400/80 dark:bg-amber-500/70 transition-all duration-150"
              style={{
                left: posAt(fracOf(WRITE_EVENT)),
                width: spanOf(fracOf(windowEnd) - fracOf(WRITE_EVENT)),
                top: '25%',
                transform: 'translateY(-50%)',
              }}
            />
          )}

          {EVENTS.map((step, i) => {
            const stepIndex = i + 1; // === the step number shown in the post's prose
            const f = fracOf(i);
            const left = posAt(f);
            const top = step.actor === 'T1' ? '25%' : '75%';
            const done = stepIndex < currentStep;
            const isCurrent = stepIndex === currentStep;
            const color = step.anomaly ? 'amber' : step.actor === 'T1' ? 'cyan' : 'orange';
            const dotColorClass = done || isCurrent
              ? color === 'amber'
                ? 'bg-amber-500 border-amber-500'
                : color === 'cyan'
                ? 'bg-cyan-600 border-cyan-600 dark:bg-cyan-400 dark:border-cyan-400'
                : 'bg-orange-600 border-orange-600 dark:bg-orange-400 dark:border-orange-400'
              : 'bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-600';
            const labelColorClass = step.anomaly
              ? 'text-amber-700 dark:text-amber-400 font-semibold'
              : actorColor(step.actor);

            // First and last labels anchor to their inner edge so they cannot be
            // clipped by the card's overflow-hidden; the rest stay centered.
            const labelX = i === 0 ? '0' : i === LAST_EVENT ? '-100%' : '-50%';
            const labelStyle: React.CSSProperties = step.actor === 'T1'
              ? { left, top: 'calc(25% - 10px)', transform: `translate(${labelX}, -100%)` }
              : { left, top: 'calc(75% + 10px)', transform: `translate(${labelX}, 0)` };

            return (
              <React.Fragment key={stepIndex}>
                <span
                  className={`absolute whitespace-nowrap text-[11px] leading-none ${labelColorClass}`}
                  style={labelStyle}
                >
                  {step.label}
                </span>
                <div
                  className={`absolute w-2.5 h-2.5 rounded-full border transition-colors duration-150 ${dotColorClass} ${isCurrent ? 'ring-2 ring-offset-1 ring-offset-white dark:ring-offset-gray-900 ring-gray-400 dark:ring-gray-500' : ''}`}
                  style={{ left, top, transform: 'translate(-50%, -50%)' }}
                />
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Two transaction panels, split by a single hairline */}
      <div className="grid grid-cols-2 gap-px bg-gray-200 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-800">
        {([['T1', t1], ['T2', t2]] as const).map(([name, tx]) => (
          <div
            key={name}
            className={`bg-white dark:bg-gray-900 px-3 py-2 ${tx.isDirtyRead ? 'border-l-2 border-amber-500' : ''}`}
          >
            <div className={`text-xs font-semibold mb-1 ${actorColor(name)}`}>{name}</div>
            <dl className="font-mono text-xs space-y-0.5">
              <div className="flex justify-between gap-3">
                <dt className="text-gray-400 dark:text-gray-500">status</dt>
                <dd className={tx.isDirtyRead ? 'text-amber-700 dark:text-amber-400 font-semibold' : 'text-gray-800 dark:text-gray-200'}>
                  {statusLabel[tx.status]}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-gray-400 dark:text-gray-500">read</dt>
                <dd className="text-gray-800 dark:text-gray-200 truncate">
                  {tx.lastReadValue === null ? (
                    '—'
                  ) : tx.readVanished ? (
                    <span className="text-amber-700 dark:text-amber-400 font-semibold">
                      <s>{tx.lastReadValue}</s> · never existed
                    </span>
                  ) : (
                    tx.lastReadValue
                  )}
                </dd>
              </div>
            </dl>
          </div>
        ))}
      </div>

      {/* Caption: narrative for the current step */}
      <div
        aria-live="polite"
        className="px-4 py-2 text-xs text-gray-600 dark:text-gray-300 border-b border-gray-200 dark:border-gray-800 min-h-[2.25rem] flex items-center"
      >
        {caption}
      </div>

      {/* Controls: text-weight buttons, no chrome */}
      <div className="flex flex-wrap items-center gap-4 px-3 py-2 text-xs text-gray-600 dark:text-gray-300">
        <button
          onClick={handlePlay}
          disabled={isRunning}
          className="underline decoration-dotted underline-offset-2 hover:text-blue-600 dark:hover:text-blue-400 disabled:no-underline disabled:text-gray-400 disabled:dark:text-gray-600"
        >
          {playLabel}
        </button>
        <button
          onClick={handlePause}
          disabled={!isRunning}
          className="underline decoration-dotted underline-offset-2 hover:text-blue-600 dark:hover:text-blue-400 disabled:no-underline disabled:text-gray-400 disabled:dark:text-gray-600"
        >
          Pause
        </button>
        <button
          onClick={handleStep}
          disabled={isRunning || currentStep >= LAST_STEP}
          className="underline decoration-dotted underline-offset-2 hover:text-blue-600 dark:hover:text-blue-400 disabled:no-underline disabled:text-gray-400 disabled:dark:text-gray-600"
        >
          Step
        </button>
        <button onClick={reset} className="underline decoration-dotted underline-offset-2 hover:text-blue-600 dark:hover:text-blue-400">
          Reset
        </button>
        <span className="ml-auto flex items-center gap-2 text-gray-400 dark:text-gray-500">
          <label htmlFor="drt-speed">speed</label>
          <input
            id="drt-speed"
            type="range"
            min="0.2"
            max="5"
            step="0.1"
            value={speed}
            onChange={e => setSpeed(parseFloat(e.target.value))}
            className="w-16 accent-gray-500 dark:accent-gray-400"
          />
          <span className="tabular-nums w-8 text-right">{speed.toFixed(1)}×</span>
        </span>
      </div>
    </div>
  );
};

export default DirtyReadsTimeline;
