export const TASK_TYPES = [
  'ruToDe',
  'deToRu',
  'correctSpelling',
  'match',
] as const;
export type TaskType = (typeof TASK_TYPES)[number];
export type TaskMechanic = 'textInput' | 'singleChoice' | 'matching';

export interface ValidationPolicy {
  caseSensitive: boolean;
  articleRequired: boolean;
  umlautStrict: boolean;
  whitespaceNormalize: boolean;
  punctuationStrict: boolean;
  yoStrict: boolean;
  hyphenStrict: boolean;
}

interface TaskBase {
  id: string;
  type: TaskType;
  vocabularyItemIds: string[];
  prompt: string;
  difficulty: number;
  maxScore: number;
  validationPolicy: ValidationPolicy;
}

export interface TextInputTask extends TaskBase {
  mechanic: 'textInput';
  acceptedAnswers: string[];
}

export interface SingleChoiceTask extends TaskBase {
  mechanic: 'singleChoice';
  choices: Array<{ id: string; label: string }>;
  correctChoiceIds: string[];
}

export interface MatchingTask extends TaskBase {
  mechanic: 'matching';
  leftItems: Array<{ id: string; label: string }>;
  rightItems: Array<{ id: string; label: string }>;
  correctPairs: Array<{ leftId: string; rightId: string }>;
}

export type Task = TextInputTask | SingleChoiceTask | MatchingTask;
