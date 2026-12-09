import { getCollection, type CollectionEntry } from 'astro:content';
import type { Lang } from '../i18n';

export type CaseEntry = CollectionEntry<'cases'>;
export type ProjectEntry = CollectionEntry<'projects'>;
export type Badge = 'fixed' | 'new problem' | 'reversed' | 'open';
export const BADGES: Badge[] = ['fixed', 'reversed', 'new problem', 'open'];

/** `en/quota-gateway` -> `quota-gateway` */
export function slugOf(entry: { id: string }): string {
  return entry.id.slice(entry.id.indexOf('/') + 1);
}

/** Sort key: the end of the period ("2026-04 — 2026-08" -> "2026-08"). */
export const periodEnd = (period: string) => period.split(/—|–/).pop()!.trim();

/** All cases of one language, newest first (ties by `order`). */
export async function getCases(lang: Lang): Promise<CaseEntry[]> {
  const all = await getCollection('cases', ({ id }) => id.startsWith(`${lang}/`));
  return all.sort((a, b) => periodEnd(b.data.period).localeCompare(periodEnd(a.data.period)) || a.data.order - b.data.order);
}

/** Featured cases in their curated order. */
export async function getFeatured(lang: Lang): Promise<CaseEntry[]> {
  return (await getCases(lang)).filter((c) => c.data.featured).sort((a, b) => a.data.order - b.data.order);
}

export async function getProjects(lang: Lang): Promise<ProjectEntry[]> {
  const all = await getCollection('projects', ({ id }) => id.startsWith(`${lang}/`));
  return all.sort((a, b) => a.data.order - b.data.order);
}

/** Start of the period ("2026-04 — 2026-08" -> "2026-04"). */
export const periodStart = (period: string) => period.split(/—|–/)[0]!.trim();

/** Cases of one project in chronological reading order (period start, then end, then `order`). */
export function casesOf(project: string, cases: CaseEntry[]): CaseEntry[] {
  return cases
    .filter((c) => c.data.project === project)
    .sort(
      (a, b) =>
        periodStart(a.data.period).localeCompare(periodStart(b.data.period)) ||
        periodEnd(a.data.period).localeCompare(periodEnd(b.data.period)) ||
        a.data.order - b.data.order,
    );
}

/** The single metric shown where a case takes one line (home tile, lists). */
export const headlineOf = (c: CaseEntry): string | undefined => c.data.headline ?? c.data.metrics[0];

/** CSS-safe class suffix for a badge: `new problem` -> `new-problem`. */
export const badgeClass = (b: Badge) => b.replace(' ', '-');

type TimelineItem = CaseEntry['data']['timeline'][number];

/** DOM id of a decision-log entry (stable when the entry has its own `id`). */
export const entryId = (e: TimelineItem, i: number) => `log-${e.id ?? i + 1}`;

/** Badge that decides the node colour. */
export function primaryBadge(badges: Badge[]): string {
  for (const b of ['new problem', 'fixed', 'reversed', 'open'] as Badge[]) if (badges.includes(b)) return badgeClass(b);
  return 'plain';
}

/** Static paths for /cases/<slug>/ in one language. */
export async function casePaths(lang: Lang) {
  const cases = await getCases(lang);
  const projects = await getProjects(lang);
  return cases.map((entry) => {
    const project = projects.find((p) => slugOf(p) === entry.data.project);
    if (!project) throw new Error(`Case ${entry.id}: unknown project "${entry.data.project}"`);
    const siblings = casesOf(entry.data.project, cases);
    const i = siblings.indexOf(entry);
    const slug = slugOf(entry);
    // Explicit links in both directions; topped up with nearby cases of the same project
    // (prev/next are already in the pager) so every page offers a few next reads.
    const linked = cases.filter((c) => c !== entry && (entry.data.related.includes(slugOf(c)) || c.data.related.includes(slug)));
    const pager = [siblings[i - 1], siblings[i + 1]];
    const nearby = siblings
      .filter((c) => c !== entry && !pager.includes(c) && !linked.includes(c))
      .sort((a, b) => Math.abs(siblings.indexOf(a) - i) - Math.abs(siblings.indexOf(b) - i));
    const related = [...linked, ...nearby.slice(0, Math.max(0, 3 - linked.length))];
    return {
      params: { slug },
      props: { entry, project, prev: siblings[i - 1], next: siblings[i + 1], related },
    };
  });
}

/** Static paths for /projects/<slug>/ in one language. */
export async function projectPaths(lang: Lang) {
  const cases = await getCases(lang);
  const projects = await getProjects(lang);
  return projects.map((project) => ({
    params: { slug: slugOf(project) },
    props: { project, cases: casesOf(slugOf(project), cases) },
  }));
}
