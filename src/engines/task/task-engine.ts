import type { GameConfig } from '../../domain/games/game-config.types';
import type { Task } from '../../domain/tasks/task.types';
import type { VocabularyItem } from '../../domain/vocabulary/vocabulary.types';

export interface TaskBuildContext {
  config: GameConfig;
  vocabulary: VocabularyItem[];
  seed: string;
}

/** Sprint 1 contract. Task builders are implemented in Sprint 3. */
export interface TaskEngine {
  buildTasks(context: TaskBuildContext): Task[];
}
