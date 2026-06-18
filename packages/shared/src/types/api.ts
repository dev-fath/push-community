// Design Ref: §3.4, §3.7 — public DTOs
import type { CommentStatus, PostStatus } from '../db/client';

export interface PostListItem {
  id: string;
  title: string;
  body: string;
  publishedAt: string;
}

export interface PostDetail extends PostListItem {
  status: PostStatus;
  commentsReadOnly: boolean;
}

export interface CommentActions {
  canEdit: boolean;
  canDelete: boolean;
  canReport: boolean;
}

export interface CommentPublic {
  id: string;
  postId: string;
  userId: string;
  userDisplayName: string;
  content: string | null;
  stub?: string;
  isEdited: boolean;
  status: CommentStatus;
  reportCount: number;
  createdAt: string;
  updatedAt: string;
  actions: CommentActions;
}

export interface PublicConfig {
  termsVersion: string;
  privacyVersion: string;
  termsUrl: string;
  privacyUrl: string;
}

export interface PaginationMeta {
  nextCursor: string | null;
  hasMore: boolean;
}

export const WITHDRAWN_USER_LABEL = '탈퇴한 사용자';
export const DEFAULT_DISPLAY_NAME = '사용자';
export const HIDDEN_STUB = '숨김 처리된 댓글';
export const DELETED_STUB = '삭제된 댓글';

export const LIMITS = {
  POST_TITLE: 40,
  POST_BODY: 100,
  COMMENT: 200,
  PAGE_SIZE: 20,
  FCM_BATCH: 500,
  AUTO_HIDE_REPORTS: 5,
} as const;
