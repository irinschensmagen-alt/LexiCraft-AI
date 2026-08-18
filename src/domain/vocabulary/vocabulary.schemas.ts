import { z } from 'zod';
import { CEFR_LEVELS, EDUCATION_CONTEXTS } from '../shared/catalog.types';

const germanDataSchema = z.object({
  kind: z.literal('german'),
  article: z.enum(['der', 'die', 'das']).optional(),
  gender: z.enum(['masculine', 'feminine', 'neuter']).optional(),
  plural: z.string().min(1).optional(),
  infinitive: z.string().min(1).optional(),
  praesens3sg: z.string().min(1).optional(),
  praeteritum: z.string().min(1).optional(),
  partizipII: z.string().min(1).optional(),
  auxiliary: z.enum(['haben', 'sein']).optional(),
  comparative: z.string().min(1).optional(),
  superlative: z.string().min(1).optional(),
});

const russianDataSchema = z.object({
  kind: z.literal('russian'),
  gender: z.enum(['masculine', 'feminine', 'neuter', 'common']).optional(),
  number: z.enum(['singular', 'plural', 'both']).optional(),
  stress: z.string().min(1).optional(),
  caseForms: z.record(z.string(), z.string()).optional(),
  orthographicRule: z.string().min(1).optional(),
  grammarRule: z.string().min(1).optional(),
  synonyms: z.array(z.string()).optional(),
  antonyms: z.array(z.string()).optional(),
  wordFormation: z.array(z.string()).optional(),
});

const rkiDataSchema = z.object({
  kind: z.literal('rki'),
  communicativeSituation: z.string().min(1).optional(),
  grammarPattern: z.string().min(1).optional(),
  collocations: z.array(z.string()).optional(),
});

export const vocabularyItemSchema = z
  .object({
    id: z.string().min(1),
    language: z.string().min(2),
    educationContexts: z.array(z.enum(EDUCATION_CONTEXTS)).min(1),
    languageProgramTrack: z
      .enum(['de_first_foreign', 'de_second_foreign', 'rki', 'ru_native'])
      .optional(),
    curriculumId: z.string().min(1).optional(),
    curriculumDepth: z.enum(['basic', 'advanced']).optional(),
    cefrLevels: z.array(z.enum(CEFR_LEVELS)),
    schoolGrades: z.array(z.number().int().min(1).max(11)).optional(),
    collegeYears: z.array(z.number().int().positive()).optional(),
    universityYears: z.array(z.number().int().positive()).optional(),
    topicId: z.string().min(1),
    topicFamily: z.string().min(1).optional(),
    lexicalBlock: z.string().min(1).optional(),
    subtopic: z.string().min(1).optional(),
    lexicalUnitType: z
      .enum([
        'word',
        'phrase',
        'collocation',
        'fixedExpression',
        'sentence',
        'grammarExample',
        'dialogueReplica',
      ])
      .optional(),
    lemma: z.string().min(1),
    displayForm: z.string().min(1),
    partOfSpeech: z.enum([
      'noun',
      'verb',
      'adjective',
      'adverb',
      'pronoun',
      'preposition',
      'numeral',
      'conjunction',
      'particle',
      'interjection',
      'article',
      'properNoun',
      'phrase',
      'other',
    ]),
    translationsRu: z.array(z.string().min(1)),
    exampleTarget: z.string().min(1).optional(),
    exampleRu: z.string().min(1).optional(),
    imageUrl: z.string().min(1).optional(),
    audioUrl: z.string().min(1).optional(),
    difficulty: z.number().int().min(1).max(5),
    lexicalComplexity: z.enum(['basic', 'intermediate', 'advanced']).optional(),
    frequency: z.number().nonnegative().optional(),
    register: z.string().min(1).optional(),
    domain: z.string().min(1).optional(),
    languageDomain: z.enum(['general', 'academic', 'professional']).optional(),
    professionalField: z.string().min(1).optional(),
    professionalDepth: z
      .enum(['generalProfessional', 'fieldSpecific', 'specialist', 'expert'])
      .optional(),
    academicField: z.string().min(1).optional(),
    tags: z.array(z.string()),
    methodicalTags: z.array(z.string()),
    teachingMaterialSetIds: z.array(z.string()).optional(),
    sourceType: z
      .enum([
        'federalProgram',
        'federalTextbookMetadata',
        'goetheOfficial',
        'rkiStateStandard',
        'rkiOfficialTest',
        'systemDemo',
        'userMaterial',
      ])
      .optional(),
    sourceId: z.string().min(1).optional(),
    sourceStatus: z.string().min(1).optional(),
    sourceRefs: z
      .array(
        z.object({
          sourceId: z.string().min(1),
          teachingMaterialSetId: z.string().optional(),
          componentType: z.string().optional(),
          grade: z.number().int().min(1).max(11).optional(),
          module: z.string().optional(),
          unit: z.string().optional(),
          lesson: z.string().optional(),
          topic: z.string().optional(),
          page: z.string().optional(),
          section: z.string().optional(),
          originalContext: z.string().optional(),
        }),
      )
      .optional(),
    audioRefs: z.array(z.string()).optional(),
    imageRefs: z.array(z.string()).optional(),
    licenseInfo: z.string().min(1).optional(),
    contentRightsStatus: z
      .enum([
        'originalDemo',
        'metadataOnly',
        'officialOpenMaterial',
        'licensed',
        'userOwned',
      ])
      .optional(),
    learningGoals: z.array(z.string()).optional(),
    skills: z.array(z.string()).optional(),
    lessonPurposes: z.array(z.string()).optional(),
    supportLevels: z.array(z.string()).optional(),
    interactionModes: z.array(z.string()).optional(),
    rkiContext: z.string().optional(),
    torflCode: z.string().optional(),
    active: z.boolean(),
    languageData: z.discriminatedUnion('kind', [
      germanDataSchema,
      russianDataSchema,
      rkiDataSchema,
    ]),
  })
  .superRefine((item, context) => {
    const expectedKinds: Partial<Record<string, 'german' | 'russian' | 'rki'>> =
      {
        de: 'german',
        ru: 'russian',
        rki: 'rki',
      };
    const expectedKind = expectedKinds[item.language];
    if (expectedKind && item.languageData.kind !== expectedKind) {
      context.addIssue({
        code: 'custom',
        path: ['languageData', 'kind'],
        message: `Language ${item.language} requires ${expectedKind} language data.`,
      });
    }
  });

export const vocabularyCollectionSchema = z.array(vocabularyItemSchema);
