import type { GameConfig } from '../../domain/games/game-config.types';
import type { GameVariant } from '../../domain/games/game-session.types';
import type { VocabularyItem } from '../../domain/vocabulary/vocabulary.types';

export interface VariantGenerationContext {
  config: GameConfig;
  vocabulary: VocabularyItem[];
}

/** Sprint 1 contract. Seeded balancing is implemented in Sprint 7. */
export interface VariantEngine {
  generateVariants(context: VariantGenerationContext): GameVariant[];
}
