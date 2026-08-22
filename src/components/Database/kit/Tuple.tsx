// src/components/Database/kit/Tuple.tsx
import React from 'react';
import clsx from 'clsx';
import { ArrowDown, ArrowRight } from 'lucide-react';
import {
  LABEL,
  MONO_SM,
  RADIUS,
  SEMANTIC,
  SURFACE,
  TEXT,
} from './tokens';

export type TupleState = 'live' | 'dead' | 'uncommitted';

export interface TupleProps {
  /** Inserting transaction id. */
  xmin: string | number;
  /** Deleting/updating transaction id. Absent means "still current". */
  xmax?: string | number;
  /** Physical location, e.g. "(0,2)". */
  ctid?: string;
  /** User-visible column values. */
  data?: Record<string, string | number>;
  /** Visibility state. Defaults to 'live'. */
  state?: TupleState;
  /** Caption shown above the tuple, e.g. "v1 (superseded)". */
  label?: string;
  className?: string;
}

interface StateStyle {
  border: string;
  headerSurface: string;
  headerText: string;
  bodyText: string;
  dashed: boolean;
  badge: string;
  badgeText: string;
}

const STATE_STYLES: Record<TupleState, StateStyle> = {
  live: {
    border: SEMANTIC.safe.border,
    headerSurface: SEMANTIC.safe.surface,
    headerText: SEMANTIC.safe.text,
    bodyText: TEXT.primary,
    dashed: false,
    badge: SEMANTIC.safe.chip,
    badgeText: 'live',
  },
  dead: {
    border: 'border-slate-300 dark:border-slate-600',
    headerSurface: SEMANTIC.neutral.surface,
    headerText: TEXT.muted,
    bodyText: TEXT.faint,
    dashed: true,
    badge: SEMANTIC.neutral.chip,
    badgeText: 'dead',
  },
  uncommitted: {
    border: SEMANTIC.error.border,
    headerSurface: SEMANTIC.error.surface,
    headerText: SEMANTIC.error.text,
    bodyText: TEXT.secondary,
    dashed: true,
    badge: SEMANTIC.error.chip,
    badgeText: 'uncommitted',
  },
};

function HeaderField({
  name,
  value,
  toneText,
  muted,
}: {
  name: string;
  value: React.ReactNode;
  toneText: string;
  muted?: boolean;
}) {
  return (
    <span className="inline-flex items-baseline gap-1 whitespace-nowrap">
      <span className={clsx('text-[0.625rem] font-semibold', muted ? TEXT.faint : toneText)}>
        {name}
      </span>
      <span className={clsx(MONO_SM, muted ? TEXT.faint : toneText, 'font-medium')}>
        {value}
      </span>
    </span>
  );
}

/**
 * One PostgreSQL heap tuple: the header fields (xmin / xmax / ctid) rendered
 * visually apart from the user data columns.
 */
export default function Tuple({
  xmin,
  xmax,
  ctid,
  data,
  state = 'live',
  label,
  className,
}: TupleProps) {
  const s = STATE_STYLES[state];
  const entries = data ? Object.entries(data) : [];

  return (
    <span className={clsx('not-prose inline-block align-middle', className)}>
      {label && (
        <span className={clsx('mb-1 block', LABEL, TEXT.faint)}>{label}</span>
      )}
      <span
        className={clsx(
          'block overflow-hidden border',
          RADIUS.md,
          SURFACE.card,
          s.border,
          s.dashed && 'border-dashed',
          state === 'dead' && 'opacity-80',
        )}
      >
        {/* Tuple header — system fields */}
        <span
          className={clsx(
            'flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b px-2.5 py-1.5',
            s.headerSurface,
            s.border,
            s.dashed && 'border-dashed',
          )}
        >
          <HeaderField name="xmin" value={xmin} toneText={s.headerText} />
          <HeaderField
            name="xmax"
            value={xmax ?? '0'}
            toneText={s.headerText}
            muted={xmax === undefined}
          />
          {ctid && (
            <HeaderField name="ctid" value={ctid} toneText={s.headerText} muted />
          )}
          <span
            className={clsx(
              'ml-auto inline-flex items-center border px-1.5 py-px text-[0.5625rem] font-semibold tracking-wide uppercase',
              RADIUS.pill,
              s.badge,
            )}
          >
            {s.badgeText}
          </span>
        </span>

        {/* User data */}
        {entries.length > 0 && (
          <span className="flex flex-wrap items-baseline gap-x-4 gap-y-1 px-2.5 py-2">
            {entries.map(([k, v]) => (
              <span key={k} className="inline-flex items-baseline gap-1.5 whitespace-nowrap">
                <span className={clsx('text-[0.625rem]', TEXT.faint)}>{k}</span>
                <span
                  className={clsx(
                    MONO_SM,
                    'font-medium',
                    s.bodyText,
                    state === 'dead' && 'line-through decoration-slate-400/70',
                  )}
                >
                  {v}
                </span>
              </span>
            ))}
          </span>
        )}
      </span>
    </span>
  );
}

/* ------------------------------------------------------------------ */

export interface TupleChainProps {
  /** Oldest version first. Each UPDATE appends a new version. */
  tuples: TupleProps[];
  /** Optional heading above the chain. */
  label?: string;
  className?: string;
}

/**
 * Several tuple versions as a chain: an UPDATE leaves the old version in place
 * and links it to the new one. Reads left-to-right on wide screens and
 * top-to-bottom on narrow ones.
 */
export function TupleChain({ tuples, label, className }: TupleChainProps) {
  return (
    <div className={clsx('not-prose my-6', className)}>
      {label && (
        <div className={clsx('mb-2', LABEL, TEXT.muted)}>{label}</div>
      )}
      <div className="overflow-x-auto">
        <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3">
          {tuples.map((t, i) => (
            <React.Fragment key={`${t.ctid ?? 'v'}-${i}`}>
              <Tuple {...t} />
              {i < tuples.length - 1 && (
                <span
                  aria-hidden="true"
                  className={clsx('flex shrink-0 items-center', TEXT.faint)}
                >
                  <ArrowDown className="ml-4 h-4 w-4 sm:hidden" />
                  <ArrowRight className="hidden h-4 w-4 sm:block" />
                </span>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
