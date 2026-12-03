export const SEARCH_INDEX_VERSION = 1;

export interface SearchDoc {
  id: string;
  url: string;
  title: string;
  summary: string;
  category: string;
  tags: string[];
  date: string;
  headings: string[];
  body: string;
}

export interface SearchIndex {
  version: typeof SEARCH_INDEX_VERSION;
  docs: SearchDoc[];
}
