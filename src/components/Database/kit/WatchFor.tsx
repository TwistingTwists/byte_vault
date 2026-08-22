// src/components/Database/kit/WatchFor.tsx
import React from 'react';
import clsx from 'clsx';
import { Eye } from 'lucide-react';
import { LABEL, RADIUS, SEMANTIC, TEXT } from './tokens';

export interface WatchForProps {
  /** Defaults to "What to watch for". */
  title?: string;
  /** Bullet hints. Ignored when `children` is provided. */
  items?: string[];
  /** Free-form alternative to `items`. */
  children?: React.ReactNode;
  className?: string;
}

/**
 * A deliberately lightweight hint placed just before a big interactive
 * visualiser. Lighter than `Verdict`: no border box, just a tinted rule and
 * small type — it points, it does not conclude.
 */
export default function WatchFor({
  title = 'What to watch for',
  items,
  children,
  className,
}: WatchForProps) {
  return (
    <aside
      className={clsx(
        'not-prose my-5 border-l-2 py-1 pl-4',
        RADIUS.sm,
        'rounded-l-none',
        'border-teal-300 dark:border-teal-700',
        className,
      )}
    >
      <div className="mb-1.5 flex items-center gap-2">
        <Eye
          className={clsx('h-3.5 w-3.5 shrink-0', SEMANTIC.accent.text)}
          aria-hidden="true"
        />
        <h5 className={clsx('m-0', LABEL, SEMANTIC.accent.text)}>{title}</h5>
      </div>

      {children ? (
        <div className={clsx('text-sm leading-relaxed', TEXT.secondary)}>
          {children}
        </div>
      ) : (
        <ul className="m-0 list-none space-y-1 p-0">
          {(items ?? []).map((item, i) => (
            <li key={i} className="flex gap-2">
              <span
                aria-hidden="true"
                className="mt-[0.55em] h-1 w-1 shrink-0 rounded-full bg-teal-400 dark:bg-teal-500"
              />
              <span className={clsx('text-sm leading-relaxed', TEXT.secondary)}>
                {item}
              </span>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
