import type { z } from 'zod';
import { defaultTheme } from '@/templates/themes';
import { LIMITS, TEMPLATE_SLUGS, type TemplateSlug } from './options';
import { linkSchema, profileSchema, projectSchema, sectionSchema, themeSchema } from './schema';
import type { SiteDoc, SiteTheme } from './types';

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Keeps every field that is valid and falls back for each one that is not. */
function pick<T extends z.ZodRawShape>(schema: z.ZodObject<T>, raw: unknown, fallback: z.infer<z.ZodObject<T>>): z.infer<z.ZodObject<T>> {
  const source = isObject(raw) ? raw : {};
  const out: Record<string, unknown> = { ...fallback };
  for (const [key, field] of Object.entries(schema.shape)) {
    const result = (field as z.ZodType).safeParse(source[key]);
    if (result.success) out[key] = result.data;
  }
  return out as z.infer<z.ZodObject<T>>;
}

const list = <T>(raw: unknown, schema: z.ZodType<T>, max: number): T[] =>
  (Array.isArray(raw) ? raw : []).flatMap((item) => {
    const r = schema.safeParse(item);
    return r.success ? [r.data] : [];
  }).slice(0, max);

export function toTemplateSlug(raw: unknown): TemplateSlug {
  return TEMPLATE_SLUGS.find((s) => s === raw) ?? 'index';
}

export function parseTheme(raw: unknown, template: TemplateSlug): SiteTheme {
  const base = defaultTheme(template);
  const source = isObject(raw) ? raw : {};
  const { shape } = themeSchema;
  return {
    colors: pick(shape.colors, source.colors, base.colors),
    typography: pick(shape.typography, source.typography, base.typography),
    background: pick(shape.background, source.background, base.background),
    effects: pick(shape.effects, source.effects, base.effects),
    layout: pick(shape.layout, source.layout, base.layout),
  };
}

/**
 * Reads stored JSON into a site that is always safe to render. People can write
 * to their own rows through the API without this app, so nothing is trusted here.
 */
export function parseSite(raw: unknown): SiteDoc {
  const source = isObject(raw) ? raw : {};
  const template = toTemplateSlug(source.template);
  return {
    profile: pick(profileSchema, source.profile, { displayName: '', bio: '', status: '', location: '', avatarUrl: '', coverUrl: '' }),
    template,
    theme: parseTheme(source.theme, template),
    links: list(source.links, linkSchema, LIMITS.links),
    projects: list(source.projects, projectSchema, LIMITS.projects),
    sections: list(source.sections, sectionSchema, LIMITS.sections),
  };
}
