import type { GradingPolicy } from '../assessment/grading.types';
import type { LessonPurpose, LearningGoal } from '../methodics/methodics.types';
import type {
  CefrLevel,
  EducationContext,
  LanguageCode,
} from '../shared/catalog.types';
import type { TaskType, ValidationPolicy } from '../tasks/task.types';
import type { GameTemplateId } from './game-template.types';

export type GameMode = 'training' | 'assessment' | 'battle';
export type SupportLevel = 'basic' | 'standard' | 'advanced';
export type InteractionMode = 'individual' | 'pair' | 'team';

export interface TeamConfig {
  id: string;
  name: string;
}

export interface GameConfig {
  language: LanguageCode;
  educationContext: EducationContext;
  cefrLevel?: CefrLevel;
  schoolGrade?: number;
  collegeYear?: number;
  universityYear?: number;
  topicId: string;
  subtopic?: string;
  selectedVocabularyIds: string[];
  lessonPurpose: LessonPurpose;
  learningGoals: LearningGoal[];
  taskTypes: TaskType[];
  templateId: GameTemplateId;
  mode: GameMode;
  supportLevel: SupportLevel;
  interactionMode: InteractionMode;
  questionCount: number;
  variantCount: number;
  seed: string;
  teams?: TeamConfig[];
  validationPolicy: ValidationPolicy;
  gradingPolicy: GradingPolicy;
  feedbackMode: 'immediate' | 'afterCompletion' | 'none';
  timerSeconds?: number;
  gamificationEnabled: boolean;
}
