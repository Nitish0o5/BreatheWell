import type { AuthResponse, Checkin, Dashboard, ExerciseLog, Patient, PhysioMessage } from './types';

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:8080').replace(/\/$/, '');
const TIMEOUT_MS = 15000;

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

let authToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export function getAuthToken() {
  return authToken;
}
export function setAuthToken(token: string | null) {
  authToken = token;
}
export function setUnauthorizedHandler(fn: (() => void) | null) {
  onUnauthorized = fn;
}

async function request<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${API_URL}${path}`, {
      method: init.method ?? 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: controller.signal,
    });
    const isJson = (res.headers.get('Content-Type') ?? '').includes('application/json');
    const payload = isJson ? await res.json() : await res.text();
    if (!res.ok) {
      // A 401 while holding a token means the session expired/was revoked.
      // (Login failures are also 401 but carry no token.)
      if (res.status === 401 && authToken) onUnauthorized?.();
      throw new ApiError((isJson && payload?.error) || `Request failed (${res.status})`, res.status);
    }
    return payload as T;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    if (e instanceof Error && e.name === 'AbortError') throw new ApiError('The server took too long to respond.', 0);
    throw new ApiError('Could not reach the server. Check your connection.', 0);
  } finally {
    clearTimeout(timer);
  }
}

// Writes (POST/PUT) must never be retried automatically: the backend is not idempotent.
export const api = {
  login: (email: string, password: string) =>
    request<AuthResponse>('/api/auth/login', { method: 'POST', body: { email, password } }),
  register: (data: Record<string, unknown>) =>
    request<AuthResponse>('/api/auth/register', { method: 'POST', body: data }),
  logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
  dashboard: () => request<Dashboard>('/api/dashboard'),
  updateProfile: (data: Record<string, unknown>) =>
    request<{ patient: Patient }>('/api/profile', { method: 'PUT', body: data }),
  sendPhysioMessage: (data: { subject: string; message: string; urgency: 'routine' | 'urgent' }) =>
    request<{ message: PhysioMessage }>('/api/physio/messages', { method: 'POST', body: data }),
  completeEducation: (moduleId: string) =>
    request<{ completed_education: string[] }>('/api/education/complete', {
      method: 'POST',
      body: { module_id: moduleId },
    }),
  logExercise: (data: Record<string, unknown>) =>
    request<{ log: ExerciseLog }>('/api/exercises', { method: 'POST', body: data }),
  createCheckin: (data: Record<string, unknown>) =>
    request<{ checkin: Checkin }>('/api/checkins', { method: 'POST', body: data }),
};
