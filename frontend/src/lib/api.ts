const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

async function fetchJSON<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  if (!res.ok) {
    const error = await res.text();
    throw new Error(`API Error ${res.status}: ${error}`);
  }
  return res.json();
}

// Users
export const createUser = (data: Record<string, unknown>) =>
  fetchJSON('/api/users', { method: 'POST', body: JSON.stringify(data) });

export const getUsers = () => fetchJSON<unknown[]>('/api/users');

export const getUser = (id: string) => fetchJSON(`/api/users/${id}`);

export const updateUser = (id: string, data: Record<string, unknown>) =>
  fetchJSON(`/api/users/${id}`, { method: 'PUT', body: JSON.stringify(data) });

export const updateUserStyle = (id: string, data: Record<string, unknown>) =>
  fetchJSON(`/api/users/${id}/style`, { method: 'PUT', body: JSON.stringify(data) });

// Meetings
export const createMeeting = (data: Record<string, unknown>) =>
  fetchJSON('/api/meetings', { method: 'POST', body: JSON.stringify(data) });

export const getMeetings = (userId?: string) =>
  fetchJSON(`/api/meetings${userId ? `?user_id=${userId}` : ''}`);

export const getMeeting = (id: string) => fetchJSON(`/api/meetings/${id}`);

// Mock Sessions
export const getTemplates = () => fetchJSON<unknown[]>('/api/mock/templates');

export const createMockSession = (data: Record<string, unknown>) =>
  fetchJSON('/api/mock/sessions', { method: 'POST', body: JSON.stringify(data) });

export const getMockSessions = (userId?: string) =>
  fetchJSON(`/api/mock/sessions${userId ? `?user_id=${userId}` : ''}`);

export const getMockSession = (id: string) => fetchJSON(`/api/mock/sessions/${id}`);

export const endMockSession = (id: string) =>
  fetchJSON(`/api/mock/sessions/${id}/end`, { method: 'POST' });

export const getSessionMessages = (id: string) =>
  fetchJSON(`/api/mock/sessions/${id}/messages`);

// WebSocket URL
export const getWSUrl = (sessionId: string) => {
  const wsBase = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000').replace('http', 'ws');
  return `${wsBase}/ws/mock/${sessionId}`;
};
