import type { ImportedLexiconSource, StructuredLexicalItem } from './types';

export const normalizeWhitespace = (value: string) =>
  value.normalize('NFC').replace(/\s+/g, ' ').trim();
export const normalizeForId = (value: string) =>
  normalizeWhitespace(value)
    .toLocaleLowerCase('de-DE')
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
export function stableLexicalId(
  sourceId: ImportedLexiconSource,
  german: string,
) {
  let hash = 2166136261;
  for (const char of `${sourceId}:${normalizeWhitespace(german).toLocaleLowerCase('de-DE')}`) {
    hash ^= char.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 16777619);
  }
  return `${sourceId}-${normalizeForId(german).slice(0, 42) || 'item'}-${(hash >>> 0).toString(36)}`;
}
export function createStructuredItem(
  input: Omit<StructuredLexicalItem, 'id'>,
): StructuredLexicalItem {
  const german = normalizeWhitespace(input.german);
  return {
    ...input,
    id: stableLexicalId(input.sourceId, german),
    german,
    russian: input.russian ? normalizeWhitespace(input.russian) : null,
    acceptedAnswers: [
      ...new Set(
        input.acceptedAnswers.map(normalizeWhitespace).filter(Boolean),
      ),
    ],
  };
}
export function deduplicateLexicon(items: StructuredLexicalItem[]) {
  const seen = new Set<string>();
  const unique = items.filter((item) => {
    const key = `${item.sourceId}:${normalizeWhitespace(item.german).toLocaleLowerCase('de-DE')}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return { items: unique, duplicatesRemoved: items.length - unique.length };
}
