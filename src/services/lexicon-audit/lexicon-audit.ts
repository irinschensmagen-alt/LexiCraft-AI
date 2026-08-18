export interface AuditableLexicalItem {
  id: string;
  track: 'de_first_foreign' | 'de_second_foreign';
  grade: number;
  source: string;
  topicId: string;
  subtopicIds?: string[] | null;
  lemma: string;
  article?: 'der' | 'die' | 'das' | null;
  translation?: string | null;
  canonicalAnswer: string;
  sourceFile: string;
  sourcePage: number;
  sourceRawText: string;
  needsReview?: boolean;
  rejected?: boolean;
}

export interface LexiconSelectionQuery {
  track: AuditableLexicalItem['track'];
  grade: number;
  source: string;
  topicId: string;
  selectedSubtopicIds: ReadonlySet<string>;
}

const garbageTokens = new Set([
  'bin', 'dem', 'den', 'gem', 'sin', 'vor', 'seite', 'stunde', 'lektion', 'copyright',
  'waschi', 'guten', 'phoni', 'inszeniere', 'strukturalia',
]);

export function hasTranscription(value: string) {
  return /\[[^\]]*(?:\u02d0|\u0259|\u0250|\u0254|\u025b|\u0153|\u028f|\u014b|\u0283|\u00e7)[^\]]*\]|(?:как читается|транскрипц)/iu.test(value);
}

export function isPdfGarbage(item: Pick<AuditableLexicalItem, 'lemma' | 'sourceRawText'>) {
  const lemma = item.lemma.normalize('NFC').trim();
  const letters = lemma.match(/[A-Za-z\u00c4\u00d6\u00dc\u00e4\u00f6\u00fc\u00df]/g)?.length ?? 0;
  return (
    lemma.length < 3 ||
    letters / lemma.length < 0.55 ||
    garbageTokens.has(lemma.toLocaleLowerCase('de-DE')) ||
    /\u00a9|https?:|www\.|isbn|\b\d{2,}\b/iu.test(lemma) ||
    /(?:copyright|издательств|страниц)/iu.test(item.sourceRawText) ||
    (lemma.match(/\(/g)?.length ?? 0) !== (lemma.match(/\)/g)?.length ?? 0)
  );
}

export function hasValidGermanForm(item: Pick<AuditableLexicalItem, 'lemma' | 'article' | 'canonicalAnswer'>) {
  if (item.article && !item.canonicalAnswer.toLocaleLowerCase('de-DE').startsWith(`${item.article} `)) return false;
  if (/^[a-z\u00e4\u00f6\u00fc\u00df]/u.test(item.lemma) && item.article) return false;
  return item.canonicalAnswer.normalize('NFC') === item.canonicalAnswer;
}

export function filterLexicalItems<T extends AuditableLexicalItem>(items: readonly T[], query: LexiconSelectionQuery) {
  return items.filter((item) =>
    item.track === query.track &&
    item.grade === query.grade &&
    item.source === query.source &&
    item.topicId === query.topicId &&
    (!query.selectedSubtopicIds.size ||
      Boolean(item.subtopicIds?.some((id) => query.selectedSubtopicIds.has(id)))) &&
    !item.rejected,
  );
}

export function auditLexicon(items: readonly AuditableLexicalItem[], topicIds: readonly string[]) {
  const accepted = items.filter((item) => !item.rejected && !isPdfGarbage(item) && !hasTranscription(item.lemma));
  const topicWithoutLexicon = topicIds.filter((topicId) => !accepted.some((item) => item.topicId === topicId));
  const misassignedLexicalItems = accepted.filter((item) =>
    !item.topicId.includes(`-${item.grade}-`) ||
    (item.track === 'de_first_foreign' ? item.source !== 'wunderkinder' : item.source !== 'horizonte'),
  );
  return { accepted, topicWithoutLexicon, misassignedLexicalItems };
}
