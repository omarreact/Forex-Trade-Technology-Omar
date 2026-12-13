import type {MetadataRoute} from 'next';
// Metadata routes must be prerenderable for the GitHub Pages static export.
export const dynamic='force-static';
import {absoluteUrl,allPages} from '@/content';
export default function sitemap():MetadataRoute.Sitemap{return [...allPages.map(p=>({url:absoluteUrl(p.slug),changeFrequency:'monthly' as const,priority:p.slug==='/'?1:0.7})),{url:absoluteUrl('/sitemap'),changeFrequency:'monthly' as const,priority:0.3}]}
