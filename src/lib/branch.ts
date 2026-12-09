// Turns a case's markdown body (## Context / ## Constraint / ## Options / ## Decision and cost /
// ## What happened next / ## Result / ## What I'd do differently, as bullet lists) into the
// nodes of a decision branch. Nothing is dropped: every bullet ends up in some node's full text.
import type { CaseEntry } from './cases';
import type { Lang } from '../i18n';

export type NodeKind = 'context' | 'constraint' | 'option' | 'decision' | 'cost' | 'commit' | 'then' | 'result' | 'retro';

export interface BranchNode {
  /** DOM id without the `node-` prefix. */
  id: string;
  kind: NodeKind;
  /** Short mono key shown on the rail ("context", "cost", …). */
  key: string;
  /** The one line shown collapsed (markdown inline). */
  line: string;
  /** Full text, one bullet per item (markdown inline); empty = nothing more to expand. */
  body: string[];
  state?: 'chosen' | 'rejected' | 'reverted';
  /** Dead-end options: the "minus" part, shown after the ✕. */
  why?: string;
  /** Index into `timeline` for commit nodes. */
  commit?: number;
}

const SECTIONS: Record<Lang, Record<string, string>> = {
  en: {
    Context: 'context',
    Constraint: 'constraint',
    Options: 'options',
    'Decision and cost': 'decision',
    'What happened next': 'then',
    Result: 'result',
    "What I'd do differently": 'retro',
  },
  ru: {
    Контекст: 'context',
    Ограничение: 'constraint',
    Варианты: 'options',
    'Решение и цена': 'decision',
    'Что было потом': 'then',
    Результат: 'result',
    'Что бы сделал иначе': 'retro',
  },
};

export const KEYS: Record<Lang, Record<Exclude<NodeKind, 'option' | 'commit'>, string>> = {
  en: {
    context: 'context',
    constraint: 'constraint',
    decision: 'decided',
    cost: 'cost',
    then: 'then',
    result: 'result',
    retro: 'next time',
  },
  ru: {
    context: 'контекст',
    constraint: 'ограничение',
    decision: 'решение',
    cost: 'цена',
    then: 'потом',
    result: 'результат',
    retro: 'в другой раз',
  },
};

/** Splits the body into sections of bullet items. Throws on anything the branch cannot place. */
export function sectionsOf(entry: CaseEntry, lang: Lang): Map<string, string[]> {
  const out = new Map<string, string[]>();
  let current: string[] | undefined;
  for (const raw of (entry.body ?? '').split('\n')) {
    const line = raw.trimEnd();
    if (!line.trim()) continue;
    const h = line.match(/^## (.+)$/);
    if (h) {
      const kind = SECTIONS[lang][h[1]!.trim()];
      if (!kind) throw new Error(`Case ${entry.id}: unknown section "${h[1]}"`);
      current = [];
      out.set(kind, current);
      continue;
    }
    const li = line.match(/^- (.+)$/);
    if (li && current) current.push(li[1]!);
    else if (current && current.length && /^\s+\S/.test(line)) current[current.length - 1] += ' ' + line.trim();
    else throw new Error(`Case ${entry.id}: cannot place line "${line}"`);
  }
  return out;
}

const strip = (md: string) => md.replace(/\*\*(.+?)\*\*/g, '$1').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');

/**
 * The one-line summary of a bullet: up to the first sentence/clause break, so the collapsed
 * row reads as a line, not a cut-off paragraph. CSS still clamps it on narrow screens.
 */
export function oneLine(md: string, max = 96): string {
  const text = strip(md).trim();
  if (text.length <= max) return text;
  // Clause breaks, in order of preference; never inside the first few words.
  // A comma right before a subordinate clause ("выяснилось, что …") would leave half a thought.
  const SUB = /^(?:что|чтобы|который|которая|которое|которые|где|когда|если|потому|пока|that|which|who|where|when|if|because|so)(?=[\s,.;:]|$)/iu;
  for (const re of [/\.\s/g, /;\s/g, /\s—\s/g, /,\s/g]) {
    re.lastIndex = 24;
    for (let m = re.exec(text); m && m.index <= max; m = re.exec(text)) {
      if (re.source === ',\\s' && SUB.test(text.slice(m.index + m[0].length))) continue;
      return text.slice(0, m.index).replace(/[.;:,]$/, '');
    }
  }
  return text;
}

/** "**Label** — plus: …; minus: …" -> label, plus, minus. */
export function parseOption(md: string): { label: string; rest: string; minus?: string } {
  const m = md.match(/^\*\*(.+?)\*\*\s*(.*)$/);
  if (!m) throw new Error(`Option without a bold label: "${md}"`);
  const label = m[1]!.trim();
  let rest = m[2]!.replace(/^[(—–-]\s*/, '').trim();
  // A parenthetical right after the label belongs to it: "**Transparent proxy** (status as is) — plus: …"
  const paren = m[2]!.match(/^\s*(\([^)]*\))\s*—\s*(.*)$/);
  const labelFull = paren ? `${label} ${paren[1]}` : label;
  if (paren) rest = paren[2]!.trim();
  const minus = rest.match(/(?:minus|минус):\s*(.+?)\.?$/i);
  return { label: labelFull, rest, minus: minus?.[1] };
}

const COST = /^(?:\*\*)?(?:(?:the |a )?cost\b[^:]*|цена\b[^:]*|(?:[а-яё]+ )?цена[^:]*):\s*/i;

export function buildBranch(entry: CaseEntry, lang: Lang): BranchNode[] {
  const d = entry.data;
  const sec = sectionsOf(entry, lang);
  const K = KEYS[lang];
  const need = (k: string) => {
    const v = sec.get(k);
    if (!v || v.length === 0) throw new Error(`Case ${entry.id}: missing or empty section "${k}"`);
    return v;
  };
  const nodes: BranchNode[] = [];
  const simple = (kind: Exclude<NodeKind, 'option' | 'commit'>, items: string[], id: string = kind) => {
    const line = oneLine(items[0]!);
    const full = items.length > 1 || strip(items[0]!).trim() !== line;
    nodes.push({ id, kind, key: K[kind], line, body: full ? items : [] });
  };

  simple('context', need('context'));
  simple('constraint', need('constraint'));

  const start = (s: string) => s.match(/\d{4}-\d{2}/)?.[0] ?? '';
  const caseStart = start(d.period);
  const commit = (e: (typeof d.timeline)[number], i: number): BranchNode => ({ id: `log-${e.id ?? i + 1}`, kind: 'commit', key: e.date, line: e.title, body: [], commit: i });
  const early = d.timeline.map((e, i) => [e, i] as const).filter(([e]) => caseStart && start(e.date) < caseStart);
  const late = d.timeline.map((e, i) => [e, i] as const).filter(([e]) => !(caseStart && start(e.date) < caseStart));
  early.forEach(([e, i]) => nodes.push(commit(e, i)));

  const options = need('options');
  for (const i of [...d.chosen, ...d.reverted]) {
    if (i > options.length) throw new Error(`Case ${entry.id}: option ${i} does not exist (${options.length} options)`);
  }
  const opts = options.map((md, i) => {
    const o = parseOption(md);
    const n = i + 1;
    const state: BranchNode['state'] = d.chosen.includes(n) ? 'chosen' : d.reverted.includes(n) ? 'reverted' : 'rejected';
    const node: BranchNode = {
      id: `option-${n}`,
      kind: 'option',
      key: '',
      line: o.label,
      body: [o.rest],
      state,
      ...(o.minus ? { why: oneLine(o.minus, 80) } : {}),
    };
    return node;
  });
  // Dead ends first, then the taken path, so the main rail runs straight through the chosen option(s).
  const ordered = [...opts.filter((o) => o.state !== 'chosen'), ...opts.filter((o) => o.state === 'chosen')];
  ordered.forEach((o, i) => (o.key = String.fromCharCode(97 + i)));
  nodes.push(...ordered);

  const decision = need('decision');
  const costIdx = decision.findIndex((l) => COST.test(l));
  const decided = decision.filter((_, i) => i !== costIdx);
  if (decided.length) simple('decision', decided);
  if (costIdx >= 0) {
    const text = decision[costIdx]!.replace(COST, '');
    const cap = text.charAt(0).toUpperCase() + text.slice(1);
    nodes.push({ id: 'cost', kind: 'cost', key: K.cost, line: oneLine(cap), body: oneLine(cap) === strip(cap).trim() ? [] : [cap] });
  }

  late.forEach(([e, i]) => nodes.push(commit(e, i)));

  if (sec.get('then')?.length) simple('then', sec.get('then')!);
  simple('result', need('result'));
  if (sec.get('retro')?.length) simple('retro', sec.get('retro')!);
  return nodes;
}

/**
 * A fact that is a measured number ("~40 s save", "+1–6 ms per page", "~43% cut") goes into the
 * measurements list; other facts are tags or are dropped.
 */
const MEASURE = /\d[\d.,–-]*\s?-?(?:ms|s|min|h|kB|MB|days?|мс|с|мин|ч|кБ|МБ|дн[а-я]*|дня)(?![\p{L}\d])|~\d+\s?%|\d+\s?%\s(?:of|cut|урез|от|запрос)|→\s?\d/u;
export const isMeasurement = (fact: string) => MEASURE.test(fact);
/** A short non-numeric fact becomes a #tag; longer ones restate the branch and are dropped. */
export const isTagFact = (fact: string) => !/\d/.test(fact) && fact.trim().split(/\s+/).length <= 2;

/** Markdown inline (bold, code, internal links) -> HTML, for node bodies. */
export function md(text: string): string {
  const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  return escaped
    .replace(/\[([^\]]+)\]\((\/[^)\s]*)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}

/** Numbers for the "open" transition: how many nodes the branch has and how many dead ends. */
export function branchStats(entry: CaseEntry, lang: Lang): { nodes: number; dead: number } {
  const nodes = buildBranch(entry, lang);
  return { nodes: nodes.length, dead: nodes.filter((n) => n.state === 'rejected' || n.state === 'reverted').length };
}

/** data-* attributes for a link that opens a case with the "open" transition. */
export function openAttrs(entry: CaseEntry, lang: Lang, slug: string) {
  const { nodes, dead } = branchStats(entry, lang);
  return { 'data-open': slug, 'data-kind': 'case', 'data-nodes': nodes, 'data-dead': dead, 'data-astro-prefetch': '' };
}
