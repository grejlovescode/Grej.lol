import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/env';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/dashboard', '/editor', '/preview', '/onboarding', '/moderation', '/api/', '/auth/', '/report'] },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
