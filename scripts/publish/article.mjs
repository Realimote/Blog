import { parseFrontmatter } from 'astro/markdown';
import { postSchema } from '../../src/lib/post-schema.ts';

export function readArticle({ filename, markdown, tags } = {}) {
  if (typeof filename !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*\.md$/.test(filename)) {
    throw new Error('请选择一篇 Markdown。文件名请使用小写英文字母、数字和连字符。');
  }
  if (typeof markdown !== 'string' || !markdown.trim()) throw new Error('文章文件为空。');

  const slug = filename.slice(0, -3);
  const { frontmatter, rawFrontmatter, content } = parseFrontmatter(markdown.replace(/^\uFEFF/, ''));
  if (!rawFrontmatter) throw new Error('请先按写作模板填写文章头信息。');
  if (frontmatter.slug && frontmatter.slug !== slug) {
    throw new Error('文章头的 slug 必须与文件名一致。');
  }

  const result = postSchema.safeParse(frontmatter);
  if (!result.success) {
    const fields = result.error.issues.map(({ path }) => path.join('.'));
    throw new Error(`请检查文章头字段 ${fields.join('、')}。`);
  }

  const { title, pubDate, draft, tags: originalTags } = result.data;
  const article = { slug, title, pubDate: pubDate.toISOString().slice(0, 10), draft, tags: originalTags };
  if (tags === undefined) return { article, markdown };
  if (!Array.isArray(tags) || !tags.every((tag) => typeof tag === 'string')) {
    throw new Error('标签应为文字，每行一个。');
  }

  const editedTags = [...new Set(tags.map((tag) => tag.trim()).filter(Boolean))];
  if (JSON.stringify(editedTags) === JSON.stringify(originalTags)) return { article, markdown };

  const entries = Object.entries({ ...frontmatter, tags: editedTags });
  const yaml = entries.map(([key, value]) => `${JSON.stringify(key)}: ${JSON.stringify(value)}`).join('\n');
  const body = /^\r?\n/.test(content) ? content : `\n${content}`;
  return { article: { ...article, tags: editedTags }, markdown: `---\n${yaml}\n---${body}` };
}
