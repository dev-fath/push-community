// Design Ref: §3.6 — blocked_words substring check
import type { SupabaseClient } from '@supabase/supabase-js';
import { AppError } from '../errors/app-error';

export class ProfanityService {
  constructor(private readonly supabase: SupabaseClient) {}

  async assertClean(text: string): Promise<void> {
    const normalized = normalizeForProfanity(text);
    if (!normalized) {
      return;
    }

    const { data, error } = await this.supabase
      .from('blocked_words')
      .select('word');

    if (error) {
      throw new Error(`blocked_words load failed: ${error.message}`);
    }

    const lowered = normalized.toLowerCase();
    for (const row of data ?? []) {
      const word = row.word?.trim().toLowerCase();
      if (word && word.length >= 2 && lowered.includes(word)) {
        throw new AppError('PROFANITY_DETECTED', '금칙어가 포함되어 있습니다.');
      }
    }
  }

  /** Pure check for unit tests */
  static containsBlockedWord(text: string, words: string[]): boolean {
    const normalized = normalizeForProfanity(text).toLowerCase();
    return words.some((w) => {
      const word = w.trim().toLowerCase();
      return word.length >= 2 && normalized.includes(word);
    });
  }
}

export function normalizeForProfanity(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}
