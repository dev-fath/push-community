import { describe, expect, it } from 'vitest';
import { ProfanityService } from './profanity-service';

describe('ProfanityService.containsBlockedWord', () => {
  it('matches substring case-insensitively', () => {
    expect(
      ProfanityService.containsBlockedWord('Hello BADword!', ['badword']),
    ).toBe(true);
  });

  it('ignores words shorter than 2 chars', () => {
    expect(ProfanityService.containsBlockedWord('a b', ['a'])).toBe(false);
  });

  it('returns false when clean', () => {
    expect(
      ProfanityService.containsBlockedWord('정상 댓글', ['금지']),
    ).toBe(false);
  });
});
