export type PlayerId = 1 | 2;

export type MissionId =
  | 'digital'
  | 'food'
  | 'movement'
  | 'growth'
  | 'couple'
  | 'reflection';

export type ProofStatus = 'pending' | 'validated' | 'reported';

export interface MissionDefinition {
  id: MissionId;
  title: string;
  shortTitle: string;
  requirement: string;
  xp: 1 | 2;
  icon: string;
}

export interface LevelDefinition {
  level: number;
  name: string;
  minXp: number;
  maxXp: number;
  tagline: string;
}

export interface RoomInfo {
  room_code: string;
  player1_name: string;
  player2_name: string;
}

export interface MissionProof {
  id: string;
  room_code: string;
  week_number: number;
  day_index: number; // 0 = LUN .. 6 = DOM
  mission_id: MissionId;
  player_id: PlayerId;
  xp_value: number;
  image_url: string;
  comment: string;
  status: ProofStatus;
  validated_by?: PlayerId | null;
  created_at: string;
}

export interface WeeklyReflection {
  id?: string;
  room_code: string;
  week_number: number;
  went_well: string;
  improved: string;
  hardest: string;
  mood_score: number;
  next_goal: string;
  updated_by?: PlayerId | null;
  updated_at?: string;
}

export interface RewardItem {
  id: string;
  room_code: string;
  title: string;
  description: string;
  is_custom: boolean;
  claimed_week?: number | null;
  created_at?: string;
}

export interface PlayerXpSummary {
  baseXp: number;
  streakBonus: number;
  penaltyXp: number;
  totalXp: number;
  activeDays: number;
  reportedCount: number;
  level: LevelDefinition;
  reachedGoal: boolean;
  progressPercent: number;
}
