import {
  LEVELS,
  PENALTY_XP,
  STREAK_BONUS_XP,
  WEEKLY_MAX_XP,
  WEEKLY_TARGET_XP,
} from '../constants/game';
import { LevelDefinition, MissionProof, PlayerId, PlayerXpSummary } from '../types/game';

export function getLevelForXp(xp: number): LevelDefinition {
  const clamped = Math.max(0, xp);
  const found = LEVELS.find((lvl) => clamped >= lvl.minXp && clamped <= lvl.maxXp);
  return found ?? LEVELS[LEVELS.length - 1];
}

export function calculatePlayerXp(
  proofs: MissionProof[],
  playerId: PlayerId,
  weekNumber: number
): PlayerXpSummary {
  const playerProofs = proofs.filter(
    (p) => p.player_id === playerId && p.week_number === weekNumber
  );

  const validOrPending = playerProofs.filter((p) => p.status !== 'reported');
  const reportedCount = playerProofs.filter((p) => p.status === 'reported').length;

  const baseXp = validOrPending.reduce((acc, p) => acc + p.xp_value, 0);

  const daysCompleted = new Set(validOrPending.map((p) => p.day_index));
  const activeDays = daysCompleted.size;

  // Bonus de racha (+5 XP) si cumple los 7 días de la semana y no tiene pruebas reportadas
  const streakBonus = activeDays === 7 && reportedCount === 0 ? STREAK_BONUS_XP : 0;
  const penaltyXp = reportedCount * PENALTY_XP;

  const totalXp = Math.max(0, baseXp + streakBonus - penaltyXp);
  const level = getLevelForXp(totalXp);
  const reachedGoal = totalXp >= WEEKLY_TARGET_XP;
  const progressPercent = Math.min(100, Math.round((totalXp / WEEKLY_MAX_XP) * 100));

  return {
    baseXp,
    streakBonus,
    penaltyXp,
    totalXp,
    activeDays,
    reportedCount,
    level,
    reachedGoal,
    progressPercent,
  };
}
