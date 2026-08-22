// src/components/Database/kit/IsoBadge.tsx
import React from 'react';
import clsx from 'clsx';
import { RADIUS } from './tokens';

export type IsolationLevel =
  | 'READ UNCOMMITTED'
  | 'READ COMMITTED'
  | 'REPEATABLE READ'
  | 'SERIALIZABLE';

export interface IsoBadgeProps {
  /** The SQL isolation level, spelled exactly as SQL spells it. */
  level: IsolationLevel;
  className?: string;
}

/**
 * Colour intensity escalates with strictness, using the site's teal ramp so it
 * never competes with the per-transaction hues.
 */
const LEVEL_CLASS: Record<IsolationLevel, string> = {
  'READ UNCOMMITTED':
    'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/40 dark:text-teal-300/90 dark:border-teal-900',
  'READ COMMITTED':
    'bg-teal-100 text-teal-800 border-teal-300 dark:bg-teal-900/50 dark:text-teal-200 dark:border-teal-800',
  'REPEATABLE READ':
    'bg-teal-200/80 text-teal-900 border-teal-400 dark:bg-teal-800/60 dark:text-teal-100 dark:border-teal-700',
  SERIALIZABLE:
    'bg-teal-600 text-teal-50 border-teal-700 dark:bg-teal-500 dark:text-teal-950 dark:border-teal-400',
};

/**
 * A small inline pill naming an isolation level. Sized in `em` and given zero
 * extra leading so it sits inside a sentence without shifting the line box.
 */
export default function IsoBadge({ level, className }: IsoBadgeProps) {
  return (
    <span
      className={clsx(
        'not-prose inline-flex items-center border align-baseline',
        'px-[0.45em] py-[0.15em] text-[0.75em] leading-[1.35]',
        'font-semibold tracking-wide whitespace-nowrap',
        RADIUS.sm,
        LEVEL_CLASS[level],
        className,
      )}
    >
      {level}
    </span>
  );
}
