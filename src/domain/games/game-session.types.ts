import type { AnswerRecord } from '../tasks/answer.types';
import type { Task } from '../tasks/task.types';
import type { BattleState } from '../battle/battle.types';
import type { GameConfig } from './game-config.types';
import type { GameTemplate } from './game-template.types';

export interface GameVariant {
  id: string;
  number: number;
  seed: string;
  tasks: Task[];
  totalDifficulty: number;
  signature: string;
}

export interface GameSession {
  schemaVersion: 1;
  id: string;
  accessCode: string;
  createdAt: string;
  status: 'draft' | 'published' | 'archived';
  configSnapshot: GameConfig;
  templateSnapshot: GameTemplate;
  variants: GameVariant[];
  battleState?: BattleState;
}

export interface StudentAttempt {
  schemaVersion: 1;
  id: string;
  sessionId: string;
  variantId: string;
  participantCode: string;
  displayName?: string;
  startedAt: string;
  completedAt?: string;
  status: 'inProgress' | 'completed';
  answers: AnswerRecord[];
  hintsUsed: number;
}
