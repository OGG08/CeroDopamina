import {
  AlertTriangle,
  BookOpen,
  Calendar,
  Check,
  Clock,
  Dumbbell,
  Heart,
  Moon,
  Plus,
  Smartphone,
  Utensils,
} from 'lucide-react';
import {
  DAILY_MAX_XP,
  DAYS_OF_WEEK,
  MISSIONS,
  WEEKLY_MAX_XP,
} from '../constants/game';
import { MissionDefinition, MissionId, MissionProof, PlayerId, RoomInfo } from '../types/game';

interface WeeklyMatrixProps {
  room: RoomInfo;
  weekNumber: number;
  totalWeeks: number;
  onSelectWeek: (week: number) => void;
  onAddWeek: () => void;
  activePlayer: PlayerId;
  proofs: MissionProof[];
  onCellClick: (mission: MissionDefinition, dayIndex: number, existing?: MissionProof) => void;
}

function MissionIcon({ id }: { id: MissionId }) {
  const cls = 'h-4 w-4 text-neonred shrink-0';
  switch (id) {
    case 'digital':
      return <Smartphone className={cls} />;
    case 'food':
      return <Utensils className={cls} />;
    case 'movement':
      return <Dumbbell className={cls} />;
    case 'growth':
      return <BookOpen className={cls} />;
    case 'couple':
      return <Heart className={cls} />;
    case 'reflection':
      return <Moon className={cls} />;
  }
}

export function WeeklyMatrix({
  room,
  weekNumber,
  totalWeeks,
  onSelectWeek,
  onAddWeek,
  activePlayer,
  proofs,
  onCellClick,
}: WeeklyMatrixProps) {
  const activePlayerName = activePlayer === 1 ? room.player1_name : room.player2_name;

  const findProof = (missionId: MissionId, dayIndex: number, playerId: PlayerId) =>
    proofs.find(
      (p) =>
        p.mission_id === missionId &&
        p.day_index === dayIndex &&
        p.player_id === playerId &&
        p.week_number === weekNumber
    );

  const getDailyXp = (dayIndex: number) =>
    proofs
      .filter(
        (p) =>
          p.week_number === weekNumber &&
          p.day_index === dayIndex &&
          p.player_id === activePlayer &&
          p.status !== 'reported'
      )
      .reduce((sum, p) => sum + p.xp_value, 0);

  return (
    <section className="neon-card rounded-2xl p-4 sm:p-5">
      {/* Header & Week selector */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-neonred" />
            <h2 className="comic-badge text-2xl text-white">MATRIZ SEMANAL (LUN–DOM)</h2>
          </div>
          <p className="text-xs text-zinc-400">
            Pulsa cualquier casilla de{' '}
            <span className="font-semibold text-white">{activePlayerName}</span> para subir su
            prueba • Máx: {DAILY_MAX_XP} XP/día ({WEEKLY_MAX_XP} XP/sem)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {Array.from({ length: totalWeeks }, (_, i) => i + 1).map((wk) => (
            <button
              key={wk}
              type="button"
              onClick={() => onSelectWeek(wk)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                weekNumber === wk
                  ? 'bg-gradient-to-r from-crimson to-neonred text-white shadow-neon'
                  : 'border border-zinc-700 bg-[#09090B] text-zinc-400 hover:border-crimson/50 hover:text-white'
              }`}
            >
              Sem {wk}
            </button>
          ))}
          <button
            type="button"
            onClick={onAddWeek}
            title="Añadir nueva semana"
            className="inline-flex items-center gap-1 rounded-lg border border-dashed border-crimson/50 bg-crimson/10 px-2.5 py-1.5 text-xs font-semibold text-neonred hover:bg-crimson/20"
          >
            <Plus className="h-3.5 w-3.5" />
            Semana
          </button>
        </div>
      </div>

      {/* Responsive table */}
      <div className="overflow-x-auto pb-1">
        <table className="w-full min-w-[640px] border-separate border-spacing-1.5">
          <thead>
            <tr>
              <th className="w-56 px-2 py-1.5 text-left text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Misión diaria
              </th>
              {DAYS_OF_WEEK.map((day) => (
                <th
                  key={day}
                  className="px-1 py-1.5 text-center text-[11px] font-bold uppercase tracking-wider text-zinc-300"
                >
                  {day}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {MISSIONS.map((mission) => (
              <tr key={mission.id}>
                <td className="rounded-xl border border-zinc-800/90 bg-[#09090B]/90 px-3 py-2.5">
                  <div className="flex items-start gap-2">
                    <div className="mt-0.5">
                      <MissionIcon id={mission.id} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-white sm:text-sm">
                          {mission.title}
                        </span>
                        <span className="shrink-0 rounded bg-crimson/20 px-1.5 py-0.5 text-[10px] font-bold text-neonred">
                          +{mission.xp} XP
                        </span>
                      </div>
                      <p className="text-[11px] leading-snug text-zinc-400">
                        {mission.shortTitle}
                      </p>
                    </div>
                  </div>
                </td>

                {DAYS_OF_WEEK.map((_, dayIndex) => {
                  const myProof = findProof(mission.id, dayIndex, activePlayer);
                  const partnerId: PlayerId = activePlayer === 1 ? 2 : 1;
                  const partnerProof = findProof(mission.id, dayIndex, partnerId);

                  let cellStyle =
                    'border-zinc-800 bg-[#09090B]/70 text-zinc-500 hover:border-neonred/60 hover:bg-crimson/10';
                  let icon = <Plus className="h-4 w-4 opacity-50" />;

                  if (myProof?.status === 'validated') {
                    cellStyle =
                      'border-emerald-500/70 bg-emerald-500/15 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.2)]';
                    icon = <Check className="h-4 w-4 stroke-[2.5]" />;
                  } else if (myProof?.status === 'pending') {
                    cellStyle =
                      'border-amber-400/70 bg-amber-500/15 text-amber-300';
                    icon = <Clock className="h-4 w-4" />;
                  } else if (myProof?.status === 'reported') {
                    cellStyle =
                      'border-red-500/80 bg-red-500/20 text-red-300';
                    icon = <AlertTriangle className="h-4 w-4" />;
                  }

                  return (
                    <td key={dayIndex} className="text-center">
                      <button
                        type="button"
                        onClick={() => onCellClick(mission, dayIndex, myProof)}
                        className={`relative flex h-12 w-full flex-col items-center justify-center rounded-xl border transition ${cellStyle}`}
                        title={`${mission.title} (${DAYS_OF_WEEK[dayIndex]})`}
                      >
                        {icon}
                        {/* Indicador sutil de si la pareja también completó esta casilla */}
                        {partnerProof && partnerProof.status !== 'reported' && (
                          <span
                            title="Tu pareja también subió prueba"
                            className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-neonred ring-2 ring-[#09090B]"
                          />
                        )}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}

            {/* Daily XP totals row */}
            <tr>
              <td className="px-3 py-2 text-xs font-bold uppercase tracking-wider text-zinc-400">
                Total diario ({activePlayerName})
              </td>
              {DAYS_OF_WEEK.map((_, dayIndex) => {
                const dayXp = getDailyXp(dayIndex);
                return (
                  <td key={dayIndex} className="py-1.5 text-center">
                    <span
                      className={`inline-block rounded-lg px-2 py-1 font-mono text-xs font-bold ${
                        dayXp >= DAILY_MAX_XP
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : dayXp > 0
                            ? 'bg-crimson/20 text-white'
                            : 'text-zinc-500'
                      }`}
                    >
                      {dayXp}/{DAILY_MAX_XP}
                    </span>
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-zinc-800/80 pt-3 text-[11px] text-zinc-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> Validada
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Pendiente de validar
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-red-500" /> Reportada (-5 XP)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-neonred" /> Punto arriba = pareja completada
        </span>
      </div>
    </section>
  );
}
