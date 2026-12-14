import { RealtimeChannel } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from './lib/supabase';

export interface XoSession {
  username: string;
  display_name: string;
  room_code: string;
  player_slot: 1 | 2;
}

declare global {
  interface Window {
    syncStateToDatabase?: (state: unknown) => void;
    onRemoteStateUpdate?: (remoteState: unknown) => void;
    onAuthStateChanged?: (session: XoSession | null) => void;
    onRoomUsersLoaded?: (users: Array<{ username: string; display_name: string; player_slot: 1 | 2 }>) => void;
    xoLogin?: (username: string, password: string) => Promise<XoSession>;
    xoRegister?: (params: {
      username: string;
      displayName: string;
      password: string;
      roomCode: string;
      playerSlot: 1 | 2;
    }) => Promise<XoSession>;
    xoLogout?: () => Promise<void>;
    getXoSession?: () => XoSession | null;
    xoAdminListUsers?: () => Promise<Array<{ username: string; display_name: string; player_slot: 1 | 2 }>>;
    xoAdminUpdateUserSlot?: (username: string, slot: 1 | 2) => Promise<void>;
    xoAdminResetPassword?: (username: string, newPassword: string) => Promise<void>;
  }
}

const SESSION_KEY = 'dc_xo_session_v1';
const LOCAL_USERS_KEY = 'dc_xo_local_users_v1';

let currentSession: XoSession | null = loadSession();
let activeChannel: RealtimeChannel | null = null;
let isApplyingRemote = false;
let syncTimer: number | null = null;

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  });
}

function loadSession(): XoSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as XoSession) : null;
  } catch {
    return null;
  }
}

function saveSession(session: XoSession | null): void {
  currentSession = session;
  if (session) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } else {
    localStorage.removeItem(SESSION_KEY);
  }
}

async function hashPassword(password: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(`xo_salt_${password}`);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return btoa(`xo_${password}`);
}

function updateRoomUI(statusText?: string) {
  const codeEl = document.getElementById('room-code-label');
  if (codeEl) codeEl.textContent = currentSession?.room_code || '---';

  const userEl = document.getElementById('logged-user-label');
  if (userEl) userEl.textContent = currentSession ? `@${currentSession.username}` : 'Sin sesión';

  const pillEl = document.getElementById('sync-status-pill');
  if (pillEl && statusText) {
    pillEl.textContent = statusText;
  }
}

async function subscribeAndLoadRoom() {
  if (!currentSession) {
    updateRoomUI('🔒 Sin sesión');
    return;
  }

  const roomCode = currentSession.room_code;
  updateRoomUI(isSupabaseConfigured ? '🟢 Sync XO' : '🟡 Local');

  if (!isSupabaseConfigured || !supabase) {
    return;
  }

  if (activeChannel) {
    await supabase.removeChannel(activeChannel);
    activeChannel = null;
  }

  const { data, error } = await supabase
    .from('xo_rooms')
    .select('state')
    .eq('room_code', roomCode)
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
    try {
      const raw = localStorage.getItem('dopamina_cero_xo_state');
      if (raw) {
        await supabase.from('xo_rooms').upsert(
          { room_code: roomCode, state: JSON.parse(raw) },
          { onConflict: 'room_code' }
        );
      }
    } catch {
      // ignore
    }
  }

  // Sincronizar nombres reales de los usuarios registrados en esta sala
  const { data: roomUsers } = await supabase
    .from('xo_users')
    .select('username, display_name, player_slot')
    .eq('room_code', roomCode);

  if (roomUsers && roomUsers.length > 0 && typeof window.onRoomUsersLoaded === 'function') {
    window.onRoomUsersLoaded(roomUsers as Array<{ username: string; display_name: string; player_slot: 1 | 2 }>);
  }

  activeChannel = supabase
    .channel(`xo-room-${roomCode}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'xo_rooms',
        filter: `room_code=eq.${roomCode}`,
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

window.xoRegister = async function ({
  username,
  displayName,
  password,
  roomCode,
  playerSlot,
}) {
  const cleanUser = username.trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
  const cleanRoom = roomCode.trim().toUpperCase();
  const cleanDisplay = displayName.trim() || cleanUser;

  if (cleanUser.length < 3) throw new Error('El usuario debe tener al menos 3 caracteres.');
  if (password.length < 4) throw new Error('La contraseña debe tener al menos 4 caracteres.');
  if (cleanRoom.length < 3) throw new Error('El código de pareja debe tener al menos 3 caracteres.');

  const passwordHash = await hashPassword(password);

  if (!isSupabaseConfigured || !supabase) {
    const localUsers = JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || '{}') as Record<
      string,
      XoSession & { password_hash: string }
    >;
    if (localUsers[cleanUser]) throw new Error('Ese nombre de usuario ya existe.');
    const userRecord = {
      username: cleanUser,
      display_name: cleanDisplay,
      password_hash: passwordHash,
      room_code: cleanRoom,
      player_slot: playerSlot,
    };
    localUsers[cleanUser] = userRecord;
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(localUsers));

    const session: XoSession = {
      username: cleanUser,
      display_name: cleanDisplay,
      room_code: cleanRoom,
      player_slot: playerSlot,
    };
    saveSession(session);
    window.onAuthStateChanged?.(session);
    await subscribeAndLoadRoom();
    return session;
  }

  const { data: existing, error: checkErr } = await supabase
    .from('xo_users')
    .select('username')
    .eq('username', cleanUser)
    .maybeSingle();

  if (checkErr) throw new Error(checkErr.message);
  if (existing) throw new Error('Ese nombre de usuario ya existe. Inicia sesión.');

  const { error: insertErr } = await supabase.from('xo_users').insert({
    username: cleanUser,
    display_name: cleanDisplay,
    password_hash: passwordHash,
    room_code: cleanRoom,
    player_slot: playerSlot,
  });

  if (insertErr) throw new Error(insertErr.message);

  const session: XoSession = {
    username: cleanUser,
    display_name: cleanDisplay,
    room_code: cleanRoom,
    player_slot: playerSlot,
  };
  saveSession(session);
  window.onAuthStateChanged?.(session);
  await subscribeAndLoadRoom();
  return session;
};

window.xoLogin = async function (username: string, password: string) {
  const cleanUser = username.trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
  if (!cleanUser || !password) throw new Error('Introduce usuario y contraseña.');

  const passwordHash = await hashPassword(password);

  if (!isSupabaseConfigured || !supabase) {
    const localUsers = JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || '{}') as Record<
      string,
      XoSession & { password_hash: string }
    >;
    const found = localUsers[cleanUser];
    if (!found || found.password_hash !== passwordHash) {
      throw new Error('Usuario o contraseña incorrectos.');
    }
    const session: XoSession = {
      username: found.username,
      display_name: found.display_name,
      room_code: found.room_code,
      player_slot: found.player_slot,
    };
    saveSession(session);
    window.onAuthStateChanged?.(session);
    await subscribeAndLoadRoom();
    return session;
  }

  const { data, error } = await supabase
    .from('xo_users')
    .select('username, display_name, password_hash, room_code, player_slot')
    .eq('username', cleanUser)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data || data.password_hash !== passwordHash) {
    throw new Error('Usuario o contraseña incorrectos.');
  }

  const session: XoSession = {
    username: data.username,
    display_name: data.display_name,
    room_code: data.room_code,
    player_slot: data.player_slot as 1 | 2,
  };
  saveSession(session);
  window.onAuthStateChanged?.(session);
  await subscribeAndLoadRoom();
  return session;
};

window.xoLogout = async function () {
  if (activeChannel && supabase) {
    await supabase.removeChannel(activeChannel);
    activeChannel = null;
  }
  saveSession(null);
  updateRoomUI('🔒 Sin sesión');
  window.onAuthStateChanged?.(null);
};

window.getXoSession = () => currentSession;

window.xoAdminListUsers = async function () {
  if (!currentSession || currentSession.username !== 'oggo') return [];
  if (!isSupabaseConfigured || !supabase) {
    const localUsers = JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || '{}') as Record<
      string,
      XoSession
    >;
    return Object.values(localUsers).filter((u) => u.room_code === currentSession?.room_code);
  }
  const { data, error } = await supabase
    .from('xo_users')
    .select('username, display_name, player_slot')
    .eq('room_code', currentSession.room_code)
    .order('created_at', { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as Array<{ username: string; display_name: string; player_slot: 1 | 2 }>;
};

window.xoAdminUpdateUserSlot = async function (username: string, slot: 1 | 2) {
  if (!currentSession || currentSession.username !== 'oggo') return;
  if (!isSupabaseConfigured || !supabase) {
    const localUsers = JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || '{}') as Record<
      string,
      XoSession & { password_hash: string }
    >;
    if (localUsers[username]) {
      localUsers[username].player_slot = slot;
      localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(localUsers));
    }
    return;
  }
  const { error } = await supabase
    .from('xo_users')
    .update({ player_slot: slot })
    .eq('username', username);
  if (error) throw new Error(error.message);
};

window.xoAdminResetPassword = async function (username: string, newPassword: string) {
  if (!currentSession || currentSession.username !== 'oggo') return;
  if (newPassword.length < 4) throw new Error('Mínimo 4 caracteres.');
  const passwordHash = await hashPassword(newPassword);
  if (!isSupabaseConfigured || !supabase) {
    const localUsers = JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || '{}') as Record<
      string,
      XoSession & { password_hash: string }
    >;
    if (localUsers[username]) {
      localUsers[username].password_hash = passwordHash;
      localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(localUsers));
    }
    return;
  }
  const { error } = await supabase
    .from('xo_users')
    .update({ password_hash: passwordHash })
    .eq('username', username);
  if (error) throw new Error(error.message);
};

window.syncStateToDatabase = function (state: unknown) {
  if (isApplyingRemote || !currentSession || !isSupabaseConfigured || !supabase) return;

  if (syncTimer !== null) {
    window.clearTimeout(syncTimer);
  }

  const roomCode = currentSession.room_code;
  syncTimer = window.setTimeout(async () => {
    if (!supabase) return;
    const { error } = await supabase
      .from('xo_rooms')
      .upsert(
        { room_code: roomCode, state },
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

window.addEventListener('DOMContentLoaded', () => {
  window.onAuthStateChanged?.(currentSession);
  if (currentSession) {
    subscribeAndLoadRoom();
  } else {
    updateRoomUI('🔒 Sin sesión');
  }
});
