import { z } from 'zod';
import { CEFR_LEVELS, EDUCATION_CONTEXTS } from '../shared/catalog.types';
import { TASK_TYPES } from '../tasks/task.types';

export const validationPolicySchema = z.object({
  caseSensitive: z.boolean(),
  articleRequired: z.boolean(),
  umlautStrict: z.boolean(),
  whitespaceNormalize: z.boolean(),
  punctuationStrict: z.boolean(),
  yoStrict: z.boolean(),
  hyphenStrict: z.boolean(),
});

export const gradingPolicySchema = z.object({
  resultMode: z.enum(['none', 'points', 'percentage', 'grade']),
  gradeBoundaries: z
    .array(
      z.object({
        minimumPercentage: z.number().min(0).max(100),
        grade: z.string().min(1),
      }),
    )
    .refine(
      (boundaries) =>
        new Set(boundaries.map((item) => item.minimumPercentage)).size ===
        boundaries.length,
      'Grade boundaries must have unique minimum percentages.',
    ),
  rounding: z.enum(['floor', 'round', 'ceil']),
  allowPartialCredit: z.boolean(),
});

export const gameConfigSchema = z
  .object({
    language: z.string().min(2),
    educationContext: z.enum(EDUCATION_CONTEXTS),
    cefrLevel: z.enum(CEFR_LEVELS).optional(),
    schoolGrade: z.number().int().min(1).max(11).optional(),
    collegeYear: z.number().int().positive().optional(),
    universityYear: z.number().int().positive().optional(),
    topicId: z.string().min(1),
    subtopic: z.string().min(1).optional(),
    selectedVocabularyIds: z.array(z.string().min(1)).min(1),
    lessonPurpose: z.enum([
      'warmUp',
      'introduction',
      'primaryPractice',
      'practice',
      'consolidation',
      'assessment',
      'revision',
      'reflection',
    ]),
    learningGoals: z
      .array(
        z.enum([
          'recognition',
          'recall',
          'spelling',
          'translation',
          'contextualUse',
          'grammarAccuracy',
          'production',
          'listeningRecognition',
          'orthographicAccuracy',
          'lexicalChoice',
        ]),
      )
      .min(1),
    taskTypes: z.array(z.enum(TASK_TYPES)).min(1),
    templateId: z.enum(['quizSprint', 'wordBattle', 'matchPair']),
    mode: z.enum(['training', 'assessment', 'battle']),
    supportLevel: z.enum(['basic', 'standard', 'advanced']),
    interactionMode: z.enum(['individual', 'pair', 'team']),
    questionCount: z.number().int().positive(),
    variantCount: z.number().int().positive(),
    seed: z.string().min(1),
    teams: z
      .array(z.object({ id: z.string().min(1), name: z.string().min(1) }))
      .optional(),
    validationPolicy: validationPolicySchema,
    gradingPolicy: gradingPolicySchema,
    feedbackMode: z.enum(['immediate', 'afterCompletion', 'none']),
    timerSeconds: z.number().int().positive().optional(),
    gamificationEnabled: z.boolean(),
  })
  .superRefine((config, context) => {
    if (
      config.educationContext === 'school' &&
      config.schoolGrade === undefined
    ) {
      context.addIssue({
        code: 'custom',
        path: ['schoolGrade'],
        message: 'School grade is required.',
      });
    }
    if (config.mode === 'battle' && config.templateId !== 'wordBattle') {
      context.addIssue({
        code: 'custom',
        path: ['templateId'],
        message: 'Battle mode requires Word Battle.',
      });
    }
    if (config.interactionMode === 'team' && (config.teams?.length ?? 0) < 2) {
      context.addIssue({
        code: 'custom',
        path: ['teams'],
        message: 'Team play requires at least two teams.',
      });
    }
    if (config.teams && config.teams.length > 4) {
      context.addIssue({
        code: 'custom',
        path: ['teams'],
        message: 'MVP supports up to four teams.',
      });
    }
  });

const taskSchema = z.discriminatedUnion('mechanic', [
  z.object({
    id: z.string(),
    type: z.enum(TASK_TYPES),
    mechanic: z.literal('textInput'),
    vocabularyItemIds: z.array(z.string()),
    prompt: z.string(),
    difficulty: z.number(),
    maxScore: z.number().positive(),
    validationPolicy: validationPolicySchema,
    acceptedAnswers: z.array(z.string()).min(1),
  }),
  z.object({
    id: z.string(),
    type: z.enum(TASK_TYPES),
    mechanic: z.literal('singleChoice'),
    vocabularyItemIds: z.array(z.string()),
    prompt: z.string(),
    difficulty: z.number(),
    maxScore: z.number().positive(),
    validationPolicy: validationPolicySchema,
    choices: z.array(z.object({ id: z.string(), label: z.string() })).min(2),
    correctChoiceIds: z.array(z.string()).min(1),
  }),
  z.object({
    id: z.string(),
    type: z.enum(TASK_TYPES),
    mechanic: z.literal('matching'),
    vocabularyItemIds: z.array(z.string()),
    prompt: z.string(),
    difficulty: z.number(),
    maxScore: z.number().positive(),
    validationPolicy: validationPolicySchema,
    leftItems: z.array(z.object({ id: z.string(), label: z.string() })),
    rightItems: z.array(z.object({ id: z.string(), label: z.string() })),
    correctPairs: z.array(
      z.object({ leftId: z.string(), rightId: z.string() }),
    ),
  }),
]);

export const gameSessionSchema = z.object({
  schemaVersion: z.literal(1),
  id: z.string().min(1),
  accessCode: z.string().min(1),
  createdAt: z.string().datetime(),
  status: z.enum(['draft', 'published', 'archived']),
  configSnapshot: gameConfigSchema,
  templateSnapshot: z.object({
    id: z.enum(['quizSprint', 'wordBattle', 'matchPair']),
    name: z.string(),
    description: z.string(),
    supportedTaskTypes: z.array(z.enum(TASK_TYPES)),
    supportedInteractionModes: z.array(z.enum(['individual', 'pair', 'team'])),
    supportsTeams: z.boolean(),
    supportsTimer: z.boolean(),
    supportsAudio: z.boolean(),
    rewardSystem: z.enum(['none', 'points', 'stars', 'teamScore']),
  }),
  variants: z
    .array(
      z.object({
        id: z.string(),
        number: z.number().int().positive(),
        seed: z.string(),
        tasks: z.array(taskSchema),
        totalDifficulty: z.number(),
        signature: z.string(),
      }),
    )
    .min(1),
  battleState: z.unknown().optional(),
});
