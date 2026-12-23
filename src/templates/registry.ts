import type { ComponentType } from 'react';
import type { TemplateSlug } from '@/lib/site/options';
import { Afterdark } from './afterdark/Afterdark';
import { Glitch } from './glitch/Glitch';
import { Index } from './index/Index';
import { Monolith } from './monolith/Monolith';
import type { TemplateProps } from './shared';

/** Adding a template: see docs/TEMPLATES.md. */
export const COMPONENTS: Record<TemplateSlug, ComponentType<TemplateProps>> = {
  monolith: Monolith,
  afterdark: Afterdark,
  index: Index,
  glitch: Glitch,
};
