import AsyncStorage from '@react-native-async-storage/async-storage';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { API_BASE_URL, getBackendUrl } from '../config';

// Kendi JWT auth'umuz için token saklama + fetch wrapper.
// Supabase yerine geçer. Access + refresh token AsyncStorage'da tutulur.

const ACCESS_KEY = '@auth:access';
const REFRESH_KEY = '@auth:refresh';

let accessToken: string | null = null;
let refreshToken: string | null = null;
let loaded = false;

type Listener = () => void;
const listeners = new Set<Listener>();
export function onAuthChange(cb: Listener): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}
function notify() {
  listeners.forEach((l) => {
    try {
      l();
    } catch {
      /* yoksay */
    }
  });
}

async function loadTokens() {
  if (loaded) return;
  try {
    accessToken = await AsyncStorage.getItem(ACCESS_KEY);
    refreshToken = await AsyncStorage.getItem(REFRESH_KEY);
  } catch {
    /* yoksay */
  }
  loaded = true;
}

export async function setTokens(access: string | null, refresh: string | null) {
  accessToken = access;
  refreshToken = refresh;
  loaded = true;
  try {
    if (access) await AsyncStorage.setItem(ACCESS_KEY, access);
    else await AsyncStorage.removeItem(ACCESS_KEY);
    if (refresh) await AsyncStorage.setItem(REFRESH_KEY, refresh);
    else await AsyncStorage.removeItem(REFRESH_KEY);
  } catch {
    /* yoksay */
  }
}

export async function isAuthenticated(): Promise<boolean> {
  await loadTokens();
  if (accessToken) return true;
  if (refreshToken) {
    const ok = await refreshAuthTokens();
    return ok;
  }
  return false;
}

// İçerik fetch'lerinde kullanmak için (varsa) Bearer başlığı.
export async function getAuthHeaders(): Promise<Record<string, string>> {
  await loadTokens();
  return accessToken ? { Authorization: 'Bearer ' + accessToken } : {};
}

async function rawFetch(path: string, opts: RequestInit, withAuth: boolean) {
  await loadTokens();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((opts.headers as Record<string, string>) || {}),
  };
  if (withAuth && accessToken) headers['Authorization'] = 'Bearer ' + accessToken;
  const baseUrl = getBackendUrl() || API_BASE_URL;
  return fetch(baseUrl + path, { ...opts, headers });
}

async function parse<T>(res: Response): Promise<T> {
  const text = await res.text();
  let json: any = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      if (!res.ok) {
        throw new Error('Sunucu şu anda güncelleniyor veya yoğun, lütfen birkaç saniye sonra tekrar deneyin (' + res.status + ').');
      }
      throw new Error('Sunucudan beklenmeyen bir yanıt alındı, lütfen tekrar deneyin.');
    }
  }
  if (!res.ok) throw new Error((json && json.error) || 'İstek başarısız (' + res.status + ')');
  return json as T;
}

// Eşzamanlı isteklerin aynı anda refresh atmasını engelleyen tekil Promise kilidi (Mutex)
let refreshPromise: Promise<boolean> | null = null;

async function refreshAuthTokens(): Promise<boolean> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      await loadTokens();
      if (!refreshToken) return false;

      const r = await rawFetch(
        '/api/auth/refresh',
        { method: 'POST', body: JSON.stringify({ refreshToken }) },
        false,
      );

      if (r.ok) {
        const data: any = await r.json();
        await setTokens(data.accessToken, data.refreshToken);
        return true;
      } else {
        // Sadece sunucu açıkça yetkisiz oturum (401/403) dönerse token'ları temizle
        if (r.status === 401 || r.status === 403) {
          await setTokens(null, null);
          notify();
        }
        return false;
      }
    } catch {
      // Geçici ağ kopukluğunda veya sunucuya ulaşılamadığında token'ları silme!
      return false;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

// Auth gerektiren çağrı; 401'de tekilleştirilmiş refresh dener, sonra tekrar dener.
export async function apiFetch<T = any>(path: string, opts: RequestInit = {}): Promise<T> {
  let res = await rawFetch(path, opts, true);
  if (res.status === 401 && refreshToken) {
    const refreshed = await refreshAuthTokens();
    if (refreshed) {
      res = await rawFetch(path, opts, true);
    }
  }
  return parse<T>(res);
}


async function postNoAuth<T = any>(path: string, body: any): Promise<T> {
  const res = await rawFetch(path, { method: 'POST', body: JSON.stringify(body) }, false);
  return parse<T>(res);
}

// ── Auth metotları ──────────────────────────────────────────────
export async function login(email: string, password: string) {
  const data: any = await postNoAuth('/api/auth/login', { email, password });
  await setTokens(data.accessToken, data.refreshToken);
  notify();
  return data;
}

export async function register(email: string, password: string, fullName?: string) {
  const data: any = await postNoAuth('/api/auth/register', { email, password, fullName });
  if (data.accessToken) {
    await setTokens(data.accessToken, data.refreshToken);
    notify();
  }
  return data;
}

export async function loginWithGoogle(): Promise<boolean> {
  const baseUrl = getBackendUrl() || API_BASE_URL;
  const redirectUrl = Linking.createURL('google-auth');
  const authUrl = `${baseUrl}/api/auth/google?platform=mobile&mobile_redirect=${encodeURIComponent(redirectUrl)}`;

  const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUrl);
  if (result.type !== 'success' || !result.url) {
    return false;
  }

  const parsed = Linking.parse(result.url);
  const q = parsed.queryParams || {};
  const errParam = typeof q.auth_error === 'string' ? q.auth_error : null;
  if (errParam) {
    throw new Error(errParam);
  }

  const access = typeof q.accessToken === 'string' ? q.accessToken : null;
  const refresh = typeof q.refreshToken === 'string' ? q.refreshToken : null;

  if (!access || !refresh) {
    throw new Error('Google oturum bilgileri alınamadı, lütfen tekrar deneyin.');
  }

  await setTokens(access, refresh);
  notify();
  return true;
}

export async function verifyEmail(email: string, code: string) {
  const data: any = await postNoAuth('/api/auth/verify-email', { email, code });
  if (data.accessToken) {
    await setTokens(data.accessToken, data.refreshToken);
    notify();
  }
  return data;
}

export async function resendVerificationCode(email: string) {
  return postNoAuth('/api/auth/resend-code', { email });
}

export async function logout() {
  try {
    await apiFetch('/api/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken }) });
  } catch {
    /* yoksay */
  }
  await setTokens(null, null);
  notify();
}

export async function getMe() {
  return apiFetch('/api/auth/me');
}

export async function forgotPassword(email: string) {
  return postNoAuth('/api/auth/forgot-password', { email });
}

export async function updateProfile(patch: {
  fullName?: string;
  analysisFullName?: string | null;
  analysisGivenName?: string | null;
  analysisSurname?: string | null;
  birthDate?: string | null;
  birthTime?: string | null;
  birthCity?: any | null;
  currentCity?: any | null;
}) {
  return apiFetch('/api/auth/profile', { method: 'PATCH', body: JSON.stringify(patch) });
}

export async function changePassword(password: string) {
  return apiFetch('/api/auth/change-password', { method: 'POST', body: JSON.stringify({ password }) });
}

export async function deleteAccount() {
  const res = await apiFetch('/api/auth/profile', { method: 'DELETE' });
  await setTokens(null, null);
  notify();
  return res;
}

// ── Progress metotları ──────────────────────────────────────────
export async function getProgress() {
  return apiFetch('/api/progress');
}
export async function unlockTierRemote(tierId: string) {
  return apiFetch('/api/progress/unlock', { method: 'POST', body: JSON.stringify({ tierId }) });
}
export async function examStart(quizId: string) {
  return apiFetch('/api/progress/exam/start', {
    method: 'POST',
    body: JSON.stringify({ quizId, device: 'mobile' }),
  });
}
// Sınavı bitir: istemci SKOR göndermez, seçtiği cevapları gönderir (sunucu puanlar).
// answers = { [qKey]: seçilenSeçenekMetni }. answers yoksa sadece aktif oturum temizlenir.
export async function examFinish(quizId: string, answers?: Record<string, string>) {
  return apiFetch('/api/progress/exam/finish', {
    method: 'POST',
    body: JSON.stringify({ quizId, answers }),
  });
}

// Tek soruluk anlık geri bildirim (doğru/yanlış + açıklama).
export async function examCheck(quizId: string, qKey: string, answer: string) {
  return apiFetch<{ correct: boolean; correctAnswer: string | null; explanation: string | null }>(
    '/api/exam/check',
    { method: 'POST', body: JSON.stringify({ quizId, qKey, answer }) },
  );
}
