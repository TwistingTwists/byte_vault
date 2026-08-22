// src/components/Database/kit/tokens.ts
//
// Shared visual language for the "database transaction isolation" blog series.
//
// Every value here is a *literal* Tailwind class string so that the Tailwind v4
// scanner can see it. Never build class names by concatenating fragments.
//
// Rules of the palette (Refactoring UI):
//   - hierarchy comes from weight + colour, not from font size,
//   - the palette is deliberately small and reused everywhere,
//   - borders are hairlines, shadows are soft, nothing is pure black.
//
// Semantics, used consistently across the whole kit:
//   T1        -> sky      T2 -> amber      T3 -> violet   (4th+ -> fuchsia)
//   anomaly   -> rose     (something bad was allowed to happen)
//   safe      -> emerald  (the database prevented it)
//   error     -> orange   (the database aborted the transaction, e.g. 40001)
//   neutral   -> slate    (info, blocked/waiting, chrome)
//   accent    -> teal     (the site's primary colour; isolation levels)

/** A single hue expressed as the handful of roles the kit actually needs. */
export interface Tone {
  /** Readable label text directly on the page background. */
  text: string;
  /** Higher-contrast text, for headings sitting on a tinted surface. */
  textStrong: string;
  /** Very subtle tinted surface. */
  surface: string;
  /** Slightly stronger tinted surface: column headers, chips. */
  surfaceStrong: string;
  /** Hairline border that stays a hairline in both themes. */
  border: string;
  /** Solid accent for dots, rules and bars. */
  accent: string;
  /** Ready-made inline chip: surface + border + text, no layout. */
  chip: string;
}

const tone = (t: Tone): Tone => t;

export const SKY: Tone = tone({
  text: 'text-sky-700 dark:text-sky-300',
  textStrong: 'text-sky-900 dark:text-sky-50',
  surface: 'bg-sky-50 dark:bg-sky-950/40',
  surfaceStrong: 'bg-sky-100/80 dark:bg-sky-900/40',
  border: 'border-sky-200 dark:border-sky-800/70',
  accent: 'bg-sky-500 dark:bg-sky-400',
  chip: 'bg-sky-50 dark:bg-sky-950/50 border-sky-200 dark:border-sky-800/70 text-sky-700 dark:text-sky-300',
});

export const AMBER: Tone = tone({
  text: 'text-amber-700 dark:text-amber-300',
  textStrong: 'text-amber-900 dark:text-amber-50',
  surface: 'bg-amber-50 dark:bg-amber-950/40',
  surfaceStrong: 'bg-amber-100/80 dark:bg-amber-900/40',
  border: 'border-amber-200 dark:border-amber-800/70',
  accent: 'bg-amber-500 dark:bg-amber-400',
  chip: 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800/70 text-amber-700 dark:text-amber-300',
});

export const VIOLET: Tone = tone({
  text: 'text-violet-700 dark:text-violet-300',
  textStrong: 'text-violet-900 dark:text-violet-50',
  surface: 'bg-violet-50 dark:bg-violet-950/40',
  surfaceStrong: 'bg-violet-100/80 dark:bg-violet-900/40',
  border: 'border-violet-200 dark:border-violet-800/70',
  accent: 'bg-violet-500 dark:bg-violet-400',
  chip: 'bg-violet-50 dark:bg-violet-950/50 border-violet-200 dark:border-violet-800/70 text-violet-700 dark:text-violet-300',
});

export const FUCHSIA: Tone = tone({
  text: 'text-fuchsia-700 dark:text-fuchsia-300',
  textStrong: 'text-fuchsia-900 dark:text-fuchsia-50',
  surface: 'bg-fuchsia-50 dark:bg-fuchsia-950/40',
  surfaceStrong: 'bg-fuchsia-100/80 dark:bg-fuchsia-900/40',
  border: 'border-fuchsia-200 dark:border-fuchsia-800/70',
  accent: 'bg-fuchsia-500 dark:bg-fuchsia-400',
  chip: 'bg-fuchsia-50 dark:bg-fuchsia-950/50 border-fuchsia-200 dark:border-fuchsia-800/70 text-fuchsia-700 dark:text-fuchsia-300',
});

export const ROSE: Tone = tone({
  text: 'text-rose-700 dark:text-rose-300',
  textStrong: 'text-rose-900 dark:text-rose-50',
  surface: 'bg-rose-50 dark:bg-rose-950/40',
  surfaceStrong: 'bg-rose-100/80 dark:bg-rose-900/40',
  border: 'border-rose-200 dark:border-rose-800/70',
  accent: 'bg-rose-500 dark:bg-rose-400',
  chip: 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-300',
});

export const EMERALD: Tone = tone({
  text: 'text-emerald-700 dark:text-emerald-300',
  textStrong: 'text-emerald-900 dark:text-emerald-50',
  surface: 'bg-emerald-50 dark:bg-emerald-950/40',
  surfaceStrong: 'bg-emerald-100/80 dark:bg-emerald-900/40',
  border: 'border-emerald-200 dark:border-emerald-800/70',
  accent: 'bg-emerald-500 dark:bg-emerald-400',
  chip: 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-300',
});

export const ORANGE: Tone = tone({
  text: 'text-orange-700 dark:text-orange-300',
  textStrong: 'text-orange-900 dark:text-orange-50',
  surface: 'bg-orange-50 dark:bg-orange-950/40',
  surfaceStrong: 'bg-orange-100/80 dark:bg-orange-900/40',
  border: 'border-orange-200 dark:border-orange-800/70',
  accent: 'bg-orange-500 dark:bg-orange-400',
  chip: 'bg-orange-50 dark:bg-orange-950/50 border-orange-200 dark:border-orange-800/70 text-orange-700 dark:text-orange-300',
});

export const SLATE: Tone = tone({
  text: 'text-slate-600 dark:text-slate-300',
  textStrong: 'text-slate-900 dark:text-slate-50',
  surface: 'bg-slate-50 dark:bg-slate-900/60',
  surfaceStrong: 'bg-slate-100/80 dark:bg-slate-800/60',
  border: 'border-slate-200 dark:border-slate-700',
  accent: 'bg-slate-400 dark:bg-slate-500',
  chip: 'bg-slate-100/80 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300',
});

export const TEAL: Tone = tone({
  text: 'text-teal-700 dark:text-teal-300',
  textStrong: 'text-teal-900 dark:text-teal-50',
  surface: 'bg-teal-50 dark:bg-teal-950/40',
  surfaceStrong: 'bg-teal-100/80 dark:bg-teal-900/40',
  border: 'border-teal-200 dark:border-teal-800/70',
  accent: 'bg-teal-500 dark:bg-teal-400',
  chip: 'bg-teal-50 dark:bg-teal-950/50 border-teal-200 dark:border-teal-800/70 text-teal-700 dark:text-teal-300',
});

/* ------------------------------------------------------------------ */
/* Transactions                                                        */
/* ------------------------------------------------------------------ */

/** Named transaction tones. Anything outside T1..T3 falls back to the cycle. */
export const TX_TONES: Record<'T1' | 'T2' | 'T3', Tone> = {
  T1: SKY,
  T2: AMBER,
  T3: VIOLET,
};

/** Order used when session names are arbitrary (e.g. "Alice", "Bob"). */
export const TX_CYCLE: readonly Tone[] = [SKY, AMBER, VIOLET, FUCHSIA];

const normalizeKey = (value: string): string =>
  value.trim().toLowerCase().replace(/[^a-z0-9]/g, '');

/**
 * Resolve the tone for a session/transaction name.
 *
 * "T1"/"t1"/"T 1" map to the canonical T1 hue. Anything else is assigned by
 * its position in `sessions`, so a two-session schedule named
 * ["Alice", "Bob"] still reads as sky + amber.
 */
export function toneForTx(tx: string, sessions?: readonly string[]): Tone {
  const key = normalizeKey(tx);
  if (key === 't1') return TX_TONES.T1;
  if (key === 't2') return TX_TONES.T2;
  if (key === 't3') return TX_TONES.T3;

  if (sessions && sessions.length > 0) {
    const idx = sessions.findIndex((s) => normalizeKey(s) === key);
    if (idx >= 0) return TX_CYCLE[idx % TX_CYCLE.length];
  }
  return SLATE;
}

/** True when `a` and `b` name the same session, ignoring case/punctuation. */
export function sameTx(a: string, b: string): boolean {
  return normalizeKey(a) === normalizeKey(b);
}

export { normalizeKey };

/* ------------------------------------------------------------------ */
/* Semantics                                                           */
/* ------------------------------------------------------------------ */

export const SEMANTIC = {
  /** The anomaly was allowed to happen. */
  anomaly: ROSE,
  /** The database prevented it. */
  safe: EMERALD,
  /** The database aborted the transaction (serialization failure, deadlock). */
  error: ORANGE,
  /** Waiting on a lock, plus general chrome. */
  neutral: SLATE,
  /** Site primary; isolation levels and "what to watch for" hints. */
  accent: TEAL,
} as const;

/* ------------------------------------------------------------------ */
/* Surfaces, text and spacing                                          */
/* ------------------------------------------------------------------ */

export const SURFACE = {
  /** Raised card that sits above the page background. */
  card: 'bg-white dark:bg-slate-900',
  /** Recessed panel, one step back from a card. */
  panel: 'bg-slate-50 dark:bg-slate-900/60',
  /** Inset well, e.g. captured program output. */
  inset: 'bg-slate-100/70 dark:bg-slate-800/50',
  border: 'border-slate-200 dark:border-slate-700',
  borderSoft: 'border-slate-200/70 dark:border-slate-700/60',
  divide: 'divide-slate-200 dark:divide-slate-700',
  /** Soft shadow. Never a heavy drop shadow. */
  shadow: 'shadow-sm shadow-slate-900/5 dark:shadow-black/20',
} as const;

export const TEXT = {
  strong: 'text-slate-900 dark:text-slate-50',
  primary: 'text-slate-800 dark:text-slate-100',
  secondary: 'text-slate-600 dark:text-slate-300',
  muted: 'text-slate-500 dark:text-slate-400',
  faint: 'text-slate-400 dark:text-slate-500',
} as const;

export const RADIUS = {
  sm: 'rounded-md',
  md: 'rounded-lg',
  lg: 'rounded-xl',
  pill: 'rounded-full',
} as const;

/** A 4pt-derived spacing scale; stick to these values across the kit. */
export const SPACE = {
  hair: 'gap-1',
  tight: 'gap-2',
  snug: 'gap-3',
  normal: 'gap-4',
  loose: 'gap-6',
} as const;

/** Small-caps label used for every section heading in the kit. */
export const LABEL =
  'text-[0.6875rem] font-semibold uppercase tracking-wider';

/** Monospace body used for SQL, tuples and snapshots. */
export const MONO = 'font-mono text-[0.8125rem] leading-relaxed';
export const MONO_SM = 'font-mono text-[0.75rem] leading-relaxed';

/** Outer block spacing so kit components breathe inside the blog column. */
export const BLOCK = 'my-8 not-prose';
