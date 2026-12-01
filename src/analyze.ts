/** How often a single word appears in a text. */
export interface WordCount {
  /** The word, lowercased. */
  word: string;
  /** Number of occurrences. */
  count: number;
}

/** Summary statistics for a text. */
export interface TextStats {
  /** Number of lines. A trailing newline does not start a new line. */
  lines: number;
  /** Number of words, as split by {@link tokenize}. */
  words: number;
  /** Number of user-perceived characters (grapheme clusters), so `"👋🏽"` counts once. */
  characters: number;
  /** The most frequent words, most frequent first. */
  topWords: WordCount[];
}

const WORD_PATTERN = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu;
const LINE_BREAK = /\r\n|\r|\n/;
const GRAPHEMES = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

/**
 * Splits text into lowercase words. Letters and digits from any script count as word
 * characters, and inner apostrophes are kept so "don't" stays one word.
 */
export function tokenize(text: string): string[] {
  return text.toLowerCase().match(WORD_PATTERN) ?? [];
}

/** Counts lines the way editors do: `"a\nb"` and `"a\nb\n"` both have two lines. */
export function countLines(text: string): number {
  if (text === '') {
    return 0;
  }
  const lines = text.split(LINE_BREAK);
  return lines.at(-1) === '' ? lines.length - 1 : lines.length;
}

/**
 * Returns the `limit` most frequent words. Ties are broken alphabetically so the
 * output is stable across runs.
 */
export function topWords(words: readonly string[], limit: number): WordCount[] {
  if (!Number.isInteger(limit) || limit < 0) {
    throw new RangeError(`limit must be a non-negative integer, got ${String(limit)}`);
  }
  const counts = new Map<string, number>();
  for (const word of words) {
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  return [...counts]
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word))
    .slice(0, limit);
}

/** Counts grapheme clusters, the units a reader sees as single characters. */
export function countCharacters(text: string): number {
  let count = 0;
  for (const _segment of GRAPHEMES.segment(text)) {
    count += 1;
  }
  return count;
}

/** Computes {@link TextStats} for `text`, keeping the `limit` most frequent words. */
export function analyze(text: string, limit = 5): TextStats {
  const words = tokenize(text);
  return {
    lines: countLines(text),
    words: words.length,
    characters: countCharacters(text),
    topWords: topWords(words, limit),
  };
}
