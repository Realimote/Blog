import type { APIRoute } from 'astro';
import { site } from '@/data/site';
import { getPublishedPosts } from '@/lib/posts';

const escapeXml = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export const GET: APIRoute = async ({ site: configuredSite }) => {
  const base = configuredSite ?? site.url;
  const posts = await getPublishedPosts();
  const items = posts.map(({ id, data }) => {
    const url = escapeXml(new URL(`/blog/${id}/`, base).href);
    return `<item>
      <title>${escapeXml(data.title)}</title>
      <link>${url}</link>
      <guid>${url}</guid>
      <pubDate>${data.pubDate.toUTCString()}</pubDate>
      <description>${escapeXml(data.description)}</description>
    </item>`;
  });

  return new Response(`<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0"><channel>
  <title>${escapeXml(site.title)}</title>
  <link>${escapeXml(String(base))}</link>
  <description>${escapeXml(site.description)}</description>
  <language>zh-CN</language>
  ${items.join('\n')}
</channel></rss>`, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
