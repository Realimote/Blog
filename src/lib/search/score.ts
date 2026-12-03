import { findMatches, normalize } from './text.ts';
import type { SearchDoc } from './types.ts';

export const FIELD_LABELS = {
  title: '篇名',
  tags: '标签',
  category: '分类',
  headings: '小标题',
  summary: '摘要',
  body: '正文',
};

export function indexDocs(docs: SearchDoc[]) {
  return docs.map((doc, order) => ({
    doc,
    order,
    title: normalize(doc.title),
    tags: doc.tags.map(normalize),
    category: normalize(doc.category),
    headings: normalize(doc.headings.join(' ')),
    summary: normalize(doc.summary),
    body: normalize(doc.body),
  }));
}

type IndexedDoc = ReturnType<typeof indexDocs>[number];
type Field = keyof typeof FIELD_LABELS;

export function scoreDoc(entry: IndexedDoc, terms: string[]) {
  const fields = new Set<Field>();
  let score = 0;

  function add(field: Field, weight: number) {
    fields.add(field);
    score += weight;
  }

  for (const term of terms) {
    const before = score;
    const title = findMatches(entry.title, term, 3);
    if (title.length) {
      add('title', 15 + (title[0].start === 0 ? 8 : 0) + (entry.title === term ? 25 : 0) + (title.length - 1) * 2);
    }
    if (entry.tags.includes(term)) add('tags', 14);
    else if (entry.tags.some((tag) => findMatches(tag, term).length)) add('tags', 10);
    if (findMatches(entry.category, term).length) add('category', entry.category === term ? 8 : 4);
    if (findMatches(entry.headings, term).length) add('headings', 5);
    if (findMatches(entry.summary, term).length) add('summary', 4);
    const body = findMatches(entry.body, term, 4);
    if (body.length) add('body', 2 + (body.length - 1) * 0.5);
    if (score === before) return null;
  }

  return { score: score + Math.min(fields.size * 2, 8), fields };
}
