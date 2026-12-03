import type { APIRoute } from 'astro';
import { getPublishedPosts } from '@/lib/posts';
import { toPlainText } from '@/lib/search/plain';
import { SEARCH_INDEX_VERSION, type SearchIndex } from '@/lib/search/types';

export const GET: APIRoute = async () => {
  const posts = await getPublishedPosts();

  const index: SearchIndex = {
    version: SEARCH_INDEX_VERSION,
    docs: posts.map(({ id, data, body }) => ({
      id,
      url: `/blog/${id}/`,
      title: data.title,
      summary: data.description,
      category: data.category,
      tags: data.tags,
      date: data.pubDate.toISOString().slice(0, 10),
      ...toPlainText(body ?? ''),
    })),
  };
  return Response.json(index);
};
