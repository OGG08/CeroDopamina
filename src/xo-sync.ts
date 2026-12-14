import { RealtimeChannel } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from './lib/supabase';

declare global {
  interface Window {
    syncStateToDatabase?: (state: unknown) => void;
    onRemoteStateUpdate?: (remoteState: unknown) => void;
    changeXoRoom?: (newCode: string) => Promise<void>;
    getXoRoomCode?: () => string;
  }
}

const ROOM_KEY = 'dc_xo_room_code';
let currentRoomCode = (localStorage.getItem(ROOM_KEY) || 'XO-2026').trim().toUpperCase();
let activeChannel: RealtimeChannel | null = null;
let isApplyingRemote = false;
let syncTimer: number | null = null;

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  });
}

function updateRoomUI(statusText?: string) {
  const codeEl = document.getElementById('room-code-label');
  if (codeEl) codeEl.textContent = currentRoomCode;

  const pillEl = document.getElementById('sync-status-pill');
  if (pillEl && statusText) {
    pillEl.textContent = statusText;
  }
}

async function subscribeAndLoadRoom() {
  updateRoomUI(isSupabaseConfigured ? '🟢 Sync XO' : '🟡 Local');

  if (!isSupabaseConfigured || !supabase) {
    return;
  }

  if (activeChannel) {
    await supabase.removeChannel(activeChannel);
    activeChannel = null;
  }

  // Cargar estado inicial desde Supabase
  const { data, error } = await supabase
    .from('xo_rooms')
    .select('state')
    .eq('room_code', currentRoomCode)
    .maybeSingle();

  if (error) {
    console.error('Error cargando sala XO:', error.message);
    updateRoomUI('🔴 Error BD');
    return;
  }

  if (data?.state && typeof window.onRemoteStateUpdate === 'function') {
    isApplyingRemote = true;
    try {
      window.onRemoteStateUpdate(data.state);
    } finally {
      isApplyingRemote = false;
    }
  } else {
    // Si la sala es nueva, subir el estado local actual
    try {
      const raw = localStorage.getItem('dopamina_cero_xo_state');
      if (raw) {
        await supabase.from('xo_rooms').upsert(
          { room_code: currentRoomCode, state: JSON.parse(raw) },
          { onConflict: 'room_code' }
        );
      }
    } catch {
      // ignore
    }
  }

  // Suscripción en tiempo real para que ambos móviles se actualicen al instante
  activeChannel = supabase
    .channel(`xo-room-${currentRoomCode}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'xo_rooms',
        filter: `room_code=eq.${currentRoomCode}`,
      },
      (payload) => {
        const nextState = (payload.new as { state?: unknown } | null)?.state;
        if (!nextState || typeof window.onRemoteStateUpdate !== 'function') return;
        isApplyingRemote = true;
        try {
          window.onRemoteStateUpdate(nextState);
        } finally {
          isApplyingRemote = false;
        }
      }
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        updateRoomUI('🟢 Sync XO');
      }
    });
}

window.syncStateToDatabase = function (state: unknown) {
  if (isApplyingRemote || !isSupabaseConfigured || !supabase) return;

  if (syncTimer !== null) {
    window.clearTimeout(syncTimer);
  }

  syncTimer = window.setTimeout(async () => {
    if (!supabase) return;
    const { error } = await supabase
      .from('xo_rooms')
      .upsert(
        { room_code: currentRoomCode, state },
        { onConflict: 'room_code' }
      );
    if (error) {
      console.error('Error guardando en Supabase:', error.message);
      updateRoomUI('🔴 Error Sync');
    } else {
      updateRoomUI('🟢 Sync XO');
    }
  }, 180);
};

window.getXoRoomCode = () => currentRoomCode;

window.changeXoRoom = async function (newCode: string) {
  const cleaned = newCode.trim().toUpperCase();
  if (cleaned.length < 3) return;
  currentRoomCode = cleaned;
  localStorage.setItem(ROOM_KEY, currentRoomCode);
  await subscribeAndLoadRoom();
};

window.addEventListener('DOMContentLoaded', () => {
  subscribeAndLoadRoom();
});
