// src/components/Database/kit/Schedule.tsx
import React from 'react';
import clsx from 'clsx';
import { ArrowDown } from 'lucide-react';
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

export interface ScheduleStep {
  /** Which session performs the operation, e.g. "T1". */
  tx: string;
  /** The operation itself, e.g. "UPDATE accounts SET bal = 90" or "read(x) -> 100". */
  op: string;
  /** Short aside shown under the operation. */
  note?: string;
  /** Marks the step where the anomaly actually occurs. */
  highlight?: boolean;
}

export interface ScheduleProps {
  /** Column order, left to right. Defaults to ['T1', 'T2']. */
  sessions?: string[];
  /** Operations in the order they execute. Time flows downward. */
  steps: ScheduleStep[];
  /** Optional heading above the strip. */
  title?: string;
  /** Optional caption under the strip. */
  caption?: string;
  className?: string;
}

/**
 * A static (deliberately non-animated) interleaving strip: one column per
 * session, one row per operation, so the schedule reads top to bottom.
 */
export default function Schedule({
  sessions = ['T1', 'T2'],
  steps,
  title,
  caption,
  className,
}: ScheduleProps) {
  const gridTemplateColumns = `2.75rem repeat(${sessions.length}, minmax(9.5rem, 1fr))`;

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
        <div
          className={clsx(
            'border-b px-4 py-3',
            SURFACE.borderSoft,
            SURFACE.panel,
          )}
        >
          <h4 className={clsx(LABEL, TEXT.secondary, 'm-0')}>{title}</h4>
        </div>
      )}

      <div className="overflow-x-auto">
        <div className="min-w-full" style={{ minWidth: 'fit-content' }}>
          {/* Header */}
          <div
            className={clsx(
              'grid border-b',
              SURFACE.borderSoft,
              SURFACE.panel,
            )}
            style={{ gridTemplateColumns }}
          >
            <div
              className={clsx(
                'flex items-center justify-center px-2 py-2.5',
                LABEL,
                TEXT.faint,
              )}
              title="Time flows downward"
            >
              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="sr-only">Time</span>
            </div>
            {sessions.map((s) => {
              const t = toneForTx(s, sessions);
              return (
                <div
                  key={s}
                  className={clsx(
                    'flex items-center gap-2 border-l px-3 py-2.5',
                    SURFACE.borderSoft,
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={clsx('h-2 w-2 shrink-0 rounded-full', t.accent)}
                  />
                  <span className={clsx('text-xs font-semibold', t.text)}>
                    {s}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Rows */}
          {steps.map((step, i) => {
            const tone = toneForTx(step.tx, sessions);
            return (
              <div
                key={`${step.tx}-${i}`}
                className={clsx(
                  'grid border-b last:border-b-0',
                  SURFACE.borderSoft,
                  step.highlight && SEMANTIC.anomaly.surface,
                )}
                style={{ gridTemplateColumns }}
              >
                {/* Time gutter */}
                <div className="relative flex items-start justify-center px-2 py-3">
                  <span
                    aria-hidden="true"
                    className={clsx(
                      'absolute top-0 bottom-0 left-1/2 w-px -translate-x-1/2',
                      'bg-slate-200 dark:bg-slate-700',
                    )}
                  />
                  <span
                    className={clsx(
                      'relative z-[1] flex h-5 w-5 items-center justify-center rounded-full text-[0.625rem] font-semibold tabular-nums',
                      step.highlight
                        ? clsx(
                            SEMANTIC.anomaly.surfaceStrong,
                            SEMANTIC.anomaly.text,
                          )
                        : clsx(SURFACE.panel, TEXT.faint),
                      'ring-1 ring-slate-200 dark:ring-slate-700',
                    )}
                  >
                    {i + 1}
                  </span>
                </div>

                {sessions.map((s) => {
                  const isOwner = sameTx(s, step.tx);
                  return (
                    <div
                      key={s}
                      className={clsx(
                        'border-l px-3 py-3',
                        SURFACE.borderSoft,
                      )}
                    >
                      {isOwner ? (
                        <div className="flex flex-col gap-1">
                          <span
                            className={clsx(
                              'inline-flex w-fit items-center border px-2 py-1',
                              RADIUS.md,
                              MONO_SM,
                              tone.chip,
                              step.highlight &&
                                'ring-2 ring-rose-400/40 dark:ring-rose-500/40',
                            )}
                          >
                            {step.op}
                          </span>
                          {step.note && (
                            <span
                              className={clsx(
                                'text-[0.6875rem] leading-snug',
                                step.highlight
                                  ? SEMANTIC.anomaly.text
                                  : TEXT.muted,
                              )}
                            >
                              {step.note}
                            </span>
                          )}
                        </div>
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
            );
          })}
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
