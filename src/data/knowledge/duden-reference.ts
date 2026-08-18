/**
 * Reference-only source. It is deliberately not bulk-imported into the school
 * lexicon: a teacher activates it while verifying meaning, usage or valency.
 */
export const DUDEN_STYLE_REFERENCE = {
  id: 'duden-stilwoerterbuch',
  title: 'Duden. Das Stilwörterbuch',
  sourceFile: 'data/lexicon-sources/Duden Das Stilwörterbuch.pdf',
  mode: 'reference' as const,
  allowedUses: ['meaning-check', 'usage-check', 'collocation-check', 'valency-check'] as const,
  bulkImport: false,
  autoTranslate: false,
};
