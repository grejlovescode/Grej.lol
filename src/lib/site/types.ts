import type { z } from 'zod';
import type {
  backgroundSchema, colorsSchema, effectsSchema, layoutSchema, linkSchema, profileSchema,
  projectSchema, sectionSchema, siteSchema, themeSchema, typographySchema,
} from './schema';

/** Everything a template needs to draw a site. The editor, the public page and every thumbnail share it. */
export type SiteDoc = z.infer<typeof siteSchema>;
export type SiteProfile = z.infer<typeof profileSchema>;
export type SiteTheme = z.infer<typeof themeSchema>;
export type Colors = z.infer<typeof colorsSchema>;
export type Typography = z.infer<typeof typographySchema>;
export type Background = z.infer<typeof backgroundSchema>;
export type Effects = z.infer<typeof effectsSchema>;
export type Layout = z.infer<typeof layoutSchema>;
export type Track = Effects['tracks'][number];
export type CustomFont = Typography['customFonts'][number];
export type SocialLink = z.infer<typeof linkSchema>;
export type Project = z.infer<typeof projectSchema>;
export type Section = z.infer<typeof sectionSchema>;
export type SectionType = Section['type'];
