import type { InteractionMode } from './game-config.types';
import type { TaskType } from '../tasks/task.types';

export type GameTemplateId = 'quizSprint' | 'wordBattle' | 'matchPair';

export interface GameTemplate {
  id: GameTemplateId;
  name: string;
  description: string;
  supportedTaskTypes: TaskType[];
  supportedInteractionModes: InteractionMode[];
  supportsTeams: boolean;
  supportsTimer: boolean;
  supportsAudio: boolean;
  rewardSystem: 'none' | 'points' | 'stars' | 'teamScore';
}
