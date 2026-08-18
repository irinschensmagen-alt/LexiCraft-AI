import type { StudentResult } from '../domain/assessment/result.types';
import type {
  GameSession,
  StudentAttempt,
} from '../domain/games/game-session.types';

/** Sprint 1 contract. Deterministic grading is implemented in Sprint 8. */
export interface GradingService {
  grade(session: GameSession, attempt: StudentAttempt): StudentResult;
}
