import { findMatches, normalize, type TextRange } from './text.ts';

interface Fragment {
  text: string;
  marks: TextRange[];
}

const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : undefined;

function originalRanges(text: string, terms: string[]): TextRange[] {
  const normalized = normalize(text);
  const matches = terms.flatMap((term) => findMatches(normalized, term, 6));
  if (!matches.length || (normalized.length === text.length && normalized === text.toLowerCase())) return matches;

  // 归一化可能将一个原文字形展开为多个字符，记录对应的 UTF-16 区间。
  const starts: number[] = [];
  const ends: number[] = [];
  let folded = '';
  let offset = 0;
  const segments = segmenter?.segment(text) ?? [...text].map((segment) => ({ segment }));
  for (const { segment } of segments) {
    const end = offset + segment.length;
    const value = segment.normalize('NFKC').toLowerCase().replace(/\s+/gu, ' ');
    for (const char of value) {
      if (char === ' ' && (!folded || folded.endsWith(' '))) continue;
      folded += char;
      for (let i = 0; i < char.length; i += 1) {
        starts.push(offset);
        ends.push(end);
      }
    }
    offset = end;
  }

  if (folded.trimEnd() !== normalized) return [];
  return matches.map(({ start, end }) => ({ start: starts[start], end: ends[end - 1] }));
}

function mergedRanges(text: string, terms: string[]): TextRange[] {
  const sorted = originalRanges(text, terms).sort((a, b) => a.start - b.start);
  const merged: TextRange[] = [];
  for (const range of sorted) {
    const last = merged.at(-1);
    if (last && range.start < last.end) last.end = Math.max(last.end, range.end);
    else merged.push(range);
  }
  return merged;
}

export function buildFragment(text: string, terms: string[]): Fragment {
  return { text, marks: mergedRanges(text, terms).slice(0, 6) };
}

function isLowSurrogate(text: string, index: number): boolean {
  const unit = text.charCodeAt(index);
  return unit >= 0xdc00 && unit <= 0xdfff;
}

export function buildExcerpt(text: string, terms: string[]): Fragment {
  const marks = mergedRanges(text, terms);
  const first = marks[0];
  if (!first) return { text: '', marks: [] };

  let start = Math.max(0, first.start - 24);
  let end = Math.min(text.length, first.end + 72);
  if (isLowSurrogate(text, start)) start -= 1;
  if (isLowSurrogate(text, end)) end += 1;
  const prefix = start > 0 ? '…' : '';
  const suffix = end < text.length ? '…' : '';

  return {
    text: prefix + text.slice(start, end) + suffix,
    marks: marks.filter((range) => range.start < end).slice(0, 6).map((range) => ({
      start: range.start - start + prefix.length,
      end: Math.min(end, range.end) - start + prefix.length,
    })),
  };
}

export function renderFragment(element: HTMLElement, { text, marks }: Fragment): void {
  if (!marks.length) {
    element.textContent = text;
    return;
  }

  const content = document.createDocumentFragment();
  let cursor = 0;
  for (const { start, end } of marks) {
    const mark = document.createElement('mark');
    mark.textContent = text.slice(start, end);
    content.append(document.createTextNode(text.slice(cursor, start)), mark);
    cursor = end;
  }
  content.append(document.createTextNode(text.slice(cursor)));
  element.replaceChildren(content);
}
