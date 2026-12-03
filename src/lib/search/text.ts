export interface TextRange {
  start: number;
  end: number;
}

export function normalize(text: string): string {
  return text.normalize('NFKC').toLowerCase().trim().replace(/\s+/gu, ' ');
}

export function parseQuery(query: string): string[] {
  return [...new Set(normalize(query).split(' ').filter((term) => /[\p{L}\p{N}]/u.test(term)))].slice(0, 8);
}

export function findMatches(text: string, term: string, limit = 1): TextRange[] {
  const wordPrefix = /^[a-z0-9][a-z0-9._-]*$/.test(term);
  const matches: TextRange[] = [];
  if (!term) return matches;

  let from = 0;
  while (matches.length < limit) {
    const start = text.indexOf(term, from);
    if (start === -1) break;
    if (wordPrefix && start > 0 && /[a-z0-9]/.test(text[start - 1])) {
      from = start + 1;
      continue;
    }
    const end = start + term.length;
    matches.push({ start, end });
    from = end;
  }
  return matches;
}
