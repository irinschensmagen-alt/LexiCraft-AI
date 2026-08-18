import { describe, expect, it } from 'vitest';
import germanVocabulary from '../data/vocabulary/de.json';
import russianVocabulary from '../data/vocabulary/ru.json';
import rkiVocabulary from '../data/vocabulary/rki.json';
import { gameConfigSchema } from '../domain/games/game.schemas';
import { CEFR_LEVELS } from '../domain/shared/catalog.types';
import {
  vocabularyCollectionSchema,
  vocabularyItemSchema,
} from '../domain/vocabulary/vocabulary.schemas';

const validConfig = {
  language: 'de',
  educationContext: 'school',
  cefrLevel: 'A1',
  schoolGrade: 6,
  topicId: 'de-food',
  selectedVocabularyIds: ['de_a1_food_001'],
  lessonPurpose: 'assessment',
  learningGoals: ['translation'],
  taskTypes: ['ruToDe'],
  templateId: 'quizSprint',
  mode: 'assessment',
  supportLevel: 'standard',
  interactionMode: 'individual',
  questionCount: 10,
  variantCount: 5,
  seed: 'lesson-6a-food',
  validationPolicy: {
    caseSensitive: false,
    articleRequired: true,
    umlautStrict: true,
    whitespaceNormalize: true,
    punctuationStrict: false,
    yoStrict: false,
    hyphenStrict: true,
  },
  gradingPolicy: {
    resultMode: 'grade',
    gradeBoundaries: [
      { minimumPercentage: 90, grade: '5' },
      { minimumPercentage: 75, grade: '4' },
      { minimumPercentage: 60, grade: '3' },
      { minimumPercentage: 0, grade: '2' },
    ],
    rounding: 'round',
    allowPartialCredit: false,
  },
  feedbackMode: 'afterCompletion',
  gamificationEnabled: true,
};

describe('domain schemas', () => {
  it('keeps the complete CEFR range in data', () => {
    expect(CEFR_LEVELS).toEqual(['Pre-A1', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
  });

  it.each([
    ['German', germanVocabulary],
    ['Russian', russianVocabulary],
    ['RKI', rkiVocabulary],
  ])('validates the %s fixture', (_, fixture) => {
    expect(() => vocabularyCollectionSchema.parse(fixture)).not.toThrow();
  });

  it('rejects mismatched language-specific data', () => {
    const invalid = {
      ...germanVocabulary[0],
      languageData: { kind: 'russian' },
    };
    expect(vocabularyItemSchema.safeParse(invalid).success).toBe(false);
  });

  it('validates a school assessment config', () => {
    expect(gameConfigSchema.safeParse(validConfig).success).toBe(true);
  });

  it('requires a grade for the school context', () => {
    const withoutGrade: Record<string, unknown> = { ...validConfig };
    Reflect.deleteProperty(withoutGrade, 'schoolGrade');
    expect(gameConfigSchema.safeParse(withoutGrade).success).toBe(false);
  });

  it('requires teams for team interaction', () => {
    const teamConfig = { ...validConfig, interactionMode: 'team' };
    expect(gameConfigSchema.safeParse(teamConfig).success).toBe(false);
  });
});
