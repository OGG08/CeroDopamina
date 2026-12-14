import { useState } from 'react';
import { KeyRound, ShieldAlert, UserCheck, Users, Wifi, WifiOff } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';
import { PlayerId, RoomInfo } from '../types/game';

interface HeaderSkylineProps {
  room: RoomInfo;
  activePlayer: PlayerId;
  onSelectPlayer: (player: PlayerId) => void;
  onOpenRoomModal: () => void;
  onSaveNames: (p1: string, p2: string) => Promise<void>;
}

export function HeaderSkyline({
  room,
  activePlayer,
  onSelectPlayer,
  onOpenRoomModal,
  onSaveNames,
}: HeaderSkylineProps) {
  const [editingNames, setEditingNames] = useState(false);
  const [p1Name, setP1Name] = useState(room.player1_name);
  const [p2Name, setP2Name] = useState(room.player2_name);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveNames(p1Name, p2Name);
      setEditingNames(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <header className="relative overflow-hidden border-b border-crimson/40 bg-[#09090B]">
      {/* Silueta sutil de skyline nocturno */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 180"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-32 w-full opacity-25"
      >
        <path
          d="M0,180 L0,130 L35,130 L35,95 L70,95 L70,120 L110,120 L110,60 L155,60 L155,110 L195,110 L195,80 L235,80 L235,140 L275,140 L275,45 L315,45 L315,28 L322,28 L322,45 L355,45 L355,125 L410,125 L410,72 L460,72 L460,115 L505,115 L505,50 L545,50 L545,100 L590,100 L590,34 L635,34 L635,118 L685,118 L685,78 L730,78 L730,132 L780,132 L780,52 L830,52 L830,108 L880,108 L880,68 L930,68 L930,122 L975,122 L975,42 L1025,42 L1025,95 L1075,95 L1075,135 L1120,135 L1120,76 L1165,76 L1165,115 L1200,115 L1200,180 Z"
          fill="#141418"
        />
        <path
          d="M0,180 L0,145 L95,145 L95,108 L145,108 L145,150 L260,150 L260,92 L340,92 L340,148 L480,148 L480,102 L570,102 L570,146 L710,146 L710,96 L810,96 L810,152 L960,152 L960,88 L1050,88 L1050,148 L1200,148 L1200,180 Z"
          fill="#E11D48"
          fillOpacity="0.12"
        />
      </svg>

      <div className="relative mx-auto max-w-6xl px-4 pb-5 pt-5 sm:px-6">
        {/* Top bar: status & room code */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-crimson/40 bg-panel/90 px-3 py-1 text-xs font-medium text-zinc-200">
              {isSupabaseConfigured ? (
                <>
                  <Wifi className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Supabase Sync</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-3.5 w-3.5 text-amber-400" />
                  <span>Modo Local / Demo</span>
                </>
              )}
            </span>
            <button
              type="button"
              onClick={onOpenRoomModal}
              className="inline-flex items-center gap-1.5 rounded-full border border-neonred/60 bg-crimson/15 px-3 py-1 text-xs font-semibold text-white transition hover:bg-crimson/30"
            >
              <KeyRound className="h-3.5 w-3.5 text-neonred" />
              Sala: <span className="font-mono tracking-wider text-neonred">{room.room_code}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setP1Name(room.player1_name);
              setP2Name(room.player2_name);
              setEditingNames((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700/80 bg-panel/90 px-2.5 py-1 text-xs text-zinc-300 transition hover:border-neonred/60 hover:text-white"
          >
            <Users className="h-3.5 w-3.5 text-neonred" />
            <span>{editingNames ? 'Cancelar' : 'Nombres pareja'}</span>
          </button>
        </div>

        {/* Title block */}
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
          <div>
            <div className="mb-1 inline-flex items-center gap-1.5 rounded bg-crimson/20 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.2em] text-neonred ring-1 ring-neonred/40">
              <ShieldAlert className="h-3 w-3" />
              MENOS SCROLL, MÁS VIDA
            </div>
            <h1 className="comic-neon-title text-4xl sm:text-5xl md:text-6xl leading-none">
              DOPAMINA CERO
            </h1>
            <p className="mt-1 text-base italic tracking-wide text-zinc-300 sm:text-lg">
              Reto en pareja
            </p>
          </div>

          {/* Profile selector: Jugador 1 vs Jugador 2 */}
          <div className="w-full md:w-auto">
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Perfil activo ahora
            </p>
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-crimson/40 bg-panel/90 p-1.5 shadow-neon">
              {([1, 2] as PlayerId[]).map((pid) => {
                const isActive = activePlayer === pid;
                const name = pid === 1 ? room.player1_name : room.player2_name;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => onSelectPlayer(pid)}
                    className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                      isActive
                        ? 'bg-gradient-to-r from-crimson to-neonred text-white shadow-neon-strong'
                        : 'text-zinc-400 hover:bg-zinc-800/70 hover:text-zinc-100'
                    }`}
                  >
                    <UserCheck className="h-4 w-4 shrink-0" />
                    <span className="truncate">{name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Inline player name editor */}
        {editingNames && (
          <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-neonred/50 bg-panel/95 p-3 sm:grid-cols-3">
            <input
              type="text"
              value={p1Name}
              onChange={(e) => setP1Name(e.target.value)}
              placeholder="Nombre Jugador 1"
              className="rounded-lg border border-zinc-700 bg-[#09090B] px-3 py-2 text-sm text-white focus:border-neonred focus:outline-none"
            />
            <input
              type="text"
              value={p2Name}
              onChange={(e) => setP2Name(e.target.value)}
              placeholder="Nombre Jugador 2"
              className="rounded-lg border border-zinc-700 bg-[#09090B] px-3 py-2 text-sm text-white focus:border-neonred focus:outline-none"
            />
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="rounded-lg bg-crimson px-4 py-2 text-sm font-bold text-white transition hover:bg-neonred disabled:opacity-50"
            >
              {saving ? 'Guardando...' : 'Guardar nombres'}
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
