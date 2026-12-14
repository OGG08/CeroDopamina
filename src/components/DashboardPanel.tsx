import { Flame, ShieldCheck, Skull, Trophy, Zap } from 'lucide-react';
import { LEVELS, WEEKLY_MAX_XP, WEEKLY_TARGET_XP } from '../constants/game';
import { PlayerId, PlayerXpSummary, RoomInfo } from '../types/game';

interface DashboardPanelProps {
  room: RoomInfo;
  weekNumber: number;
  p1Summary: PlayerXpSummary;
  p2Summary: PlayerXpSummary;
  activePlayer: PlayerId;
}

function PlayerCard({
  name,
  playerId,
  summary,
  isCurrentUser,
}: {
  name: string;
  playerId: PlayerId;
  summary: PlayerXpSummary;
  isCurrentUser: boolean;
}) {
  return (
    <div
      className={`rounded-2xl p-4 transition ${
        isCurrentUser ? 'neon-card-strong' : 'neon-card'
      }`}
    >
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded bg-crimson/25 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-neonred">
              J{playerId}
            </span>
            <h3 className="text-lg font-bold text-white">{name}</h3>
            {isCurrentUser && (
              <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                Tú
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-zinc-400">
            Nivel {summary.level.level} –{' '}
            <span className="font-semibold text-neonred">{summary.level.name}</span>
          </p>
        </div>

        <div className="text-right">
          <div className="comic-badge text-3xl leading-none text-white">
            {summary.totalXp}
            <span className="text-sm text-zinc-400"> / {WEEKLY_MAX_XP} XP</span>
          </div>
          <p className="mt-1 text-[11px] text-zinc-400">
            Objetivo 90%: <span className="font-semibold text-zinc-200">{WEEKLY_TARGET_XP} XP</span>
          </p>
        </div>
      </div>

      {/* Progress bar with 90% marker */}
      <div className="relative mb-3 h-3.5 w-full overflow-hidden rounded-full bg-zinc-900 ring-1 ring-zinc-800">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            summary.reachedGoal
              ? 'bg-gradient-to-r from-emerald-500 to-emerald-400'
              : 'bg-gradient-to-r from-crimson to-neonred'
          }`}
          style={{ width: `${summary.progressPercent}%` }}
        />
        {/* 90% threshold marker (51/56 = 91%) */}
        <div
          title="Meta 90% (51 XP)"
          className="absolute inset-y-0 w-0.5 bg-white/80"
          style={{ left: `${Math.round((WEEKLY_TARGET_XP / WEEKLY_MAX_XP) * 100)}%` }}
        />
      </div>

      {/* Breakdown pills: base, streak bonus, penalty */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="inline-flex items-center gap-1 rounded-lg bg-zinc-900/90 px-2.5 py-1 text-zinc-300 ring-1 ring-zinc-800">
          <Zap className="h-3.5 w-3.5 text-neonred" />
          Base: {summary.baseXp} XP ({summary.activeDays}/7 días)
        </span>

        <span
          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 ring-1 ${
            summary.streakBonus > 0
              ? 'bg-amber-500/15 text-amber-300 ring-amber-500/40'
              : 'bg-zinc-900/70 text-zinc-500 ring-zinc-800'
          }`}
        >
          <Flame className="h-3.5 w-3.5" />
          Racha: +{summary.streakBonus} XP
        </span>

        {summary.penaltyXp > 0 && (
          <span className="inline-flex items-center gap-1 rounded-lg bg-red-500/15 px-2.5 py-1 text-red-300 ring-1 ring-red-500/40">
            <Skull className="h-3.5 w-3.5" />
            Penalización: -{summary.penaltyXp} XP
          </span>
        )}
      </div>
    </div>
  );
}

export function DashboardPanel({
  room,
  weekNumber,
  p1Summary,
  p2Summary,
  activePlayer,
}: DashboardPanelProps) {
  const coupleTotal = p1Summary.totalXp + p2Summary.totalXp;
  const coupleMax = WEEKLY_MAX_XP * 2;
  const coupleTarget = WEEKLY_TARGET_XP * 2;
  const couplePercent = Math.min(100, Math.round((coupleTotal / coupleMax) * 100));
  const bothReached = p1Summary.reachedGoal && p2Summary.reachedGoal;

  return (
    <section className="space-y-4">
      {/* Couple summary bar */}
      <div className="neon-card rounded-2xl p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-crimson/20 text-neonred ring-1 ring-neonred/40">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <h2 className="comic-badge text-xl tracking-wide text-white sm:text-2xl">
                PROGRESO EN PAREJA • SEMANA {weekNumber}
              </h2>
              <p className="text-xs text-zinc-400">
                Meta semanal conjunta: {coupleTarget} XP (ambos al 90% = 51 XP c/u)
              </p>
            </div>
          </div>

          <div
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              bothReached
                ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/50'
                : 'bg-crimson/15 text-neonred ring-1 ring-crimson/40'
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            {bothReached
              ? '¡RECOMPENSAS DESBLOQUEADAS!'
              : `${coupleTotal} / ${coupleMax} XP (${couplePercent}%)`}
          </div>
        </div>

        <div className="h-3 w-full overflow-hidden rounded-full bg-zinc-900 ring-1 ring-zinc-800">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              bothReached
                ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                : 'bg-gradient-to-r from-crimson via-neonred to-rose-400'
            }`}
            style={{ width: `${couplePercent}%` }}
          />
        </div>
      </div>

      {/* Individual Player Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <PlayerCard
          name={room.player1_name}
          playerId={1}
          summary={p1Summary}
          isCurrentUser={activePlayer === 1}
        />
        <PlayerCard
          name={room.player2_name}
          playerId={2}
          summary={p2Summary}
          isCurrentUser={activePlayer === 2}
        />
      </div>

      {/* 5 Levels Roadmap */}
      <div className="neon-card rounded-2xl p-4">
        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-zinc-400">
          Sistema de 5 Niveles (Semanal)
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {LEVELS.map((lvl) => {
            const p1Here = p1Summary.level.level === lvl.level;
            const p2Here = p2Summary.level.level === lvl.level;
            const rangeText = lvl.level === 5 ? '56 XP' : `${lvl.minXp}–${lvl.maxXp} XP`;
            return (
              <div
                key={lvl.level}
                className={`rounded-xl border p-2.5 transition ${
                  p1Here || p2Here
                    ? 'border-neonred bg-crimson/15 shadow-neon'
                    : 'border-zinc-800 bg-[#09090B]/70'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-bold text-neonred">
                  <span>LVL {lvl.level}</span>
                  <span className="text-zinc-400">{rangeText}</span>
                </div>
                <p className="mt-0.5 text-sm font-bold text-white">{lvl.name}</p>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {p1Here && (
                    <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      {room.player1_name}
                    </span>
                  )}
                  {p2Here && (
                    <span className="rounded bg-neonred/30 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      {room.player2_name}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
