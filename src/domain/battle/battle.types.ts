export interface BattleTeamState {
  id: string;
  name: string;
  score: number;
  stars: number;
}

export interface BattleEvent {
  id: string;
  createdAt: string;
  teamId: string;
  participantCode?: string;
  taskId: string;
  scoreDelta: number;
}

export interface BattleState {
  currentRound: number;
  currentTeamIndex: number;
  status: 'ready' | 'running' | 'completed';
  teams: BattleTeamState[];
  events: BattleEvent[];
}
