import { describe, expect, it } from 'vitest';
import { toPostDetail } from './post-mask';
import type { PostRow } from '../db/client';

const post: PostRow = {
  id: 'p1',
  title: 't',
  body: 'b',
  status: 'archived',
  push_sent_at: null,
  push_stats: null,
  published_at: '2026-01-01T00:00:00Z',
  created_by: 'a1',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

describe('toPostDetail', () => {
  it('sets commentsReadOnly for archived', () => {
    expect(toPostDetail(post).commentsReadOnly).toBe(true);
  });
});
