/**
 * Text statistics: line, word, and character counts plus word frequencies.
 *
 * @packageDocumentation
 */
export { analyze, countCharacters, countLines, tokenize, topWords } from './analyze.js';
export type { TextStats, WordCount } from './analyze.js';
export { formatStats } from './format.js';
