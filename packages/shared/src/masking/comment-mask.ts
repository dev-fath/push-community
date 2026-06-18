// Design Ref: §3.3, §3.5 — User API comment masking
import type { CommentRow } from '../db/client';
import type { CommentPublic } from '../types/api';
import {
  DEFAULT_DISPLAY_NAME,
  DELETED_STUB,
  HIDDEN_STUB,
  WITHDRAWN_USER_LABEL,
} from '../types/api';

export function resolveDisplayName(
  userDisplayName: string | null,
  withdrawn = false,
): string {
  if (withdrawn) {
    return WITHDRAWN_USER_LABEL;
  }
  const trimmed = userDisplayName?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : DEFAULT_DISPLAY_NAME;
}

export function computeCommentActions(
  comment: Pick<CommentRow, 'status' | 'user_id'>,
  viewerUid?: string,
): CommentPublic['actions'] {
  const isOwner = viewerUid != null && comment.user_id === viewerUid;
  const isActive = comment.status === 'active';

  if (comment.status === 'hidden' || comment.status === 'deleted') {
    return { canEdit: false, canDelete: false, canReport: false };
  }

  if (isOwner) {
    return { canEdit: isActive, canDelete: isActive, canReport: false };
  }

  return { canEdit: false, canDelete: false, canReport: isActive };
}

export function maskComment(
  row: CommentRow,
  options?: { viewerUid?: string; withdrawnUserIds?: Set<string> },
): CommentPublic {
  const withdrawn = options?.withdrawnUserIds?.has(row.user_id) ?? false;
  const base = {
    id: row.id,
    postId: row.post_id,
    userId: row.user_id,
    userDisplayName: resolveDisplayName(row.user_display_name, withdrawn),
    isEdited: Boolean(row.is_edited),
    status: row.status,
    reportCount: row.report_count,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    actions: computeCommentActions(row, options?.viewerUid),
  };

  if (row.status === 'hidden') {
    return {
      ...base,
      content: null,
      stub: HIDDEN_STUB,
    };
  }

  if (row.status === 'deleted') {
    return {
      ...base,
      content: null,
      stub: DELETED_STUB,
    };
  }

  return {
    ...base,
    content: row.content,
  };
}
