// Design Ref: §4 — cursor pagination
export interface CursorPayload {
  publishedAt?: string;
  createdAt?: string;
  id: string;
}

export function encodeCursor(payload: CursorPayload): string {
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

export function decodeCursor(cursor: string | null | undefined): CursorPayload | null {
  if (!cursor) {
    return null;
  }
  try {
    const json = Buffer.from(cursor, 'base64url').toString('utf8');
    const parsed = JSON.parse(json) as CursorPayload;
    if (!parsed?.id) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function buildPagination<T>(
  items: T[],
  limit: number,
  toCursor: (item: T) => CursorPayload,
): { items: T[]; nextCursor: string | null; hasMore: boolean } {
  const hasMore = items.length > limit;
  const page = hasMore ? items.slice(0, limit) : items;
  const last = page[page.length - 1];
  return {
    items: page,
    nextCursor: hasMore && last ? encodeCursor(toCursor(last)) : null,
    hasMore,
  };
}
