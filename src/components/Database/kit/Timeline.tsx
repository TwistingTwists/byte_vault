// src/components/Database/kit/Timeline.tsx
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { Pause, Play, RotateCcw, SkipForward } from 'lucide-react';
import {
  BLOCK,
  LABEL,
  MONO_SM,
  RADIUS,
  SEMANTIC,
  SURFACE,
  TEXT,
  sameTx,
  toneForTx,
} from './tokens';

export interface TimelineRowState {
  /** The value the watched row holds after this step. */
  value: string;
  /** Session responsible for it. Omit for the initial committed value. */
  by?: string;
  /** True when the value has been written but not committed. */
  pending?: boolean;
}

export interface TimelineStep {
  /** Session performing the operation. Omit for a narrator beat. */
  tx?: string;
  /** The operation, kept short enough to sit on a chip. */
  op: string;
  /** One sentence of narration, shown while this step is current. */
  note?: string;
  /** Marks the step where the anomaly actually happens. */
  highlight?: boolean;
  /** New state of the watched row, if this step changed it. */
  row?: TimelineRowState;
}

export interface TimelineProps {
  /** Lane order, top to bottom. Defaults to ['T1', 'T2']. */
  sessions?: string[];
  /** Operations in execution order. Time flows left to right. */
  steps: TimelineStep[];
  /** Heading above the track. */
  title?: string;
  /** Name of the row being watched, e.g. "accounts.balance (id=1)". */
  rowLabel?: string;
  /** Committed value before step 1. */
  initialValue?: string;
  /** Milliseconds per step while playing. */
  stepMs?: number;
  /** Caption under the track. */
  caption?: string;
  className?: string;
}

/**
 * A played-back interleaving: one lane per session, time running left to
 * right, with the watched row's value tracked underneath.
 *
 * `Schedule` is the still photograph of a schedule; this is the film. Use it
 * when the *order* of writes is the point and the reader needs to watch one
 * land on top of another.
 */
export default function Timeline({
  sessions = ['T1', 'T2'],
  steps,
  title,
  rowLabel = 'row',
  initialValue,
  stepMs = 1500,
  caption,
  className,
}: TimelineProps) {
  const total = steps.length;
  const [current, setCurrent] = useState(0); // 0 = nothing has happened yet
  const [playing, setPlaying] = useState(false);
  const cellRefs = useRef<(HTMLDivElement | null)[]>([]);

  const atEnd = current >= total;

  /* Playback ------------------------------------------------------- */

  useEffect(() => {
    if (!playing) return;
    if (atEnd) {
      setPlaying(false);
      return;
    }
    const id = setTimeout(() => setCurrent((c) => c + 1), stepMs);
    return () => clearTimeout(id);
  }, [playing, atEnd, current, stepMs]);

  // Keep the leading edge of the animation in view on narrow screens.
  useEffect(() => {
    if (current === 0) return;
    cellRefs.current[current - 1]?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'center',
    });
  }, [current]);

  const play = useCallback(() => {
    if (atEnd) setCurrent(0);
    setPlaying(true);
  }, [atEnd]);

  const stepForward = useCallback(() => {
    setPlaying(false);
    setCurrent((c) => Math.min(c + 1, total));
  }, [total]);

  const reset = useCallback(() => {
    setPlaying(false);
    setCurrent(0);
  }, []);

  /* Derived ------------------------------------------------------- */

  /** First and last step index each session appears in, for its lifeline. */
  const spans = useMemo(() => {
    const out: Record<string, { from: number; to: number }> = {};
    steps.forEach((s, i) => {
      if (!s.tx) return;
      const key = sessions.find((n) => sameTx(n, s.tx!)) ?? s.tx;
      if (!out[key]) out[key] = { from: i, to: i };
      else out[key].to = i;
    });
    return out;
  }, [steps, sessions]);

  /** The row's state after each step, carried forward when unchanged. */
  const rowStates = useMemo(() => {
    let last: TimelineRowState | undefined = initialValue
      ? { value: initialValue }
      : undefined;
    return steps.map((s) => {
      if (s.row) last = s.row;
      return { state: last, changed: Boolean(s.row) };
    });
  }, [steps, initialValue]);

  const active = current > 0 ? steps[current - 1] : undefined;
  const gridTemplateColumns = `9rem repeat(${total}, minmax(8.5rem, 1fr))`;

  /** How a cell at index `i` reads relative to the playhead. */
  const phase = (i: number): 'past' | 'now' | 'future' =>
    i < current - 1 ? 'past' : i === current - 1 ? 'now' : 'future';

  return (
    <figure
      className={clsx(
        BLOCK,
        'overflow-hidden border',
        RADIUS.lg,
        SURFACE.card,
        SURFACE.border,
        SURFACE.shadow,
        className,
      )}
    >
      {title && (
        <div className={clsx('border-b px-4 py-3', SURFACE.borderSoft, SURFACE.panel)}>
          <h4 className={clsx(LABEL, TEXT.secondary, 'm-0')}>{title}</h4>
        </div>
      )}

      <div className="overflow-x-auto">
        <div style={{ minWidth: 'fit-content' }}>
          {/* Time axis */}
          <div
            className={clsx('grid border-b', SURFACE.borderSoft, SURFACE.panel)}
            style={{ gridTemplateColumns }}
          >
            <div className={clsx('px-4 py-2', LABEL, TEXT.faint)}>Time →</div>
            {steps.map((s, i) => (
              <div
                key={i}
                className={clsx(
                  'border-l px-3 py-2 text-[0.625rem] font-semibold tabular-nums',
                  SURFACE.borderSoft,
                  phase(i) === 'now'
                    ? s.highlight
                      ? SEMANTIC.anomaly.text
                      : TEXT.strong
                    : TEXT.faint,
                )}
              >
                {i + 1}
              </div>
            ))}
          </div>

          {/* Session lanes */}
          {sessions.map((name) => {
            const tone = toneForTx(name, sessions);
            const span = spans[name];
            return (
              <div
                key={name}
                className={clsx('grid border-b', SURFACE.borderSoft)}
                style={{ gridTemplateColumns }}
              >
                <div className="flex items-center gap-2 px-4 py-4">
                  <span
                    aria-hidden="true"
                    className={clsx('h-2 w-2 shrink-0 rounded-full', tone.accent)}
                  />
                  <span className={clsx('text-xs font-semibold', tone.text)}>
                    {name}
                  </span>
                </div>

                {steps.map((s, i) => {
                  const owns = Boolean(s.tx) && sameTx(name, s.tx!);
                  const alive = span && i >= span.from && i <= span.to;
                  const p = phase(i);
                  return (
                    <div
                      key={i}
                      ref={owns ? (el) => {
                        cellRefs.current[i] = el;
                      } : undefined}
                      className={clsx(
                        'relative flex items-center border-l px-3 py-4',
                        SURFACE.borderSoft,
                      )}
                    >
                      {/* Lifeline */}
                      {alive && (
                        <span
                          aria-hidden="true"
                          className={clsx(
                            'absolute inset-x-0 top-1/2 h-px -translate-y-1/2',
                            i < current
                              ? tone.accent
                              : 'bg-slate-200 dark:bg-slate-700',
                            i < current ? 'opacity-40' : 'opacity-60',
                          )}
                        />
                      )}

                      {owns && (
                        <span
                          className={clsx(
                            'relative z-[1] inline-flex w-fit items-center border px-2 py-1 transition-opacity duration-300',
                            RADIUS.md,
                            MONO_SM,
                            s.highlight && p !== 'future'
                              ? SEMANTIC.anomaly.chip
                              : tone.chip,
                            p === 'future' && 'opacity-25',
                            p === 'now' &&
                              (s.highlight
                                ? 'ring-2 ring-rose-400/50 dark:ring-rose-500/50'
                                : 'ring-2 ring-slate-300/60 dark:ring-slate-600/60'),
                          )}
                        >
                          {s.op}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}

          {/* The watched row */}
          <div className="grid" style={{ gridTemplateColumns }}>
            <div className="flex items-center px-4 py-4">
              <span className={clsx(LABEL, TEXT.faint)}>{rowLabel}</span>
            </div>
            {rowStates.map(({ state, changed }, i) => {
              const p = phase(i);
              const show = changed && p !== 'future' && state;
              return (
                <div
                  key={i}
                  className={clsx(
                    'flex items-center border-l px-3 py-4',
                    SURFACE.borderSoft,
                  )}
                >
                  {show ? (
                    <span
                      className={clsx(
                        'inline-flex w-fit items-center gap-1.5 border px-2 py-1',
                        RADIUS.md,
                        MONO_SM,
                        state!.pending
                          ? clsx(
                              'border-dashed',
                              state!.by
                                ? toneForTx(state!.by, sessions).chip
                                : SEMANTIC.neutral.chip,
                            )
                          : clsx(SURFACE.inset, SURFACE.border, TEXT.primary),
                      )}
                      title={
                        state!.pending
                          ? `uncommitted, written by ${state!.by ?? 'an in-flight transaction'}`
                          : 'committed'
                      }
                    >
                      {state!.value}
                      {state!.pending && (
                        <span className="text-[0.625rem] opacity-70">
                          uncommitted
                        </span>
                      )}
                    </span>
                  ) : (
                    <span
                      aria-hidden="true"
                      className="block h-px w-4 bg-slate-200 dark:bg-slate-700"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Narration + controls */}
      <div
        className={clsx(
          'flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3',
          SURFACE.borderSoft,
          SURFACE.panel,
        )}
      >
        <p
          aria-live="polite"
          className={clsx(
            'm-0 min-h-[2.5em] max-w-prose flex-1 text-sm leading-snug',
            active?.highlight ? SEMANTIC.anomaly.text : TEXT.secondary,
          )}
        >
          {active
            ? (active.note ?? active.op)
            : 'Press play to run the schedule one step at a time.'}
        </p>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className={clsx('mr-1 text-xs tabular-nums', TEXT.faint)}>
            {current} / {total}
          </span>
          <Button
            onClick={playing ? () => setPlaying(false) : play}
            label={playing ? 'Pause' : atEnd ? 'Replay' : 'Play'}
            icon={playing ? Pause : Play}
          />
          <Button
            onClick={stepForward}
            label="Step"
            icon={SkipForward}
            disabled={atEnd}
          />
          <Button onClick={reset} label="Reset" icon={RotateCcw} disabled={current === 0} />
        </div>
      </div>

      {caption && (
        <figcaption
          className={clsx(
            'border-t px-4 py-3 text-xs',
            SURFACE.borderSoft,
            SURFACE.panel,
            TEXT.muted,
          )}
        >
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

function Button({
  onClick,
  label,
  icon: Icon,
  disabled,
}: {
  onClick: () => void;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={clsx(
        'inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-xs font-medium transition-colors',
        RADIUS.md,
        SURFACE.card,
        SURFACE.border,
        TEXT.secondary,
        'hover:bg-slate-50 dark:hover:bg-slate-800',
        'disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent',
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}
