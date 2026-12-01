import { describe, expect, it } from 'vitest';

import { analyze, countCharacters, countLines, tokenize, topWords } from './analyze.js';

describe('tokenize', () => {
  it('lowercases words and drops punctuation', () => {
    expect(tokenize('Hello, World! Hello?')).toEqual(['hello', 'world', 'hello']);
  });

  it('keeps inner apostrophes and non-Latin letters', () => {
    expect(tokenize("Don't stop — café 東京 42")).toEqual(["don't", 'stop', 'café', '東京', '42']);
  });

  it('returns an empty list for text without words', () => {
    expect(tokenize('  ...  ')).toEqual([]);
  });
});

describe('countLines', () => {
  it.each([
    ['', 0],
    ['one', 1],
    ['one\ntwo', 2],
    ['one\ntwo\n', 2],
    ['one\r\ntwo\r\n', 2],
    ['\n', 1],
    ['a\n\nb', 3],
  ])('counts %j as %i lines', (text, expected) => {
    expect(countLines(text)).toBe(expected);
  });
});

describe('topWords', () => {
  it('sorts by count, then alphabetically', () => {
    expect(topWords(['b', 'a', 'c', 'b', 'a', 'b'], 3)).toEqual([
      { word: 'b', count: 3 },
      { word: 'a', count: 2 },
      { word: 'c', count: 1 },
    ]);
  });

  it('respects the limit, including zero', () => {
    expect(topWords(['a', 'b'], 1)).toEqual([{ word: 'a', count: 1 }]);
    expect(topWords(['a', 'b'], 0)).toEqual([]);
  });

  it('rejects negative or fractional limits', () => {
    expect(() => topWords(['a'], -1)).toThrow(RangeError);
    expect(() => topWords(['a'], 1.5)).toThrow(RangeError);
  });
});

describe('analyze', () => {
  it('combines line, word, character, and frequency counts', () => {
    expect(analyze('the cat\nthe hat\n', 2)).toEqual({
      lines: 2,
      words: 4,
      characters: 16,
      topWords: [
        { word: 'the', count: 2 },
        { word: 'cat', count: 1 },
      ],
    });
  });
});

describe('countCharacters', () => {
  it.each([
    ['', 0],
    ['abc', 3],
    ['café', 4],
    ['e\u0301', 1],
    ['👋🏽!', 2],
    ['👨‍👩‍👧', 1],
    ['a\r\nb', 3],
  ])('counts %j as %i characters', (text, expected) => {
    expect(countCharacters(text)).toBe(expected);
  });
});
