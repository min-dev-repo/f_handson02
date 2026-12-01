import { describe, expect, it } from 'vitest';

import { formatStats } from './format.js';

describe('formatStats', () => {
  it('prints counts followed by the top words', () => {
    const output = formatStats({
      lines: 2,
      words: 4,
      characters: 16,
      topWords: [
        { word: 'the', count: 2 },
        { word: 'cat', count: 1 },
      ],
    });
    expect(output).toBe(
      ['lines: 2', 'words: 4', 'characters: 16', 'top words:', '  the: 2', '  cat: 1'].join('\n'),
    );
  });

  it('omits the top words section when the list is empty', () => {
    expect(formatStats({ lines: 0, words: 0, characters: 0, topWords: [] })).toBe(
      'lines: 0\nwords: 0\ncharacters: 0',
    );
  });
});
