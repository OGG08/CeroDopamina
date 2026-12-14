import { useCallback, useEffect, useMemo, useState } from 'react';
import { Camera, Grid3X3, MessageSquareHeart, Trophy } from 'lucide-react';
import { DashboardPanel } from './components/DashboardPanel';
import { HeaderSkyline } from './components/HeaderSkyline';
import { ProofModal } from './components/ProofModal';
import { ProofWall } from './components/ProofWall';
import { ReflectionAndRewards } from './components/ReflectionAndRewards';
import { RoomJoinModal } from './components/RoomJoinModal';
import { WeeklyMatrix } from './components/WeeklyMatrix';
import {
  addCustomReward,
  ensureRoom,
  fetchRoomData,
  saveWeeklyReflection,
  submitMissionProof,
  toggleClaimReward,
  updatePlayerNames,
  updateProofStatus,
  uploadProofImage,
} from './lib/dataService';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import { calculatePlayerXp } from './lib/xp';
import {
  MissionDefinition,
  MissionProof,
  PlayerId,
  ProofStatus,
  RewardItem,
  RoomInfo,
  WeeklyReflection,
} from './types/game';

type ActiveTab = 'matrix' | 'proofs' | 'reflection';

const ROOM_CODE_KEY = 'dopamina_cero_room_code';
const PLAYER_ID_KEY = 'dopamina_cero_player_id';

export default function App() {
  const [roomCode, setRoomCode] = useState<string>(
    () => localStorage.getItem(ROOM_CODE_KEY) || 'SPIDER-01'
  );
  const [activePlayer, setActivePlayer] = useState<PlayerId>(() => {
    const saved = localStorage.getItem(PLAYER_ID_KEY);
    return saved === '2' ? 2 : 1;
  });

  const [weekNumber, setWeekNumber] = useState<number>(1);
  const [totalWeeks, setTotalWeeks] = useState<number>(4);
  const [activeTab, setActiveTab] = useState<ActiveTab>('matrix');

  const [room, setRoom] = useState<RoomInfo>({
    room_code: roomCode,
    player1_name: 'Jugador 1',
    player2_name: 'Jugador 2',
  });
  const [proofs, setProofs] = useState<MissionProof[]>([]);
  const [reflection, setReflection] = useState<WeeklyReflection>({
    room_code: roomCode,
    week_number: 1,
    went_well: '',
    improved: '',
    hardest: '',
    mood_score: 7,
    next_goal: '',
  });
  const [rewards, setRewards] = useState<RewardItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const [showRoomModal, setShowRoomModal] = useState<boolean>(false);
  const [modalTarget, setModalTarget] = useState<{
    mission: MissionDefinition;
    dayIndex: number;
    existing?: MissionProof;
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const data = await fetchRoomData(roomCode, weekNumber);
      setRoom(data.room);
      setProofs(data.proofs);
      setReflection(data.reflection);
      setRewards(data.rewards);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudieron cargar los datos de la sala.'
      );
    } finally {
      setLoading(false);
    }
  }, [roomCode, weekNumber]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Sincronización en tiempo real cuando Supabase está configurado
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    const channel = supabase
      .channel(`room-${roomCode}-w${weekNumber}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'mission_proofs', filter: `room_code=eq.${roomCode}` },
        () => {
          loadData();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'weekly_reflections', filter: `room_code=eq.${roomCode}` },
        () => {
          loadData();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'rewards', filter: `room_code=eq.${roomCode}` },
        () => {
          loadData();
        }
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  }, [roomCode, weekNumber, loadData]);

  const handleSelectPlayer = (player: PlayerId) => {
    setActivePlayer(player);
    localStorage.setItem(PLAYER_ID_KEY, String(player));
  };

  const handleJoinRoom = async (newCode: string, player: PlayerId) => {
    const joined = await ensureRoom(newCode);
    setRoomCode(joined.room_code);
    localStorage.setItem(ROOM_CODE_KEY, joined.room_code);
    handleSelectPlayer(player);
  };

  const handleSaveNames = async (p1: string, p2: string) => {
    const updated = await updatePlayerNames(roomCode, p1, p2);
    setRoom(updated);
  };

  const handleSubmitProof = async (
    file: File | null,
    existingUrl: string | null,
    comment: string
  ) => {
    if (!modalTarget) return;
    let imageUrl = existingUrl ?? '';
    if (file) {
      imageUrl = await uploadProofImage(roomCode, weekNumber, activePlayer, file);
    }
    const saved = await submitMissionProof({
      roomCode,
      weekNumber,
      dayIndex: modalTarget.dayIndex,
      missionId: modalTarget.mission.id,
      playerId: activePlayer,
      xpValue: modalTarget.mission.xp,
      imageUrl,
      comment,
    });

    setProofs((prev) => {
      const idx = prev.findIndex((p) => p.id === saved.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = saved;
        return next;
      }
      return [saved, ...prev];
    });
  };

  const handleValidateProof = async (proofId: string, status: ProofStatus) => {
    const updated = await updateProofStatus(roomCode, proofId, status, activePlayer);
    setProofs((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleSaveReflection = async (data: WeeklyReflection) => {
    const saved = await saveWeeklyReflection(data, activePlayer);
    setReflection(saved);
  };

  const handleAddReward = async (title: string, description: string) => {
    const created = await addCustomReward(roomCode, title, description);
    setRewards((prev) => [...prev, created]);
  };

  const handleToggleReward = async (rewardId: string, currentlyClaimed: boolean) => {
    const updated = await toggleClaimReward(roomCode, rewardId, weekNumber, currentlyClaimed);
    setRewards((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
  };

  const p1Summary = useMemo(
    () => calculatePlayerXp(proofs, 1, weekNumber),
    [proofs, weekNumber]
  );
  const p2Summary = useMemo(
    () => calculatePlayerXp(proofs, 2, weekNumber),
    [proofs, weekNumber]
  );
  const bothReachedGoal = p1Summary.reachedGoal && p2Summary.reachedGoal;
  const pendingCount = proofs.filter((p) => p.status === 'pending').length;

  return (
    <div className="spider-bg min-h-screen pb-24 sm:pb-10">
      <HeaderSkyline
        room={room}
        activePlayer={activePlayer}
        onSelectPlayer={handleSelectPlayer}
        onOpenRoomModal={() => setShowRoomModal(true)}
        onSaveNames={handleSaveNames}
      />

      <main className="mx-auto max-w-6xl space-y-6 px-4 pt-6 sm:px-6">
        {errorMsg && (
          <div className="rounded-xl border border-red-500/50 bg-red-500/15 px-4 py-3 text-sm text-red-200">
            {errorMsg}
          </div>
        )}

        <DashboardPanel
          room={room}
          weekNumber={weekNumber}
          p1Summary={p1Summary}
          p2Summary={p2Summary}
          activePlayer={activePlayer}
        />

        {/* Desktop & Tablet Section Tabs */}
        <div className="hidden grid-cols-3 gap-2 rounded-2xl border border-crimson/35 bg-panel/90 p-1.5 sm:grid">
          <button
            type="button"
            onClick={() => setActiveTab('matrix')}
            className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition ${
              activeTab === 'matrix'
                ? 'bg-gradient-to-r from-crimson to-neonred text-white shadow-neon'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Grid3X3 className="h-4 w-4" />
            Matriz Semanal
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('proofs')}
            className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition ${
              activeTab === 'proofs'
                ? 'bg-gradient-to-r from-crimson to-neonred text-white shadow-neon'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Camera className="h-4 w-4" />
            Muro de Pruebas
            {pendingCount > 0 && (
              <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs">
                {pendingCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('reflection')}
            className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition ${
              activeTab === 'reflection'
                ? 'bg-gradient-to-r from-crimson to-neonred text-white shadow-neon'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Trophy className="h-4 w-4" />
            Reflexión y Recompensas
          </button>
        </div>

        {loading ? (
          <div className="neon-card rounded-2xl p-10 text-center text-sm text-zinc-400">
            Cargando datos de la sala <span className="font-mono text-neonred">{roomCode}</span>...
          </div>
        ) : (
          <>
            {activeTab === 'matrix' && (
              <WeeklyMatrix
                room={room}
                weekNumber={weekNumber}
                totalWeeks={totalWeeks}
                onSelectWeek={setWeekNumber}
                onAddWeek={() => {
                  const next = totalWeeks + 1;
                  setTotalWeeks(next);
                  setWeekNumber(next);
                }}
                activePlayer={activePlayer}
                proofs={proofs}
                onCellClick={(mission, dayIndex, existing) =>
                  setModalTarget({ mission, dayIndex, existing })
                }
              />
            )}

            {activeTab === 'proofs' && (
              <ProofWall
                room={room}
                activePlayer={activePlayer}
                proofs={proofs}
                onValidate={handleValidateProof}
              />
            )}

            {activeTab === 'reflection' && (
              <ReflectionAndRewards
                weekNumber={weekNumber}
                reflection={reflection}
                rewards={rewards}
                bothReachedGoal={bothReachedGoal}
                onSaveReflection={handleSaveReflection}
                onAddReward={handleAddReward}
                onToggleReward={handleToggleReward}
              />
            )}
          </>
        )}
      </main>

      {/* Mobile PWA Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t border-crimson/50 bg-[#09090B]/95 backdrop-blur-md sm:hidden">
        <button
          type="button"
          onClick={() => setActiveTab('matrix')}
          className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-bold ${
            activeTab === 'matrix' ? 'text-neonred' : 'text-zinc-400'
          }`}
        >
          <Grid3X3 className="h-5 w-5" />
          <span>Matriz</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('proofs')}
          className={`relative flex flex-col items-center gap-1 py-2.5 text-[11px] font-bold ${
            activeTab === 'proofs' ? 'text-neonred' : 'text-zinc-400'
          }`}
        >
          <Camera className="h-5 w-5" />
          <span>Pruebas</span>
          {pendingCount > 0 && (
            <span className="absolute right-6 top-1.5 rounded-full bg-neonred px-1.5 text-[10px] text-white">
              {pendingCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('reflection')}
          className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-bold ${
            activeTab === 'reflection' ? 'text-neonred' : 'text-zinc-400'
          }`}
        >
          <MessageSquareHeart className="h-5 w-5" />
          <span>Cierre</span>
        </button>
      </nav>

      {modalTarget && (
        <ProofModal
          mission={modalTarget.mission}
          dayIndex={modalTarget.dayIndex}
          weekNumber={weekNumber}
          activePlayer={activePlayer}
          playerName={activePlayer === 1 ? room.player1_name : room.player2_name}
          existingProof={modalTarget.existing}
          onSubmit={handleSubmitProof}
          onClose={() => setModalTarget(null)}
        />
      )}

      {showRoomModal && (
        <RoomJoinModal
          currentRoomCode={roomCode}
          currentPlayer={activePlayer}
          onJoin={handleJoinRoom}
          onClose={() => setShowRoomModal(false)}
        />
      )}
    </div>
  );
}
