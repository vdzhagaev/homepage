import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Two bilingual collections, one file per language with the same slug:
//   src/content/projects/{en,ru}/<slug>.md  ->  /projects/<slug>/, /ru/projects/<slug>/
//   src/content/cases/{en,ru}/<slug>.md     ->  /cases/<slug>/,    /ru/cases/<slug>/

/** One line or a few short lines. */
const lines = z.union([z.string(), z.array(z.string()).min(1).max(3)]).transform((v) => (Array.isArray(v) ? v : [v]));

/** Simple flow diagram: 3–6 steps (labels ≤ 4 words), vertical on mobile. */
const flow = z.object({
  caption: z.string(),
  steps: z
    .array(
      z.object({
        label: z.string(),
        note: z.string().optional(),
        /** Project pages: slugs of the cases about this step (the map box links to them). */
        cases: z.array(z.string()).default([]),
      }),
    )
    .min(3)
    .max(6),
});

/** Decision log, rendered as a commit graph by CommitGraph.astro. */
const timeline = z
  .array(
    z.object({
      /** Anchor for cross-references ("see"). */
      id: z.string().optional(),
      /** Month precision, e.g. "2026-10". */
      date: z.string(),
      title: z.string(),
      decided: lines,
      why: lines.optional(),
      ledTo: lines.optional(),
      rejected: z.string().optional(),
      /** `fixed` only where a real bug, mistake or incident was fixed. */
      badges: z.array(z.enum(['fixed', 'new problem', 'reversed', 'open'])).default([]),
      /** id of another entry in the same log. */
      see: z.string().optional(),
    }),
  )
  .default([]);

export const CASE_TYPES = ['architecture', 'reliability', 'incident', 'performance', 'ai', 'integration', 'frontend', 'process'] as const;

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    /** One line for lists and the home band. */
    short: z.string(),
    period: z.string().optional(),
    role: z.string(),
    stack: z.array(z.string()),
    /** 2–4 short bullets. */
    description: z.array(z.string()).min(1).max(5),
    /** Gold chips: measured quantities only. */
    metrics: z.array(z.string()).default([]),
    flow: flow.optional(),
    timeline,
    /** "What I'd do differently" for the project as a whole. */
    next: z.array(z.string()).default([]),
    /** Content is not written up yet; the page shows a visible note. */
    placeholder: z.boolean().default(false),
    order: z.number(),
  }),
});

const cases = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/cases' }),
  schema: z.object({
    title: z.string(),
    /** One line, ≤ 60 characters. */
    short: z.string().max(60),
    /** Slug of a project in the same language. */
    project: z.string(),
    /** Optional sub-area inside the project, e.g. "gateway"; shown next to the project. */
    area: z.string().optional(),
    type: z.enum(CASE_TYPES),
    /** "2026-04 — 2026-08"; the list sorts by the end of the period. */
    period: z.string(),
    role: z.string().optional(),
    stack: z.array(z.string()).default([]),
    /** Gold: measured speed/time only, e.g. "72 s → ~8 s". An optional leading
     *  "[env]" marks where it was measured: "[prod] p50 24 s → 1.8 s". */
    metrics: z.array(z.string()).default([]),
    /** One concise gold metric for the home tile and list rows; defaults to metrics[0]. */
    headline: z.string().optional(),
    /** Grey tags for non-measured facts, e.g. "conflict → 409". */
    facts: z.array(z.string()).default([]),
    /** Shown in "Selected cases" on the home page. */
    featured: z.boolean().default(false),
    order: z.number(),
    flow: flow.optional(),
    /** Optional small decision log; on the case page it continues the decision branch. */
    timeline,
    /** 1-based index (or indices, for a case with two problems) of the chosen item in "## Options". */
    chosen: z.union([z.number().int().min(1), z.array(z.number().int().min(1)).min(1)]).transform((v) => (Array.isArray(v) ? v : [v])),
    /** Options that were tried first and rolled back (drawn as a reverted branch, not a plain ✕). */
    reverted: z.array(z.number().int().min(1)).default([]),
    /** Extra related case slugs (cases of the same project are linked anyway). */
    related: z.array(z.string()).default([]),
    /** Placeholder case: shows a visible note. */
    draft: z.boolean().default(false),
  }),
});

export const collections = { projects, cases };
