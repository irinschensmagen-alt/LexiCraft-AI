import type { GameConfig } from '../domain/games/game-config.types';
import type { GameSession } from '../domain/games/game-session.types';

/** Sprint 1 contract. The implementation belongs to Sprint 3. */
export interface GameGenerator {
  generate(config: GameConfig): Promise<GameSession>;
}
