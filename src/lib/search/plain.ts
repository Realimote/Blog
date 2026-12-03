const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function plainProse(markdown: string): string {
  return markdown
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<\/?[a-z][\w-]*(?:\s[^<>]*)?\s*\/?>/gi, ' ')
    .replace(/^\s{0,3}\[[^\]\n]+\]:[ \t]+\S[^\n]*$/gm, '')
    .replace(/!?\[([^\]\n]*)\]\((?:[^()\n]|\([^()\n]*\))*\)/g, '$1')
    .replace(/!?\[([^\]\n]+)\]\[[^\]\n]*\]/g, '$1')
    .replace(/(`+)([^`\n]+)\1/g, '$2')
    .replace(/^[ \t]{0,3}(?:>[ \t]*)+/gm, '')
    .replace(/^ {0,3}#{1,6}[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$/gm, '$1')
    .replace(/^[ \t]{0,3}(?:[-+*]|\d+[.)])[ \t]+/gm, '')
    .replace(/^[ \t]*(?:(?:\|?[ \t]*:?-{3,}:?[ \t]*\|)+[ \t]*:?-*:?|[-*_]{3,})[ \t]*$/gm, '')
    .replace(/\|/g, ' ')
    .replace(/(\*\*|\*|~~)([^*~\n]+?)\1/g, '$2')
    .replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (entity, name: string) => {
      const key = name.toLowerCase();
      if (!key.startsWith('#')) return entities[key] ?? entity;
      const code = key.startsWith('#x') ? Number.parseInt(key.slice(2), 16) : Number(key.slice(1));
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : entity;
    });
}

export function toPlainText(markdown: string): { body: string; headings: string[] } {
  const segments: string[] = [];
  const headings: string[] = [];
  const lines: string[] = [];
  let fence = '';

  function flush() {
    const text = lines.splice(0).join('\n');
    segments.push(fence ? text : plainProse(text));
  }

  for (const line of markdown.replace(/<!--[\s\S]*?-->/g, ' ').split(/\r?\n/)) {
    const delimiter = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (delimiter) {
      const [, marker, info] = delimiter;
      if (!fence || (marker.startsWith(fence) && !info.trim())) {
        flush();
        fence = fence ? '' : marker;
        continue;
      }
    }
    if (!fence) {
      const heading = /^ {0,3}#{2,3}[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$/.exec(line);
      if (heading) headings.push(plainProse(heading[1]).replace(/\s+/gu, ' ').trim());
    }
    lines.push(line);
  }

  flush();
  return { body: segments.join(' ').replace(/\s+/gu, ' ').trim(), headings: headings.filter(Boolean) };
}
