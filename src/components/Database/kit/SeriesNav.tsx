// src/components/Database/kit/SeriesNav.tsx
import React from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { LABEL, RADIUS, SEMANTIC, SURFACE, TEXT } from './tokens';

export interface SeriesLink {
  title: string;
  /** Route to link to, e.g. "/blog/database-isolation-visualised-dirty-reads". */
  slug: string;
}

export interface SeriesNavProps {
  prev?: SeriesLink;
  next?: SeriesLink;
  /** 1-based position of the current post in the arc. */
  current?: number;
  /** Total posts in the arc. Defaults to 10. */
  total?: number;
  className?: string;
}

function NavCard({
  target,
  direction,
}: {
  target: SeriesLink;
  direction: 'prev' | 'next';
}) {
  const isPrev = direction === 'prev';
  const Icon = isPrev ? ArrowLeft : ArrowRight;

  return (
    <Link
      to={target.slug}
      className={clsx(
        'group flex flex-1 items-center gap-3 border px-4 py-3 no-underline transition-colors',
        RADIUS.md,
        SURFACE.card,
        SURFACE.border,
        'hover:border-teal-300 hover:no-underline dark:hover:border-teal-700',
        isPrev ? 'justify-start text-left' : 'justify-end text-right',
      )}
    >
      {isPrev && (
        <Icon
          className={clsx(
            'h-4 w-4 shrink-0 transition-transform group-hover:-translate-x-0.5',
            TEXT.faint,
          )}
          aria-hidden="true"
        />
      )}
      <span className="min-w-0">
        <span className={clsx('block', LABEL, TEXT.faint)}>
          {isPrev ? 'Previous' : 'Next'}
        </span>
        <span
          className={clsx(
            'block truncate text-sm font-medium',
            TEXT.primary,
            'group-hover:text-teal-700 dark:group-hover:text-teal-300',
          )}
        >
          {target.title}
        </span>
      </span>
      {!isPrev && (
        <Icon
          className={clsx(
            'h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5',
            TEXT.faint,
          )}
          aria-hidden="true"
        />
      )}
    </Link>
  );
}

/**
 * Previous / next navigation across the isolation series, plus a plain
 * statement of where the reader is in the arc.
 */
export default function SeriesNav({
  prev,
  next,
  current,
  total = 10,
  className,
}: SeriesNavProps) {
  const showPosition = typeof current === 'number' && current > 0;

  return (
    <nav
      aria-label="Series navigation"
      className={clsx(
        'not-prose my-10 border-t pt-6',
        SURFACE.borderSoft,
        className,
      )}
    >
      {showPosition && (
        <div className="mb-3 flex items-center gap-3">
          <span
            className={clsx(
              'inline-flex items-center border px-2.5 py-0.5 text-[0.6875rem] font-semibold',
              RADIUS.pill,
              SEMANTIC.accent.chip,
            )}
          >
            Part {current} of {total}
          </span>
          <span
            aria-hidden="true"
            className="flex flex-1 items-center gap-1"
          >
            {Array.from({ length: total }, (_, i) => (
              <span
                key={i}
                className={clsx(
                  'h-1 flex-1 rounded-full',
                  i < current
                    ? 'bg-teal-500 dark:bg-teal-400'
                    : 'bg-slate-200 dark:bg-slate-700',
                )}
              />
            ))}
          </span>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        {prev ? <NavCard target={prev} direction="prev" /> : <span className="hidden flex-1 sm:block" />}
        {next ? <NavCard target={next} direction="next" /> : <span className="hidden flex-1 sm:block" />}
      </div>
    </nav>
  );
}
