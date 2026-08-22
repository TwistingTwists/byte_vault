// src/components/Database/kit/AnomalyMatrix.tsx
import React from 'react';
import clsx from 'clsx';
import {
  BLOCK,
  LABEL,
  RADIUS,
  SEMANTIC,
  SURFACE,
  TEXT,
  normalizeKey,
} from './tokens';

/* ------------------------------------------------------------------ */
/* Data — PostgreSQL 18 manual, Table 13.1                             */
/* ------------------------------------------------------------------ */

export type AnomalyVerdict = 'possible' | 'not-possible' | 'allowed-not-in-pg';

export const ISOLATION_LEVELS = [
  'Read uncommitted',
  'Read committed',
  'Repeatable read',
  'Serializable',
] as const;

export const PHENOMENA = [
  'Dirty read',
  'Nonrepeatable read',
  'Phantom read',
  'Serialization anomaly',
] as const;

export type IsolationLevelName = (typeof ISOLATION_LEVELS)[number];
export type PhenomenonName = (typeof PHENOMENA)[number];

/** Row-major: MATRIX[level][phenomenon]. Verbatim from the PG 18 manual. */
export const MATRIX: Record<IsolationLevelName, AnomalyVerdict[]> = {
  'Read uncommitted': [
    'allowed-not-in-pg',
    'possible',
    'possible',
    'possible',
  ],
  'Read committed': ['not-possible', 'possible', 'possible', 'possible'],
  'Repeatable read': [
    'not-possible',
    'not-possible',
    'allowed-not-in-pg',
    'possible',
  ],
  Serializable: [
    'not-possible',
    'not-possible',
    'not-possible',
    'not-possible',
  ],
};

const VERDICT_LABEL: Record<AnomalyVerdict, string> = {
  possible: 'Possible',
  'not-possible': 'Not possible',
  'allowed-not-in-pg': 'Allowed, but not in PG',
};

/* ------------------------------------------------------------------ */
/* Props                                                               */
/* ------------------------------------------------------------------ */

export interface AnomalyMatrixHighlight {
  /** Isolation level to light up, e.g. "Repeatable read" or "REPEATABLE READ". */
  level?: string;
  /** Phenomenon to light up, e.g. "Phantom read". */
  phenomenon?: string;
}

export interface AnomalyMatrixProps {
  /**
   * Light up a row (`level`), a column (`phenomenon`), or a single cell
   * (both). Matching ignores case, spaces and punctuation.
   */
  highlight?: AnomalyMatrixHighlight;
  /** Caption rendered under the table. */
  caption?: string;
  /** Hide the legend when the same page already showed one. */
  showLegend?: boolean;
  className?: string;
}

/* ------------------------------------------------------------------ */
/* Cell styling                                                        */
/* ------------------------------------------------------------------ */

function cellTone(verdict: AnomalyVerdict): string {
  switch (verdict) {
    case 'possible':
      return clsx(SEMANTIC.anomaly.surface, SEMANTIC.anomaly.text);
    case 'not-possible':
      return clsx(SEMANTIC.safe.surface, SEMANTIC.safe.text);
    case 'allowed-not-in-pg':
      return clsx(SEMANTIC.accent.surface, SEMANTIC.accent.text);
  }
}

function VerdictCell({
  verdict,
  dimmed,
  focused,
  bordered,
}: {
  verdict: AnomalyVerdict;
  dimmed: boolean;
  focused: boolean;
  bordered: boolean;
}) {
  const isStandardOnly = verdict === 'allowed-not-in-pg';
  return (
    <td
      className={clsx(
        'px-3 py-2.5 align-middle text-center whitespace-nowrap transition-opacity',
        bordered && 'border-b',
        SURFACE.borderSoft,
        dimmed && 'opacity-40',
      )}
    >
      <span
        className={clsx(
          'inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium',
          RADIUS.md,
          cellTone(verdict),
          isStandardOnly && 'border border-dashed border-teal-400/70 dark:border-teal-500/60',
          focused && 'ring-2 ring-slate-900/15 dark:ring-white/25',
        )}
      >
        {isStandardOnly && (
          <span aria-hidden="true" className="font-mono text-[0.7em] opacity-80">
            §
          </span>
        )}
        {VERDICT_LABEL[verdict]}
      </span>
    </td>
  );
}

function LegendSwatch({
  swatchClass,
  dashed,
  children,
}: {
  swatchClass: string;
  dashed?: boolean;
  children: React.ReactNode;
}) {
  return (
    <li className="flex items-start gap-2">
      <span
        aria-hidden="true"
        className={clsx(
          'mt-0.5 h-3.5 w-3.5 shrink-0 rounded border',
          swatchClass,
          dashed
            ? 'border-dashed border-teal-400/80 dark:border-teal-500/70'
            : 'border-transparent',
        )}
      />
      <span className={clsx('text-xs leading-snug', TEXT.secondary)}>
        {children}
      </span>
    </li>
  );
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

/**
 * The recurring "you are here" map of isolation levels vs. anomalies.
 * Data is the PostgreSQL 18 manual's Table 13.1, hardcoded.
 */
export default function AnomalyMatrix({
  highlight,
  caption,
  showLegend = true,
  className,
}: AnomalyMatrixProps) {
  const wantedLevel = highlight?.level ? normalizeKey(highlight.level) : null;
  const wantedPhenomenon = highlight?.phenomenon
    ? normalizeKey(highlight.phenomenon)
    : null;
  const hasHighlight = Boolean(wantedLevel || wantedPhenomenon);

  const levelMatches = (level: string) =>
    wantedLevel === null || normalizeKey(level) === wantedLevel;
  const phenomenonMatches = (p: string) =>
    wantedPhenomenon === null || normalizeKey(p) === wantedPhenomenon;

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
      <div className={clsx('flex flex-wrap items-baseline justify-between gap-2 border-b px-4 py-3', SURFACE.borderSoft, SURFACE.panel)}>
        <h4 className={clsx(LABEL, TEXT.secondary, 'm-0')}>
          Isolation levels vs. anomalies
        </h4>
        <span className={clsx('text-[0.6875rem]', TEXT.faint)}>
          PostgreSQL 18 manual, Table 13.1
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[42rem] border-collapse text-sm">
          <thead>
            <tr>
              <th
                scope="col"
                className={clsx(
                  'border-b px-4 py-3 text-left',
                  LABEL,
                  TEXT.muted,
                  SURFACE.borderSoft,
                )}
              >
                Isolation level
              </th>
              {PHENOMENA.map((p) => {
                const dimmed = hasHighlight && !phenomenonMatches(p);
                return (
                  <th
                    key={p}
                    scope="col"
                    className={clsx(
                      'border-b px-3 py-3 text-center align-bottom',
                      SURFACE.borderSoft,
                      dimmed ? 'opacity-40' : '',
                      wantedPhenomenon && !dimmed
                        ? clsx('font-semibold', TEXT.strong)
                        : clsx('font-medium', TEXT.secondary),
                    )}
                  >
                    <span className="text-xs whitespace-nowrap">{p}</span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {ISOLATION_LEVELS.map((level, rowIndex) => {
              const rowDimmed = hasHighlight && !levelMatches(level);
              const bordered = rowIndex < ISOLATION_LEVELS.length - 1;
              return (
                <tr key={level}>
                  <th
                    scope="row"
                    className={clsx(
                      'px-4 py-2.5 text-left whitespace-nowrap',
                      bordered && 'border-b',
                      SURFACE.borderSoft,
                      rowDimmed && 'opacity-40',
                      wantedLevel && !rowDimmed
                        ? clsx('font-semibold', TEXT.strong)
                        : clsx('font-medium', TEXT.primary),
                    )}
                  >
                    {level}
                  </th>
                  {MATRIX[level].map((verdict, i) => {
                    const p = PHENOMENA[i];
                    const dimmed =
                      hasHighlight && !(levelMatches(level) && phenomenonMatches(p));
                    const focused =
                      hasHighlight &&
                      Boolean(wantedLevel) &&
                      Boolean(wantedPhenomenon) &&
                      !dimmed;
                    return (
                      <VerdictCell
                        key={p}
                        verdict={verdict}
                        dimmed={dimmed}
                        focused={focused}
                        bordered={bordered}
                      />
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {showLegend && (
        <ul
          className={clsx(
            'm-0 grid list-none gap-2.5 border-t px-4 py-3 sm:grid-cols-3',
            SURFACE.borderSoft,
            SURFACE.panel,
          )}
        >
          <LegendSwatch swatchClass={SEMANTIC.anomaly.surfaceStrong}>
            <strong className="font-semibold">Possible</strong> — the anomaly can
            happen at this level.
          </LegendSwatch>
          <LegendSwatch swatchClass={SEMANTIC.safe.surfaceStrong}>
            <strong className="font-semibold">Not possible</strong> — the level
            rules it out.
          </LegendSwatch>
          <LegendSwatch swatchClass={SEMANTIC.accent.surfaceStrong} dashed>
            <strong className="font-semibold">Allowed, but not in PG</strong> —
            the SQL standard permits it; PostgreSQL is stricter and never lets it
            happen.
          </LegendSwatch>
        </ul>
      )}

      {caption && (
        <figcaption
          className={clsx('border-t px-4 py-3 text-xs', SURFACE.borderSoft, TEXT.muted)}
        >
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
