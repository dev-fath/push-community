// Design Ref: §3.3 — archived post read-only
import type { PostRow } from '../db/client';
import type { PostDetail, PostListItem } from '../types/api';

export function toPostListItem(row: PostRow): PostListItem {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    publishedAt: row.published_at,
  };
}

export function toPostDetail(row: PostRow): PostDetail {
  return {
    ...toPostListItem(row),
    status: row.status,
    commentsReadOnly: row.status === 'archived',
  };
}
