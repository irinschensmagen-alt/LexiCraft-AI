import type {
  GameMode,
  InteractionMode,
  SupportLevel,
} from '../games/game-config.types';
import type { TaskType } from '../tasks/task.types';

export type LessonPurpose =
  | 'warmUp'
  | 'introduction'
  | 'primaryPractice'
  | 'practice'
  | 'consolidation'
  | 'assessment'
  | 'revision'
  | 'reflection';

export type LearningGoal =
  | 'recognition'
  | 'recall'
  | 'spelling'
  | 'translation'
  | 'contextualUse'
  | 'grammarAccuracy'
  | 'production'
  | 'listeningRecognition'
  | 'orthographicAccuracy'
  | 'lexicalChoice';

export interface MethodicalPreset {
  id: string;
  name: string;
  lessonPurpose: LessonPurpose;
  learningGoals: LearningGoal[];
  recommendedTaskTypes: TaskType[];
  mode: GameMode;
  supportLevel: SupportLevel;
  interactionMode: InteractionMode;
  questionCount: number;
  feedbackMode: 'immediate' | 'afterCompletion' | 'none';
  rationale: string;
}
