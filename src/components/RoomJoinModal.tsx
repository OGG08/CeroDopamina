import { useState } from 'react';
import { KeyRound, Sparkles, X } from 'lucide-react';
import { PlayerId } from '../types/game';

interface RoomJoinModalProps {
  currentRoomCode: string;
  currentPlayer: PlayerId;
  onJoin: (roomCode: string, player: PlayerId) => Promise<void>;
  onClose: () => void;
}

export function RoomJoinModal({
  currentRoomCode,
  currentPlayer,
  onJoin,
  onClose,
}: RoomJoinModalProps) {
  const [code, setCode] = useState(currentRoomCode);
  const [player, setPlayer] = useState<PlayerId>(currentPlayer);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (cleaned.length < 3) {
      setError('Introduce un código de sala de al menos 3 caracteres.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await onJoin(cleaned, player);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al conectar con la sala.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="neon-card-strong relative w-full max-w-md rounded-2xl p-6">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-crimson/20 text-neonred ring-1 ring-neonred/50">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h2 className="comic-badge text-2xl text-white">SALA COMPARTIDA</h2>
            <p className="text-xs text-zinc-400">
              Usad el mismo código en ambos móviles para sincronizar el reto
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Código de sala
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="EJ: SPIDER-01"
              className="w-full rounded-xl border border-crimson/50 bg-[#09090B] px-4 py-3 font-mono text-base font-bold tracking-widest text-white focus:border-neonred focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setCode('SPIDER-01')}
              className="mt-1.5 inline-flex items-center gap-1 text-xs text-neonred hover:underline"
            >
              <Sparkles className="h-3 w-3" />
              Usar sala demo (SPIDER-01)
            </button>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-300">
              ¿Quién eres?
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {([1, 2] as PlayerId[]).map((pid) => (
                <button
                  key={pid}
                  type="button"
                  onClick={() => setPlayer(pid)}
                  className={`rounded-xl border px-4 py-3 text-sm font-bold transition ${
                    player === pid
                      ? 'border-neonred bg-crimson/25 text-white shadow-neon'
                      : 'border-zinc-700 bg-[#09090B] text-zinc-400 hover:border-zinc-500'
                  }`}
                >
                  Jugador {pid}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-crimson to-neonred py-3 text-sm font-bold uppercase tracking-wider text-white shadow-neon-strong transition hover:brightness-110 disabled:opacity-50"
          >
            {loading ? 'Entrando...' : 'Entrar a la sala'}
          </button>
        </form>
      </div>
    </div>
  );
}
