import type { BattleState } from '../../domain/battle/battle.types';
import type { TeamConfig } from '../../domain/games/game-config.types';
import type { TaskResult } from '../../domain/assessment/result.types';

/** Sprint 1 contract. Local battle state transitions are implemented in Sprint 5. */
export interface BattleEngine {
  create(teams: TeamConfig[]): BattleState;
  applyTaskResult(
    state: BattleState,
    teamId: string,
    result: TaskResult,
  ): BattleState;
}
