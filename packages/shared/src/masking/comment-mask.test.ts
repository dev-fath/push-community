import { describe, expect, it } from 'vitest';
import {
  computeCommentActions,
  maskComment,
  resolveDisplayName,
} from './comment-mask';
import type { CommentRow } from '../db/client';
import { DELETED_STUB, HIDDEN_STUB } from '../types/api';

const baseRow: CommentRow = {
  id: 'c1',
  post_id: 'p1',
  user_id: 'u1',
  user_display_name: null,
  content: 'hello',
  status: 'active',
  report_count: 0,
  like_count: 0,
  deleted_by: null,
  deleted_at: null,
  hidden_at: null,
  hidden_by: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  is_edited: false,
};

describe('resolveDisplayName', () => {
  it('uses default when empty', () => {
    expect(resolveDisplayName(null)).toBe('사용자');
  });

  it('uses withdrawn label', () => {
    expect(resolveDisplayName('Kim', true)).toBe('탈퇴한 사용자');
  });
});

describe('maskComment', () => {
  it('masks hidden stub', () => {
    const masked = maskComment({ ...baseRow, status: 'hidden' });
    expect(masked.content).toBeNull();
    expect(masked.stub).toBe(HIDDEN_STUB);
  });

  it('masks deleted stub', () => {
    const masked = maskComment({ ...baseRow, status: 'deleted' });
    expect(masked.stub).toBe(DELETED_STUB);
  });

  it('disallows report on own comment', () => {
    const masked = maskComment(baseRow, { viewerUid: 'u1' });
    expect(masked.actions.canReport).toBe(false);
    expect(masked.actions.canEdit).toBe(true);
  });
});

describe('computeCommentActions', () => {
  it('blocks owner actions when auto-hidden', () => {
    const actions = computeCommentActions(
      { status: 'hidden', user_id: 'u1' },
      'u1',
    );
    expect(actions).toEqual({
      canEdit: false,
      canDelete: false,
      canReport: false,
    });
  });
});
