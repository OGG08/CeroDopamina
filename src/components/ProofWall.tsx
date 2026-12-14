import { useState } from 'react';
import {
  AlertOctagon,
  Camera,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { DAYS_OF_WEEK, GAME_RULES, MISSIONS } from '../constants/game';
import { MissionProof, PlayerId, ProofStatus, RoomInfo } from '../types/game';

interface ProofWallProps {
  room: RoomInfo;
  activePlayer: PlayerId;
  proofs: MissionProof[];
  onValidate: (proofId: string, status: ProofStatus) => Promise<void>;
}

export function ProofWall({
  room,
  activePlayer,
  proofs,
  onValidate,
}: ProofWallProps) {
  const [filter, setFilter] = useState<'all' | 'pending' | 'partner'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = proofs.filter((p) => {
    if (filter === 'pending') return p.status === 'pending';
    if (filter === 'partner') return p.player_id !== activePlayer;
    return true;
  });

  const handleAction = async (proofId: string, status: ProofStatus) => {
    setBusyId(proofId);
    try {
      await onValidate(proofId, status);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="space-y-4">
      {/* Rules banner */}
      <div className="neon-card rounded-2xl p-4">
        <div className="mb-2 flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-neonred" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-neonred">
            Reglas de validación mutua
          </h3>
        </div>
        <ul className="grid grid-cols-1 gap-1.5 text-xs text-zinc-300 sm:grid-cols-2">
          {GAME_RULES.map((rule) => (
            <li key={rule} className="flex items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-neonred" />
              <span>{rule}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Proof gallery */}
      <div className="neon-card rounded-2xl p-4 sm:p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Camera className="h-5 w-5 text-neonred" />
            <h2 className="comic-badge text-2xl text-white">MURO DE PRUEBAS</h2>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'Todas' },
                { id: 'pending', label: 'Por validar' },
                { id: 'partner', label: 'De tu pareja' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  filter === tab.id
                    ? 'bg-crimson text-white shadow-neon'
                    : 'border border-zinc-700 bg-[#09090B] text-zinc-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 bg-[#09090B]/60 p-8 text-center">
            <Camera className="mx-auto mb-2 h-8 w-8 text-zinc-600" />
            <p className="text-sm font-medium text-zinc-400">
              Aún no hay pruebas en esta vista.
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Pulsa cualquier casilla de la Matriz Semanal para subir tu primera captura o foto.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((proof) => {
              const mission = MISSIONS.find((m) => m.id === proof.mission_id);
              const ownerName =
                proof.player_id === 1 ? room.player1_name : room.player2_name;
              const isPartnerProof = proof.player_id !== activePlayer;
              const isBusy = busyId === proof.id;

              return (
                <article
                  key={proof.id}
                  className="flex flex-col overflow-hidden rounded-xl border border-zinc-800 bg-[#09090B]/90 transition hover:border-crimson/60"
                >
                  <div className="relative aspect-video w-full overflow-hidden bg-zinc-950">
                    <img
                      src={proof.image_url}
                      alt={mission?.title ?? 'Prueba'}
                      className="h-full w-full object-cover"
                    />
                    <span
                      className={`absolute right-2 top-2 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        proof.status === 'validated'
                          ? 'bg-emerald-500/90 text-white'
                          : proof.status === 'reported'
                            ? 'bg-red-600/95 text-white'
                            : 'bg-amber-500/90 text-black'
                      }`}
                    >
                      {proof.status === 'validated'
                        ? 'Validada'
                        : proof.status === 'reported'
                          ? 'Reportada (-5 XP)'
                          : 'Pendiente'}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-3.5">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-neonred">{ownerName}</span>
                        <span className="text-zinc-400">
                          {DAYS_OF_WEEK[proof.day_index]} • +{proof.xp_value} XP
                        </span>
                      </div>
                      <h4 className="mt-0.5 text-sm font-bold text-white">
                        {mission?.title ?? proof.mission_id}
                      </h4>
                      {proof.comment && (
                        <p className="mt-1.5 rounded-lg bg-zinc-900/90 px-2.5 py-1.5 text-xs text-zinc-300">
                          “{proof.comment}”
                        </p>
                      )}
                    </div>

                    <div className="mt-3 flex gap-2 border-t border-zinc-800/80 pt-3">
                      {isPartnerProof ? (
                        <>
                          <button
                            type="button"
                            disabled={isBusy || proof.status === 'validated'}
                            onClick={() => handleAction(proof.id, 'validated')}
                            className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-600/20 py-2 text-xs font-bold text-emerald-300 ring-1 ring-emerald-500/40 transition hover:bg-emerald-600/35 disabled:opacity-40"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Validar prueba
                          </button>
                          <button
                            type="button"
                            disabled={isBusy || proof.status === 'reported'}
                            onClick={() => handleAction(proof.id, 'reported')}
                            className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-red-600/20 py-2 text-xs font-bold text-red-300 ring-1 ring-red-500/40 transition hover:bg-red-600/35 disabled:opacity-40"
                          >
                            <AlertOctagon className="h-3.5 w-3.5" />
                            Reportar (-5 XP)
                          </button>
                        </>
                      ) : (
                        <div className="flex w-full items-center justify-center gap-1.5 py-1 text-[11px] text-zinc-500">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>Tu pareja valida esta prueba</span>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
