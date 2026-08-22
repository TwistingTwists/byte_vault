// src/components/Database/kit/Verdict.tsx
import React from 'react';
import clsx from 'clsx';
import {
  AlertTriangle,
  Hourglass,
  OctagonX,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';
import { LABEL, RADIUS, SEMANTIC, SURFACE, TEXT, type Tone } from './tokens';

export type VerdictKind = 'allowed' | 'prevented' | 'error' | 'blocked';

export interface VerdictProps {
  /** What PostgreSQL actually did. */
  kind: VerdictKind;
  /** Overrides the default title for the kind. */
  title?: string;
  children: React.ReactNode;
  className?: string;
}

interface KindSpec {
  tone: Tone;
  icon: LucideIcon;
  title: string;
}

const KINDS: Record<VerdictKind, KindSpec> = {
  allowed: {
    tone: SEMANTIC.anomaly,
    icon: AlertTriangle,
    title: 'PostgreSQL allows this',
  },
  prevented: {
    tone: SEMANTIC.safe,
    icon: ShieldCheck,
    title: 'PostgreSQL prevents this',
  },
  error: {
    tone: SEMANTIC.error,
    icon: OctagonX,
    title: 'PostgreSQL aborts the transaction',
  },
  blocked: {
    tone: SEMANTIC.neutral,
    icon: Hourglass,
    title: 'PostgreSQL makes you wait',
  },
};

/**
 * A restrained callout stating what the database actually does — one accent
 * rule on the left, a soft tinted surface, no banner.
 */
export default function Verdict({
  kind,
  title,
  children,
  className,
}: VerdictProps) {
  const spec = KINDS[kind];
  const Icon = spec.icon;

  return (
    <aside
      className={clsx(
        'not-prose my-6 flex gap-3 border border-l-4 px-4 py-3',
        RADIUS.md,
        spec.tone.surface,
        spec.tone.border,
        kind === 'allowed' && 'border-l-rose-400 dark:border-l-rose-500',
        kind === 'prevented' && 'border-l-emerald-400 dark:border-l-emerald-500',
        kind === 'error' && 'border-l-orange-400 dark:border-l-orange-500',
        kind === 'blocked' && 'border-l-slate-400 dark:border-l-slate-500',
        SURFACE.shadow,
        className,
      )}
    >
      <Icon
        className={clsx('mt-0.5 h-4 w-4 shrink-0', spec.tone.text)}
        aria-hidden="true"
      />
      <div className="min-w-0">
        <h5 className={clsx('m-0 mb-1', LABEL, spec.tone.text)}>
          {title ?? spec.title}
        </h5>
        <div className={clsx('text-sm leading-relaxed', TEXT.secondary)}>
          {children}
        </div>
      </div>
    </aside>
  );
}
