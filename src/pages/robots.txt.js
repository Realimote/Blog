import { site as siteData } from '@/data/site';

export async function GET({ site: configuredSite }) {
  const base = (configuredSite ?? siteData.url).toString().replace(/\/$/, '');
  return new Response(
    `User-agent: *\nAllow: /\n\nSitemap: ${base}/sitemap.xml\n`,
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );
}
