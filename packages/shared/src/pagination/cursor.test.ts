import { describe, expect, it } from 'vitest';
import { buildPagination, decodeCursor, encodeCursor } from './cursor';

describe('cursor', () => {
  it('round-trips encode/decode', () => {
    const payload = { id: 'abc', publishedAt: '2026-01-01T00:00:00Z' };
    const encoded = encodeCursor(payload);
    expect(decodeCursor(encoded)).toEqual(payload);
  });

  it('builds pagination with hasMore', () => {
    const items = [1, 2, 3];
    const result = buildPagination(items, 2, (item) => ({
      id: String(item),
      publishedAt: 't',
    }));
    expect(result.items).toEqual([1, 2]);
    expect(result.hasMore).toBe(true);
    expect(result.nextCursor).toBeTruthy();
  });
});
