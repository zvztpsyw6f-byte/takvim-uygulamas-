// DersTakvim — Supabase Bulut Senkronizasyon Modülü
// Önce localStorage ile çevrimdışı çalışır; Supabase bağlantısı ve kullanıcı girişi
// olduğunda telefon ve bilgisayar arasında otomatik senkronize eder.

import { DEFAULT_SUPABASE_CONFIG } from './config.js';

const CFG_KEY = 'derstakvim_supabase_config_v1';
const META_KEY = 'derstakvim_sync_meta_v1';

let client = null;
let currentConfig = null;
let currentUser = null;
let pushTimer = null;
let onStatusChange = null;
let status = {
  mode: 'local', // 'local' | 'configured' | 'connected' | 'syncing' | 'error'
  message: 'Yerel kayıt aktif',
  email: null,
  lastSyncedAt: null,
};

function emitStatus(patch) {
  status = { ...status, ...patch };
  if (typeof onStatusChange === 'function') onStatusChange(status);
}

export function getSyncStatus() {
  return { ...status };
}

export function setSyncStatusListener(fn) {
  onStatusChange = fn;
}

export function loadSupabaseConfig() {
  try {
    const raw = localStorage.getItem(CFG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.url && parsed?.anonKey) {
        return {
          url: String(parsed.url).trim().replace(/\/+$/, ''),
          anonKey: String(parsed.anonKey).trim(),
        };
      }
    }
  } catch {
    // ignore
  }
  if (DEFAULT_SUPABASE_CONFIG?.url && DEFAULT_SUPABASE_CONFIG?.anonKey) {
    return {
      url: String(DEFAULT_SUPABASE_CONFIG.url).trim().replace(/\/+$/, ''),
      anonKey: String(DEFAULT_SUPABASE_CONFIG.anonKey).trim(),
    };
  }
  return { url: '', anonKey: '' };
}

export function saveSupabaseConfig(url, anonKey) {
  const clean = {
    url: String(url || '').trim().replace(/\/+$/, ''),
    anonKey: String(anonKey || '').trim(),
  };
  if (!clean.url || !clean.anonKey) {
    localStorage.removeItem(CFG_KEY);
    client = null;
    currentConfig = null;
    currentUser = null;
    emitStatus({ mode: 'local', email: null, message: 'Yerel kayıt aktif' });
    return clean;
  }
  localStorage.setItem(CFG_KEY, JSON.stringify(clean));
  return clean;
}

function getLocalUpdatedAt() {
  try {
    const raw = localStorage.getItem(META_KEY);
    return raw ? JSON.parse(raw).updatedAt || null : null;
  } catch {
    return null;
  }
}

export function touchLocalUpdatedAt(iso = new Date().toISOString()) {
  try {
    localStorage.setItem(META_KEY, JSON.stringify({ updatedAt: iso }));
  } catch {
    // ignore
  }
  return iso;
}

async function ensureClient() {
  const cfg = loadSupabaseConfig();
  if (!cfg.url || !cfg.anonKey) {
    emitStatus({ mode: 'local', email: null, message: 'Yerel kayıt aktif' });
    return null;
  }
  if (client && currentConfig?.url === cfg.url && currentConfig?.anonKey === cfg.anonKey) {
    return client;
  }
  const mod = await import('https://esm.sh/@supabase/supabase-js@2');
  client = mod.createClient(cfg.url, cfg.anonKey);
  currentConfig = cfg;
  return client;
}

export async function initSync(onRemoteState) {
  try {
    const sb = await ensureClient();
    if (!sb) return;

    const { data, error } = await sb.auth.getUser();
    if (error || !data?.user) {
      currentUser = null;
      emitStatus({ mode: 'configured', email: null, message: 'Bulut hazır — giriş yapılmadı' });
      return;
    }

    currentUser = data.user;
    emitStatus({ mode: 'connected', email: currentUser.email, message: 'Bağlı' });
    await pullLatestState(onRemoteState, { allowSeedPush: true });
  } catch (err) {
    emitStatus({ mode: 'error', message: `Bağlantı hatası: ${err.message || err}` });
  }
}

export async function signUpWithEmail(email, password) {
  const sb = await ensureClient();
  if (!sb) throw new Error('Önce Supabase URL ve Anon Key bilgilerini kaydet.');
  const { data, error } = await sb.auth.signUp({ email, password });
  if (error) throw error;
  currentUser = data.user || null;
  if (data.session) {
    emitStatus({ mode: 'connected', email: currentUser?.email, message: 'Bağlı' });
    return { needsConfirm: false, user: currentUser };
  }
  return { needsConfirm: true, user: currentUser };
}

export async function signInWithEmail(email, password) {
  const sb = await ensureClient();
  if (!sb) throw new Error('Önce Supabase URL ve Anon Key bilgilerini kaydet.');
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;
  currentUser = data.user;
  emitStatus({ mode: 'connected', email: currentUser.email, message: 'Bağlı' });
  return currentUser;
}

export async function signOutCloud() {
  if (client) {
    await client.auth.signOut().catch(() => {});
  }
  currentUser = null;
  const cfg = loadSupabaseConfig();
  emitStatus({
    mode: cfg.url && cfg.anonKey ? 'configured' : 'local',
    email: null,
    message: cfg.url && cfg.anonKey ? 'Çıkış yapıldı' : 'Yerel kayıt aktif',
  });
}

export async function pullLatestState(onRemoteState, { allowSeedPush = false, getLocalState = null } = {}) {
  if (!client || !currentUser) return false;
  emitStatus({ mode: 'syncing', message: 'Buluttan kontrol ediliyor...' });
  const { data, error } = await client
    .from('user_app_state')
    .select('state, updated_at')
    .eq('user_id', currentUser.id)
    .maybeSingle();

  if (error) {
    emitStatus({ mode: 'error', message: `Senkron hatası: ${error.message}` });
    return false;
  }

  if (!data) {
    if (allowSeedPush && typeof getLocalState === 'function') {
      await pushStateNow(getLocalState());
    } else {
      emitStatus({ mode: 'connected', message: 'Bağlı (bulutta kayıt henüz yok)' });
    }
    return false;
  }

  const remoteTime = new Date(data.updated_at).getTime();
  const localRaw = getLocalUpdatedAt();
  const localTime = localRaw ? new Date(localRaw).getTime() : 0;

  if (remoteTime > localTime && data.state && Array.isArray(data.state.tasks)) {
    touchLocalUpdatedAt(data.updated_at);
    if (typeof onRemoteState === 'function') onRemoteState(data.state);
    emitStatus({ mode: 'connected', lastSyncedAt: data.updated_at, message: 'Buluttan güncellendi' });
    return true;
  }

  emitStatus({ mode: 'connected', lastSyncedAt: data.updated_at, message: 'Güncel' });
  return false;
}

export async function pushStateNow(appState) {
  if (!client || !currentUser) return false;
  const nowIso = touchLocalUpdatedAt();
  emitStatus({ mode: 'syncing', message: 'Kaydediliyor...' });
  const { error } = await client.from('user_app_state').upsert({
    user_id: currentUser.id,
    state: appState,
    updated_at: nowIso,
  });
  if (error) {
    emitStatus({ mode: 'error', message: `Gönderim hatası: ${error.message}` });
    return false;
  }
  emitStatus({ mode: 'connected', lastSyncedAt: nowIso, message: 'Buluta kaydedildi' });
  return true;
}

export function scheduleCloudPush(appState) {
  touchLocalUpdatedAt();
  if (!client || !currentUser) return;
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    pushStateNow(appState).catch(() => {});
  }, 600);
}
