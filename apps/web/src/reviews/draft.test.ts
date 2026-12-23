import { describe, expect, it } from 'vitest';

import {
  draftTargetKey,
  findReviewDraft,
  parseReviewDraft,
  reviewDraftSchema,
  type ReviewDraft,
} from './draft';

const NOW = '2026-12-06T05:00:00.000Z';
const SESSION_ID = '01J000000000000000000000A1';
const DRAFT_ID = '01J000000000000000000000C1';

function draft(overrides: Partial<ReviewDraft> = {}): ReviewDraft {
  return {
    id: DRAFT_ID,
    schemaVersion: 1,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
    targetKey: draftTargetKey('run', SESSION_ID),
    kind: 'run',
    form: { feltStrength: 3 },
    ...overrides,
  } as ReviewDraft;
}

describe('draftTargetKey', () => {
  it('AC-F01-3: keys a planned session as run:<ulid> or strength:<ulid>', () => {
    expect(draftTargetKey('run', SESSION_ID)).toBe(`run:${SESSION_ID}`);
    expect(draftTargetKey('strength', SESSION_ID)).toBe(`strength:${SESSION_ID}`);
  });

  it('AC-F01-3: keys an unscheduled review as run:adhoc or strength:adhoc', () => {
    expect(draftTargetKey('run', null)).toBe('run:adhoc');
    expect(draftTargetKey('strength', null)).toBe('strength:adhoc');
  });

  it('AC-F01-3: a key built from a non-ULID id is refused by the schema', () => {
    const key = draftTargetKey('run', 'not-a-ulid');

    expect(reviewDraftSchema.safeParse(draft({ targetKey: key })).success).toBe(false);
  });
});

describe('reviewDraftSchema — one sanitized row per target', () => {
  it('AC-F01-3: accepts the four contracted target keys', () => {
    for (const [kind, id] of [
      ['run', SESSION_ID],
      ['run', null],
      ['strength', SESSION_ID],
      ['strength', null],
    ] as const) {
      const candidate = draft({ kind, targetKey: draftTargetKey(kind, id) });

      expect(reviewDraftSchema.safeParse(candidate).success).toBe(true);
    }
  });

  it.each(['run:', 'run:adhoc:extra', 'swim:adhoc', `${SESSION_ID}`, 'run:not-a-ulid'])(
    'AC-F01-3: rejects the malformed target key %s',
    (targetKey) => {
      expect(reviewDraftSchema.safeParse(draft({ targetKey })).success).toBe(false);
    },
  );

  it('AC-F01-3: rejects a kind that disagrees with the target key', () => {
    const candidate = draft({ kind: 'strength', targetKey: draftTargetKey('run', SESSION_ID) });

    expect(reviewDraftSchema.safeParse(candidate).success).toBe(false);
  });

  it('AC-F01-3: rejects an enum label instead of an id and an out-of-range number', () => {
    expect(
      reviewDraftSchema.safeParse(
        draft({ form: { feltStrength: 'Strong' } as unknown as ReviewDraft['form'] }),
      ).success,
    ).toBe(false);
    expect(reviewDraftSchema.safeParse(draft({ form: { rpe: 11 } })).success).toBe(false);
  });

  it('AC-F01-3: rejects an unknown form field and duplicate challenges', () => {
    expect(
      reviewDraftSchema.safeParse(draft({ form: { note: 'ok', extra: 1 } as never })).success,
    ).toBe(false);
    expect(
      reviewDraftSchema.safeParse(draft({ form: { challenges: ['legs_heavy', 'legs_heavy'] } }))
        .success,
    ).toBe(false);
  });

  it('AC-F01-3: truncates the note to 200 characters and strips control characters', () => {
    const parsed = reviewDraftSchema.parse(draft({ form: { note: `a\u0000b${'c'.repeat(300)}` } }));

    expect(parsed.form.note).toHaveLength(200);
    expect(parsed.form.note?.startsWith('abccc')).toBe(true);
  });

  it('AC-F01-3: a malformed stored row fails closed (null, no throw)', () => {
    expect(parseReviewDraft({ ...draft(), schemaVersion: 2 })).toBeNull();
    expect(parseReviewDraft({ ...draft(), surprise: true })).toBeNull();
    expect(parseReviewDraft({ ...draft(), id: 'not-a-ulid' })).toBeNull();
    expect(parseReviewDraft(null)).toBeNull();
    expect(parseReviewDraft('draft')).toBeNull();
  });

  it('AC-F01-3: a valid stored row parses back to itself', () => {
    const candidate = draft({ form: { feltStrength: 4, rpe: 7, note: 'felt fine' } });

    expect(parseReviewDraft(candidate)).toStrictEqual(candidate);
  });

  it('AC-F01-3: resolves at most one draft per target key by scan', () => {
    const other = draft({
      id: '01J000000000000000000000C2',
      targetKey: draftTargetKey('run', null),
    });
    const drafts = [other, draft()];

    expect(findReviewDraft(drafts, `run:${SESSION_ID}`)).toStrictEqual(drafts[1]);
    expect(findReviewDraft(drafts, 'strength:adhoc')).toBeNull();
  });
});
