import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import { site } from '@/data/site';

export async function GET(context) {
  const posts = (await getCollection('posts', ({ data }) => !data.draft)).sort(
    (a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf(),
  );

  const base = (context.site ?? site.url).toString().replace(/\/$/, '');

  return rss({
    title: `${site.englishName} / ${site.name}`,
    description: site.description,
    site: context.site ?? site.url,
    xmlns: {
      atom: 'http://www.w3.org/2005/Atom',
    },
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.pubDate,
      link: `/blog/${post.id}/`,
      categories: [post.data.category, ...post.data.tags],
      author: site.email,
    })),
    customData: `<language>zh-CN</language><copyright>© ${new Date().getFullYear()} ${site.author}</copyright><atom:link href="${base}/rss.xml" rel="self" type="application/rss+xml" />`,
  });
}
