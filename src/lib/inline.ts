/**
 * Minimal inline formatting for frontmatter strings: escapes HTML and turns
 * **text** into <strong>text</strong> (rendered gold) and `code` into <code>.
 */
export function inline(text: string): string {
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
  return escaped
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}

/**
 * Text shown in mono/console contexts (metrics, facts, dates, commands, nav arrows):
 * the "→" / "←" glyphs do not fit the console style of the mono font, so use ASCII arrows there.
 * Sans prose keeps the real glyphs.
 */
export function ascii(text: string): string {
  return text.replace(/\s*→\s*/g, ' -> ').replace(/\s*←\s*/g, ' <- ').trim();
}

const UNIT = '(?:мс|мин|ч|с|МБ|кБ|КБ|ms|min|h|s|MB|kB|KB|%)';
const NUM = '[~≤≥]?\\d[\\d.,]*';

/**
 * Typography for titles and shorts (plain text, no HTML): numbers stay glued to their
 * units and ranges never break at the dash — "24–36 с" cannot split across lines.
 */
export function nb(text: string): string {
  return text
    .replace(new RegExp(`(\\d)–(?=\\d)`, 'g'), '$1\u2060–\u2060')
    .replace(new RegExp(`(${NUM}) (${UNIT})(?![\\p{L}\\d])`, 'gu'), '$1\u00a0$2');
}

/** Splits a metric "[prod] p50 24 s → 1.8 s" into its measurement environment and value. */
export function metricParts(metric: string): { env?: string; value: string } {
  const m = metric.match(/^\[([^\]]+)\]\s*(.*)$/);
  // Keep "->" in one piece and on the line of its left operand when a chip wraps.
  const value = ascii(m ? m[2]! : metric).replace(/ -> /g, '\u00a0-\u2060> ');
  return m ? { env: m[1], value } : { value };
}

/** Stack/type label -> hashtag text: "NestJS (Fastify)" -> "nestjs"; the '#' comes from CSS (.tag). */
export function tagOf(label: string): string {
  return label
    .replace(/\s*\(.*\)\s*$/, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-');
}
