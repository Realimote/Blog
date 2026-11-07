import { getCollection } from 'astro:content';
import { site } from '@/data/site';

const escapeXml = (value) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');

export async function GET({ site: configuredSite }) {
  const base = (configuredSite ?? site.url).toString().replace(/\/$/, '');
  const posts = (await getCollection('posts', ({ data }) => !data.draft)).sort(
    (a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf(),
  );

  const urls = [
    { loc: `${base}/`, lastmod: posts[0]?.data.pubDate, priority: '1.0' },
    { loc: `${base}/blog/`, lastmod: posts[0]?.data.pubDate, priority: '0.9' },
    { loc: `${base}/rice/`, priority: '0.8' },
    { loc: `${base}/about/`, priority: '0.7' },
    ...posts.map((post) => ({
      loc: `${base}/blog/${post.id}/`,
      lastmod: post.data.updatedDate ?? post.data.pubDate,
      priority: '0.8',
    })),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (entry) => `  <url>
    <loc>${escapeXml(entry.loc)}</loc>${entry.lastmod ? `\n    <lastmod>${entry.lastmod.toISOString()}</lastmod>` : ''}
    <changefreq>${entry.loc.endsWith('/blog/') ? 'weekly' : 'monthly'}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}
