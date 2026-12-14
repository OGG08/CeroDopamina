import { DEFAULT_REWARDS } from '../constants/game';
import {
  MissionId,
  MissionProof,
  PlayerId,
  ProofStatus,
  RewardItem,
  RoomInfo,
  WeeklyReflection,
} from '../types/game';
import { isSupabaseConfigured, supabase } from './supabase';

const DEMO_STORAGE_PREFIX = 'dopamina_cero_demo_v1_';

interface DemoRoomState {
  room: RoomInfo;
  proofs: MissionProof[];
  reflections: WeeklyReflection[];
  rewards: RewardItem[];
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

// SVG placeholder data URI para que el modo demo tenga ejemplos visuales sin depender de URLs externas
function makeDemoProofImage(label: string, accent = '#FF2A54'): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="360" viewBox="0 0 600 360">
    <rect width="600" height="360" fill="#141418"/>
    <rect x="14" y="14" width="572" height="332" rx="16" fill="none" stroke="${accent}" stroke-width="4"/>
    <text x="300" y="165" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="28" fill="#FFFFFF">${label}</text>
    <text x="300" y="210" text-anchor="middle" font-family="Arial, sans-serif" font-size="16" fill="#A1A1AA">PRUEBA DEMO • DOPAMINA CERO</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function createInitialDemoState(roomCode: string): DemoRoomState {
  const normalized = roomCode.trim().toUpperCase();
  const isDefaultDemo = normalized === 'SPIDER-01';

  const proofs: MissionProof[] = isDefaultDemo
    ? [
        {
          id: makeId(),
          room_code: normalized,
          week_number: 1,
          day_index: 0,
          mission_id: 'digital',
          player_id: 1,
          xp_value: 2,
          image_url: makeDemoProofImage('Tiempo de uso: 1h 24m'),
          comment: 'Cerré todo antes de las 21:00. ¡Cero TikTok!',
          status: 'validated',
          validated_by: 2,
          created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
        },
        {
          id: makeId(),
          room_code: normalized,
          week_number: 1,
          day_index: 0,
          mission_id: 'couple',
          player_id: 2,
          xp_value: 2,
          image_url: makeDemoProofImage('Cena y paseo 45 min'),
          comment: 'Móviles en modo avión durante toda la cena.',
          status: 'pending',
          validated_by: null,
          created_at: new Date(Date.now() - 3600000 * 5).toISOString(),
        },
        {
          id: makeId(),
          room_code: normalized,
          week_number: 1,
          day_index: 1,
          mission_id: 'growth',
          player_id: 1,
          xp_value: 1,
          image_url: makeDemoProofImage('Lectura: 25 páginas'),
          comment: 'Capítulo terminado antes de dormir.',
          status: 'pending',
          validated_by: null,
          created_at: new Date(Date.now() - 3600000 * 2).toISOString(),
        },
      ]
    : [];

  return {
    room: {
      room_code: normalized,
      player1_name: 'Jugador 1',
      player2_name: 'Jugador 2',
    },
    proofs,
    reflections: [],
    rewards: DEFAULT_REWARDS.map((r) => ({
      ...r,
      id: makeId(),
      room_code: normalized,
    })),
  };
}

function readDemoState(roomCode: string): DemoRoomState {
  const key = `${DEMO_STORAGE_PREFIX}${roomCode.trim().toUpperCase()}`;
  const raw = localStorage.getItem(key);
  if (!raw) {
    const initial = createInitialDemoState(roomCode);
    localStorage.setItem(key, JSON.stringify(initial));
    return initial;
  }
  return JSON.parse(raw) as DemoRoomState;
}

function writeDemoState(state: DemoRoomState): void {
  const key = `${DEMO_STORAGE_PREFIX}${state.room.room_code.trim().toUpperCase()}`;
  localStorage.setItem(key, JSON.stringify(state));
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
    reader.readAsDataURL(file);
  });
}

export async function ensureRoom(roomCode: string): Promise<RoomInfo> {
  const code = roomCode.trim().toUpperCase();
  if (!isSupabaseConfigured || !supabase) {
    return readDemoState(code).room;
  }

  const { data: existing, error: selectErr } = await supabase
    .from('rooms')
    .select('*')
    .eq('room_code', code)
    .maybeSingle();

  if (selectErr) throw selectErr;
  if (existing) return existing as RoomInfo;

  const { data: created, error: insertErr } = await supabase
    .from('rooms')
    .insert({ room_code: code, player1_name: 'Jugador 1', player2_name: 'Jugador 2' })
    .select()
    .single();

  if (insertErr) throw insertErr;

  // Seed default rewards for the new room
  await supabase.from('rewards').insert(
    DEFAULT_REWARDS.map((r) => ({
      room_code: code,
      title: r.title,
      description: r.description,
      is_custom: r.is_custom,
      claimed_week: null,
    }))
  );

  return created as RoomInfo;
}

export async function updatePlayerNames(
  roomCode: string,
  player1Name: string,
  player2Name: string
): Promise<RoomInfo> {
  const code = roomCode.trim().toUpperCase();
  if (!isSupabaseConfigured || !supabase) {
    const state = readDemoState(code);
    state.room.player1_name = player1Name.trim() || 'Jugador 1';
    state.room.player2_name = player2Name.trim() || 'Jugador 2';
    writeDemoState(state);
    return state.room;
  }

  const { data, error } = await supabase
    .from('rooms')
    .update({
      player1_name: player1Name.trim() || 'Jugador 1',
      player2_name: player2Name.trim() || 'Jugador 2',
    })
    .eq('room_code', code)
    .select()
    .single();

  if (error) throw error;
  return data as RoomInfo;
}

export async function fetchRoomData(roomCode: string, weekNumber: number) {
  const code = roomCode.trim().toUpperCase();
  if (!isSupabaseConfigured || !supabase) {
    const state = readDemoState(code);
    return {
      room: state.room,
      proofs: state.proofs.filter((p) => p.week_number === weekNumber),
      reflection:
        state.reflections.find((r) => r.week_number === weekNumber) ?? {
          room_code: code,
          week_number: weekNumber,
          went_well: '',
          improved: '',
          hardest: '',
          mood_score: 7,
          next_goal: '',
        },
      rewards: state.rewards,
    };
  }

  const [room, proofsRes, reflRes, rewardsRes] = await Promise.all([
    ensureRoom(code),
    supabase
      .from('mission_proofs')
      .select('*')
      .eq('room_code', code)
      .eq('week_number', weekNumber)
      .order('created_at', { ascending: false }),
    supabase
      .from('weekly_reflections')
      .select('*')
      .eq('room_code', code)
      .eq('week_number', weekNumber)
      .maybeSingle(),
    supabase
      .from('rewards')
      .select('*')
      .eq('room_code', code)
      .order('created_at', { ascending: true }),
  ]);

  if (proofsRes.error) throw proofsRes.error;
  if (reflRes.error) throw reflRes.error;
  if (rewardsRes.error) throw rewardsRes.error;

  return {
    room,
    proofs: (proofsRes.data ?? []) as MissionProof[],
    reflection:
      (reflRes.data as WeeklyReflection | null) ?? {
        room_code: code,
        week_number: weekNumber,
        went_well: '',
        improved: '',
        hardest: '',
        mood_score: 7,
        next_goal: '',
      },
    rewards: (rewardsRes.data ?? []) as RewardItem[],
  };
}

export async function uploadProofImage(
  roomCode: string,
  weekNumber: number,
  playerId: PlayerId,
  file: File
): Promise<string> {
  if (!isSupabaseConfigured || !supabase) {
    return fileToDataUrl(file);
  }

  const ext = file.name.split('.').pop() || 'jpg';
  const filePath = `${roomCode.toUpperCase()}/w${weekNumber}/p${playerId}-${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('proofs')
    .upload(filePath, file, { upsert: true });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from('proofs').getPublicUrl(filePath);
  return data.publicUrl;
}

export async function submitMissionProof(params: {
  roomCode: string;
  weekNumber: number;
  dayIndex: number;
  missionId: MissionId;
  playerId: PlayerId;
  xpValue: number;
  imageUrl: string;
  comment: string;
}): Promise<MissionProof> {
  const code = params.roomCode.trim().toUpperCase();

  if (!isSupabaseConfigured || !supabase) {
    const state = readDemoState(code);
    const existingIdx = state.proofs.findIndex(
      (p) =>
        p.week_number === params.weekNumber &&
        p.day_index === params.dayIndex &&
        p.mission_id === params.missionId &&
        p.player_id === params.playerId
    );

    const record: MissionProof = {
      id: existingIdx >= 0 ? state.proofs[existingIdx].id : makeId(),
      room_code: code,
      week_number: params.weekNumber,
      day_index: params.dayIndex,
      mission_id: params.missionId,
      player_id: params.playerId,
      xp_value: params.xpValue,
      image_url: params.imageUrl,
      comment: params.comment.trim(),
      status: 'pending',
      validated_by: null,
      created_at: new Date().toISOString(),
    };

    if (existingIdx >= 0) {
      state.proofs[existingIdx] = record;
    } else {
      state.proofs.unshift(record);
    }
    writeDemoState(state);
    return record;
  }

  const { data, error } = await supabase
    .from('mission_proofs')
    .upsert(
      {
        room_code: code,
        week_number: params.weekNumber,
        day_index: params.dayIndex,
        mission_id: params.missionId,
        player_id: params.playerId,
        xp_value: params.xpValue,
        image_url: params.imageUrl,
        comment: params.comment.trim(),
        status: 'pending',
        validated_by: null,
      },
      { onConflict: 'room_code,week_number,day_index,mission_id,player_id' }
    )
    .select()
    .single();

  if (error) throw error;
  return data as MissionProof;
}

export async function updateProofStatus(
  roomCode: string,
  proofId: string,
  status: ProofStatus,
  validatedBy: PlayerId
): Promise<MissionProof> {
  const code = roomCode.trim().toUpperCase();

  if (!isSupabaseConfigured || !supabase) {
    const state = readDemoState(code);
    const idx = state.proofs.findIndex((p) => p.id === proofId);
    if (idx === -1) throw new Error('Prueba no encontrada');
    state.proofs[idx] = {
      ...state.proofs[idx],
      status,
      validated_by: validatedBy,
    };
    writeDemoState(state);
    return state.proofs[idx];
  }

  const { data, error } = await supabase
    .from('mission_proofs')
    .update({ status, validated_by: validatedBy })
    .eq('id', proofId)
    .select()
    .single();

  if (error) throw error;
  return data as MissionProof;
}

export async function saveWeeklyReflection(
  reflection: WeeklyReflection,
  playerId: PlayerId
): Promise<WeeklyReflection> {
  const code = reflection.room_code.trim().toUpperCase();

  if (!isSupabaseConfigured || !supabase) {
    const state = readDemoState(code);
    const idx = state.reflections.findIndex((r) => r.week_number === reflection.week_number);
    const record: WeeklyReflection = {
      ...reflection,
      room_code: code,
      updated_by: playerId,
      updated_at: new Date().toISOString(),
    };
    if (idx >= 0) {
      state.reflections[idx] = record;
    } else {
      state.reflections.push(record);
    }
    writeDemoState(state);
    return record;
  }

  const { data, error } = await supabase
    .from('weekly_reflections')
    .upsert(
      {
        room_code: code,
        week_number: reflection.week_number,
        went_well: reflection.went_well,
        improved: reflection.improved,
        hardest: reflection.hardest,
        mood_score: reflection.mood_score,
        next_goal: reflection.next_goal,
        updated_by: playerId,
      },
      { onConflict: 'room_code,week_number' }
    )
    .select()
    .single();

  if (error) throw error;
  return data as WeeklyReflection;
}

export async function addCustomReward(
  roomCode: string,
  title: string,
  description: string
): Promise<RewardItem> {
  const code = roomCode.trim().toUpperCase();

  if (!isSupabaseConfigured || !supabase) {
    const state = readDemoState(code);
    const reward: RewardItem = {
      id: makeId(),
      room_code: code,
      title: title.trim(),
      description: description.trim(),
      is_custom: true,
      claimed_week: null,
      created_at: new Date().toISOString(),
    };
    state.rewards.push(reward);
    writeDemoState(state);
    return reward;
  }

  const { data, error } = await supabase
    .from('rewards')
    .insert({
      room_code: code,
      title: title.trim(),
      description: description.trim(),
      is_custom: true,
      claimed_week: null,
    })
    .select()
    .single();

  if (error) throw error;
  return data as RewardItem;
}

export async function toggleClaimReward(
  roomCode: string,
  rewardId: string,
  weekNumber: number,
  currentlyClaimed: boolean
): Promise<RewardItem> {
  const code = roomCode.trim().toUpperCase();
  const nextWeek = currentlyClaimed ? null : weekNumber;

  if (!isSupabaseConfigured || !supabase) {
    const state = readDemoState(code);
    const idx = state.rewards.findIndex((r) => r.id === rewardId);
    if (idx === -1) throw new Error('Recompensa no encontrada');
    state.rewards[idx] = { ...state.rewards[idx], claimed_week: nextWeek };
    writeDemoState(state);
    return state.rewards[idx];
  }

  const { data, error } = await supabase
    .from('rewards')
    .update({ claimed_week: nextWeek })
    .eq('id', rewardId)
    .select()
    .single();

  if (error) throw error;
  return data as RewardItem;
}
