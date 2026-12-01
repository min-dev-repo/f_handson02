import type { TextStats } from './analyze.js';

/** Renders {@link TextStats} as plain text, one value per line. */
export function formatStats(stats: TextStats): string {
  const lines = [
    `lines: ${String(stats.lines)}`,
    `words: ${String(stats.words)}`,
    `characters: ${String(stats.characters)}`,
  ];
  if (stats.topWords.length > 0) {
    lines.push('top words:');
    for (const { word, count } of stats.topWords) {
      lines.push(`  ${word}: ${String(count)}`);
    }
  }
  return lines.join('\n');
}
