// Status and exactness labels as design-system Tags. Each tag carries its words (color is never
// the only cue) and opens its glossary definition.
import { statusLabel } from '../lib/format.ts';
import type { Exactness } from '../engine/rescale.ts';
import { Tag, type TagProps } from './ds/Tag.tsx';
import { Term } from './Term.tsx';

const STATUS: Record<string, { tone: TagProps['tone']; term: string }> = {
  register_default: { tone: 'navy', term: 'register-default' },
  user_case: { tone: 'sky', term: 'user-case' },
  assumed_zero: { tone: 'sand', term: 'user-case' },
};

export function StatusBadge({ status }: { status: string }) {
  const s = STATUS[status] ?? { tone: 'outline' as const, term: 'register-default' };
  return (
    <Tag tone={s.tone} size="sm">
      <Term term={s.term}>{statusLabel(status)}</Term>
    </Tag>
  );
}

const EXACT: Record<Exactness, { text: string; tone: TagProps['tone']; term: string }> = {
  unchanged: { text: 'register default', tone: 'navy', term: 'register-default' },
  exact: { text: 'Calculated directly', tone: 'lime', term: 'exact-rescale' },
  interpolated: { text: 'Interpolated', tone: 'sunshine', term: 'interpolated' },
  not_available: { text: 'Requires a model run', tone: 'coral', term: 'exact-rescale' },
};

export function ExactBadge({ exactness }: { exactness: Exactness }) {
  const e = EXACT[exactness];
  return (
    <Tag tone={e.tone} size="sm">
      <Term term={e.term}>{e.text}</Term>
    </Tag>
  );
}

/** The review status of a law record: a short tag (the Tag never wraps) and the sentence that says what was checked. */
export function ReviewBadge({ review }: { review: { tag: string; text: string } }) {
  return (
    <>
      <Tag tone="outline" size="sm">
        <Term term="human-review">{review.tag}</Term>
      </Tag>{' '}
      <span className="muted">{review.text}</span>
    </>
  );
}

export function PlainTag({ children, tone = 'sand' }: { children: string; tone?: TagProps['tone'] }) {
  return (
    <Tag tone={tone} size="sm">
      {children}
    </Tag>
  );
}
