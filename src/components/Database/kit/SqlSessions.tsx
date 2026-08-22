// src/components/Database/kit/SqlSessions.tsx
import React from 'react';
import clsx from 'clsx';
import { Hourglass, OctagonX, Terminal } from 'lucide-react';
import {
  BLOCK,
  LABEL,
  MONO,
  MONO_SM,
  RADIUS,
  SEMANTIC,
  SURFACE,
  TEXT,
  sameTx,
  toneForTx,
} from './tokens';

export interface SqlSession {
  /** Session label, e.g. "T1" or "psql #1". */
  name: string;
}

export interface SqlStep {
  /** Which session ran the statement. Matched against `sessions[].name`. */
  tx: string;
  /** The SQL as typed. Newlines are preserved. */
  sql: string;
  /** Captured psql output, verbatim. Newlines are preserved. */
  output?: string;
  /** The statement blocked waiting on a lock instead of returning. */
  blocked?: boolean;
  /** The statement failed, e.g. "ERROR:  could not serialize access ...". */
  error?: string;
  /** Short prose aside under the statement. */
  note?: string;
}

export interface SqlSessionsProps {
  /** Columns, left to right. */
  sessions: SqlSession[];
  /** Statements in execution order. */
  steps: SqlStep[];
  /** Isolation level these sessions run at, shown in the header. */
  isolation?: string;
  /** Optional caption under the transcript. */
  caption?: string;
  className?: string;
}

/* ------------------------------------------------------------------ */

function OutputBlock({ text }: { text: string }) {
  return (
    <div
      className={clsx(
        'mt-2 overflow-x-auto border px-3 py-2',
        RADIUS.md,
        SURFACE.inset,
        SURFACE.borderSoft,
      )}
    >
      <div className={clsx(LABEL, TEXT.faint, 'mb-1')}>output</div>
      <pre
        className={clsx(
          'm-0 bg-transparent p-0 whitespace-pre',
          MONO_SM,
          TEXT.secondary,
        )}
      >
        {text}
      </pre>
    </div>
  );
}

function BlockedBlock() {
  return (
    <div
      className={clsx(
        'mt-2 flex items-center gap-2 border border-dashed px-3 py-2',
        RADIUS.md,
        SEMANTIC.neutral.surface,
        'border-slate-300 dark:border-slate-600',
      )}
    >
      <Hourglass
        className={clsx('h-3.5 w-3.5 shrink-0', TEXT.muted)}
        aria-hidden="true"
      />
      <span className={clsx('text-xs font-medium', TEXT.secondary)}>
        blocked — waiting on a lock
      </span>
    </div>
  );
}

function ErrorBlock({ text }: { text: string }) {
  return (
    <div
      className={clsx(
        'mt-2 border px-3 py-2',
        RADIUS.md,
        SEMANTIC.error.surface,
        SEMANTIC.error.border,
      )}
    >
      <div className="flex items-start gap-2">
        <OctagonX
          className={clsx('mt-0.5 h-3.5 w-3.5 shrink-0', SEMANTIC.error.text)}
          aria-hidden="true"
        />
        <pre
          className={clsx(
            'm-0 overflow-x-auto bg-transparent p-0 whitespace-pre',
            MONO_SM,
            SEMANTIC.error.text,
          )}
        >
          {text}
        </pre>
      </div>
    </div>
  );
}

function StepCard({
  step,
  index,
  sessionNames,
}: {
  step: SqlStep;
  index: number;
  sessionNames: string[];
}) {
  const tone = toneForTx(step.tx, sessionNames);
  const isError = Boolean(step.error);

  return (
    <div
      className={clsx(
        'border',
        RADIUS.md,
        SURFACE.card,
        isError ? SEMANTIC.error.border : tone.border,
      )}
    >
      <div
        className={clsx(
          'flex items-center gap-2 border-b px-3 py-1.5',
          RADIUS.md,
          'rounded-b-none',
          tone.surface,
          isError ? SEMANTIC.error.border : tone.border,
        )}
      >
        <span
          aria-hidden="true"
          className={clsx('h-1.5 w-1.5 shrink-0 rounded-full', tone.accent)}
        />
        <span className={clsx('text-[0.6875rem] font-semibold', tone.text)}>
          {step.tx}
        </span>
        <span className={clsx('ml-auto text-[0.625rem] tabular-nums', TEXT.faint)}>
          #{index + 1}
        </span>
      </div>

      <div className="px-3 py-2.5">
        <div className="overflow-x-auto">
          <pre
            className={clsx(
              'm-0 bg-transparent p-0 whitespace-pre',
              MONO,
              TEXT.primary,
            )}
          >
            {step.sql}
          </pre>
        </div>

        {step.output && <OutputBlock text={step.output} />}
        {step.blocked && <BlockedBlock />}
        {step.error && <ErrorBlock text={step.error} />}
        {step.note && (
          <p className={clsx('mt-2 mb-0 text-[0.6875rem] leading-snug', TEXT.muted)}>
            {step.note}
          </p>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

/**
 * Side-by-side psql sessions with real captured output.
 *
 * Stacks into a single column on small screens; from `md` up it becomes one
 * column per session inside its own horizontal scroll container, so a wide
 * transcript never forces the page to scroll sideways.
 */
export default function SqlSessions({
  sessions,
  steps,
  isolation,
  caption,
  className,
}: SqlSessionsProps) {
  const sessionNames = sessions.map((s) => s.name);
  const colsVar = {
    '--kit-sql-cols': `repeat(${Math.max(sessions.length, 1)}, minmax(0, 1fr))`,
  } as React.CSSProperties;

  return (
    <figure
      className={clsx(
        BLOCK,
        'overflow-hidden border',
        RADIUS.lg,
        SURFACE.panel,
        SURFACE.border,
        SURFACE.shadow,
        className,
      )}
    >
      <div
        className={clsx(
          'flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-3',
          SURFACE.borderSoft,
        )}
      >
        <Terminal
          className={clsx('h-3.5 w-3.5', TEXT.faint)}
          aria-hidden="true"
        />
        <h4 className={clsx(LABEL, TEXT.secondary, 'm-0')}>psql session log</h4>
        {isolation && (
          <span
            className={clsx(
              'ml-auto inline-flex items-center border px-2 py-0.5 text-[0.625rem] font-semibold tracking-wide uppercase',
              RADIUS.pill,
              SEMANTIC.accent.chip,
            )}
          >
            {isolation}
          </span>
        )}
      </div>

      <div className="overflow-x-auto px-3 py-3 sm:px-4 sm:py-4">
        <div className="md:min-w-[40rem]">
          {/* Column headers — only meaningful once the layout is side by side. */}
          <div
            className="mb-3 hidden gap-3 md:grid md:grid-cols-[var(--kit-sql-cols)]"
            style={colsVar}
          >
            {sessions.map((s) => {
              const tone = toneForTx(s.name, sessionNames);
              return (
                <div
                  key={s.name}
                  className={clsx(
                    'flex items-center gap-2 border-b pb-2',
                    SURFACE.borderSoft,
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={clsx('h-2 w-2 shrink-0 rounded-full', tone.accent)}
                  />
                  <span className={clsx('text-xs font-semibold', tone.text)}>
                    {s.name}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col gap-3">
            {steps.map((step, i) => (
              <div
                key={`${step.tx}-${i}`}
                className="grid grid-cols-1 gap-3 md:grid-cols-[var(--kit-sql-cols)]"
                style={colsVar}
              >
                {sessions.map((s) =>
                  sameTx(s.name, step.tx) ? (
                    <StepCard
                      key={s.name}
                      step={step}
                      index={i}
                      sessionNames={sessionNames}
                    />
                  ) : (
                    <div key={s.name} className="hidden md:block" aria-hidden="true" />
                  ),
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {caption && (
        <figcaption
          className={clsx(
            'border-t px-4 py-3 text-xs',
            SURFACE.borderSoft,
            TEXT.muted,
          )}
        >
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
