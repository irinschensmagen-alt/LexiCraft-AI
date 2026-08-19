export type ImportedLexiconSource =
  'goethe-a1' | 'goethe-a2' | 'goethe-b1' | 'user';

export interface StructuredLexicalItem {
  id: string;
  sourceId: ImportedLexiconSource;
  sourceFile: string;
  german: string;
  russian: string | null;
  theme: string | null;
  subtheme: string | null;
  grade: number | null;
  cefr: 'A1' | 'A2' | 'B1' | null;
  partOfSpeech: string | null;
  article: 'der' | 'die' | 'das' | null;
  example: string | null;
  acceptedAnswers: string[];
  acceptedForms?: string[];
  sourcePage?: number | null;
  sourceRawText?: string | null;
  importStatus?: 'verified' | 'parsed' | 'needsReview' | 'rejected';
}

export interface UserLexiconSource {
  id: string;
  name: string;
  originalFileName: string;
  sourceLabel: string;
  grade: number | null;
  processedPages: number[];
  extractedItemIds: string[];
  createdAt: string;
  updatedAt: string;
  fileBlob?: Blob;
  opfsPath?: string;
  mimeType?: string;
  format?: string;
  teachingMaterial?: string | null;
  processedTasks?: string[];
  locationKind?: 'whole' | 'pages' | 'exercise' | 'table' | 'wortschatz' | 'figure' | 'selection' | 'other';
}

export interface ImportReport {
  sourceFile: string;
  sourceId: ImportedLexiconSource;
  extractedRows: number;
  acceptedRows: number;
  duplicatesRemoved: number;
  rejectedRows: number;
  warnings: string[];
}
