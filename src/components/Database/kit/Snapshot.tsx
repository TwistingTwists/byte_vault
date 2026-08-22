// src/components/Database/kit/Snapshot.tsx
import React from 'react';
import clsx from 'clsx';
import { Camera } from 'lucide-react';
import { LABEL, MONO_SM, RADIUS, SEMANTIC, SURFACE, TEXT } from './tokens';

export interface SnapshotProps {
  /** Lowest txid still in progress: everything below is settled. */
  xmin: number;
  /** First txid not yet assigned: everything at or above is invisible. */
  xmax: number;
  /** Transaction ids in progress when the snapshot was taken. */
  xip?: number[];
  /** Caption, e.g. "T2's snapshot". */
  label?: string;
  /** When it was taken, e.g. "at the first statement". */
  taken?: string;
  className?: string;
}

function Field({
  name,
  children,
  emphasised,
}: {
  name: string;
  children: React.ReactNode;
  emphasised?: boolean;
}) {
  return (
    <span className="inline-flex items-baseline gap-1 whitespace-nowrap">
      <span
        className={clsx(
          'text-[0.6875rem] font-semibold',
          emphasised ? SEMANTIC.accent.text : TEXT.muted,
        )}
      >
        {name}
      </span>
      <span className={clsx('text-[0.6875rem]', TEXT.faint)}>=</span>
      {children}
    </span>
  );
}

/**
 * An MVCC snapshot as a compact pill. The in-progress list (`xip`) gets the
 * strongest treatment because it is the part that actually decides visibility
 * for transactions between xmin and xmax.
 */
export default function Snapshot({
  xmin,
  xmax,
  xip,
  label,
  taken,
  className,
}: SnapshotProps) {
  const hasXip = Array.isArray(xip) && xip.length > 0;

  return (
    <span className={clsx('not-prose inline-block align-middle', className)}>
      {(label || taken) && (
        <span className="mb-1 flex flex-wrap items-baseline gap-2">
          {label && <span className={clsx(LABEL, TEXT.muted)}>{label}</span>}
          {taken && (
            <span className={clsx('text-[0.6875rem]', TEXT.faint)}>{taken}</span>
          )}
        </span>
      )}

      <span
        className={clsx(
          'flex flex-wrap items-center gap-x-3 gap-y-1 border px-3 py-1.5',
          RADIUS.pill,
          SURFACE.card,
          SEMANTIC.accent.border,
          SURFACE.shadow,
        )}
      >
        <Camera
          className={clsx('h-3.5 w-3.5 shrink-0', SEMANTIC.accent.text)}
          aria-hidden="true"
        />
        <span className={clsx('text-[0.6875rem] font-semibold', SEMANTIC.accent.text)}>
          snapshot
        </span>

        <Field name="xmin">
          <span className={clsx(MONO_SM, 'font-medium tabular-nums', TEXT.primary)}>
            {xmin}
          </span>
        </Field>

        <Field name="xmax">
          <span className={clsx(MONO_SM, 'font-medium tabular-nums', TEXT.primary)}>
            {xmax}
          </span>
        </Field>

        <Field name="xip" emphasised>
          {hasXip ? (
            <span className="inline-flex flex-wrap items-center gap-1">
              <span className={clsx(MONO_SM, TEXT.faint)}>[</span>
              {xip!.map((id) => (
                <span
                  key={id}
                  className={clsx(
                    'inline-flex items-center border px-1.5 py-px font-medium tabular-nums',
                    RADIUS.pill,
                    MONO_SM,
                    SEMANTIC.error.chip,
                  )}
                >
                  {id}
                </span>
              ))}
              <span className={clsx(MONO_SM, TEXT.faint)}>]</span>
            </span>
          ) : (
            <span className={clsx(MONO_SM, TEXT.faint)}>[]</span>
          )}
        </Field>
      </span>

      {hasXip && (
        <span className={clsx('mt-1 block text-[0.6875rem] leading-snug', TEXT.muted)}>
          Ids in <span className={clsx('font-semibold', SEMANTIC.error.text)}>xip</span>{' '}
          were still in progress, so their writes stay invisible even though they
          fall between xmin and xmax.
        </span>
      )}
    </span>
  );
}
