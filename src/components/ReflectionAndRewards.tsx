import { useEffect, useState } from 'react';
import {
  Check,
  Gift,
  Lock,
  MessageSquareHeart,
  Plus,
  Save,
  Sparkles,
  Unlock,
} from 'lucide-react';
import { RewardItem, WeeklyReflection } from '../types/game';

interface ReflectionAndRewardsProps {
  weekNumber: number;
  reflection: WeeklyReflection;
  rewards: RewardItem[];
  bothReachedGoal: boolean;
  onSaveReflection: (data: WeeklyReflection) => Promise<void>;
  onAddReward: (title: string, description: string) => Promise<void>;
  onToggleReward: (rewardId: string, currentlyClaimed: boolean) => Promise<void>;
}

export function ReflectionAndRewards({
  weekNumber,
  reflection,
  rewards,
  bothReachedGoal,
  onSaveReflection,
  onAddReward,
  onToggleReward,
}: ReflectionAndRewardsProps) {
  const [form, setForm] = useState<WeeklyReflection>(reflection);
  const [savingRefl, setSavingRefl] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [addingReward, setAddingReward] = useState(false);

  useEffect(() => {
    setForm(reflection);
  }, [reflection]);

  const handleSaveReflection = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingRefl(true);
    setSavedBanner(false);
    try {
      await onSaveReflection(form);
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 2500);
    } finally {
      setSavingRefl(false);
    }
  };

  const handleCreateReward = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setAddingReward(true);
    try {
      await onAddReward(newTitle, newDesc);
      setNewTitle('');
      setNewDesc('');
    } finally {
      setAddingReward(false);
    }
  };

  return (
    <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Shared Weekly Reflection (5 questions) */}
      <div className="neon-card rounded-2xl p-4 sm:p-5">
        <div className="mb-4 flex items-center gap-2">
          <MessageSquareHeart className="h-5 w-5 text-neonred" />
          <div>
            <h2 className="comic-badge text-2xl text-white">
              REFLEXIÓN SEMANAL • SEM {weekNumber}
            </h2>
            <p className="text-xs text-zinc-400">
              Formulario compartido en pareja al cerrar la semana
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveReflection} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-200">
              1. ¿Qué ha ido bien esta semana?
            </label>
            <textarea
              rows={2}
              value={form.went_well}
              onChange={(e) => setForm({ ...form, went_well: e.target.value })}
              placeholder="Logros, momentos sin móvil, buenas charlas..."
              className="w-full rounded-xl border border-zinc-700 bg-[#09090B] px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-neonred focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-200">
              2. ¿Qué hemos mejorado?
            </label>
            <textarea
              rows={2}
              value={form.improved}
              onChange={(e) => setForm({ ...form, improved: e.target.value })}
              placeholder="Menos tiempo de pantalla, mejor descanso, más enfoque..."
              className="w-full rounded-xl border border-zinc-700 bg-[#09090B] px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-neonred focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-200">
              3. ¿Qué nos ha costado más?
            </label>
            <textarea
              rows={2}
              value={form.hardest}
              onChange={(e) => setForm({ ...form, hardest: e.target.value })}
              placeholder="Tentaciones, horarios difíciles, aburrimiento..."
              className="w-full rounded-xl border border-zinc-700 bg-[#09090B] px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-neonred focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-200">
              4. ¿Cómo nos hemos sentido? ({form.mood_score}/10)
            </label>
            <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setForm({ ...form, mood_score: num })}
                  className={`rounded-lg py-2 font-mono text-xs font-bold transition ${
                    form.mood_score === num
                      ? 'bg-gradient-to-r from-crimson to-neonred text-white shadow-neon'
                      : 'border border-zinc-800 bg-[#09090B] text-zinc-400 hover:border-crimson/50 hover:text-white'
                  }`}
                >
                  {num}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-200">
              5. ¿Qué queremos mejorar?
            </label>
            <textarea
              rows={2}
              value={form.next_goal}
              onChange={(e) => setForm({ ...form, next_goal: e.target.value })}
              placeholder="Plan concreto para la próxima semana..."
              className="w-full rounded-xl border border-zinc-700 bg-[#09090B] px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-neonred focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={savingRefl}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-crimson to-neonred py-3 text-sm font-bold uppercase tracking-wider text-white shadow-neon transition hover:brightness-110 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {savingRefl
              ? 'Guardando...'
              : savedBanner
                ? '¡Reflexión guardada!'
                : 'Guardar reflexión compartida'}
          </button>
        </form>
      </div>

      {/* Rewards Panel */}
      <div
        className={`rounded-2xl p-4 sm:p-5 ${
          bothReachedGoal ? 'neon-card-strong' : 'neon-card'
        }`}
      >
        <div className="mb-4 flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <Gift className="h-5 w-5 text-neonred" />
            <div>
              <h2 className="comic-badge text-2xl text-white">PANEL DE RECOMPENSAS</h2>
              <p className="text-xs text-zinc-400">
                Se desbloquea cuando ambos superáis el 90% (51 XP)
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
              bothReachedGoal
                ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/50'
                : 'bg-zinc-800 text-zinc-400'
            }`}
          >
            {bothReachedGoal ? (
              <>
                <Unlock className="h-3.5 w-3.5" /> Desbloqueado
              </>
            ) : (
              <>
                <Lock className="h-3.5 w-3.5" /> Bloqueado
              </>
            )}
          </span>
        </div>

        <div className="space-y-2.5">
          {rewards.map((reward) => {
            const isClaimed = reward.claimed_week != null;
            return (
              <div
                key={reward.id}
                className={`flex items-center justify-between gap-3 rounded-xl border p-3 transition ${
                  bothReachedGoal
                    ? isClaimed
                      ? 'border-emerald-500/60 bg-emerald-500/10'
                      : 'border-crimson/50 bg-[#09090B]/90'
                    : 'border-zinc-800/80 bg-[#09090B]/50 opacity-65'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 shrink-0 text-neonred" />
                    <h4 className="truncate text-sm font-bold text-white">
                      {reward.title}
                    </h4>
                    {reward.is_custom && (
                      <span className="rounded bg-crimson/20 px-1.5 py-0.5 text-[10px] font-semibold text-neonred">
                        Personalizada
                      </span>
                    )}
                  </div>
                  {reward.description && (
                    <p className="mt-0.5 text-xs text-zinc-400">{reward.description}</p>
                  )}
                  {isClaimed && (
                    <p className="mt-1 text-[11px] font-semibold text-emerald-300">
                      Canjeada en Semana {reward.claimed_week}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  disabled={!bothReachedGoal}
                  onClick={() => onToggleReward(reward.id, isClaimed)}
                  className={`shrink-0 rounded-lg px-3 py-2 text-xs font-bold transition ${
                    !bothReachedGoal
                      ? 'cursor-not-allowed bg-zinc-800 text-zinc-500'
                      : isClaimed
                        ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40 hover:bg-emerald-500/30'
                        : 'bg-crimson text-white shadow-neon hover:bg-neonred'
                  }`}
                >
                  {isClaimed ? (
                    <span className="inline-flex items-center gap-1">
                      <Check className="h-3.5 w-3.5" /> Lista
                    </span>
                  ) : (
                    'Canjear'
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* Add custom reward */}
        <form
          onSubmit={handleCreateReward}
          className="mt-4 space-y-2.5 rounded-xl border border-dashed border-crimson/40 bg-[#09090B]/70 p-3"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-300">
            Añadir recompensa personalizada
          </p>
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Ej: Noche de cine + pizza casera"
            className="w-full rounded-lg border border-zinc-700 bg-[#09090B] px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-neonred focus:outline-none"
          />
          <input
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Detalles opcionales..."
            className="w-full rounded-lg border border-zinc-700 bg-[#09090B] px-3 py-2 text-xs text-white placeholder-zinc-500 focus:border-neonred focus:outline-none"
          />
          <button
            type="submit"
            disabled={addingReward || !newTitle.trim()}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-neonred/60 bg-crimson/20 py-2 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-crimson/35 disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
            {addingReward ? 'Añadiendo...' : 'Añadir recompensa'}
          </button>
        </form>
      </div>
    </section>
  );
}
