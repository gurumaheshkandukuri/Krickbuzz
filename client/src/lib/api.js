const API_BASE = (import.meta.env.VITE_API_URL || '')
  .trim()
  .replace(/\/+$/, '')
  .replace(/\/api$/, '');

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function apiFetch(path, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, data.error || `Request failed (${res.status})`);
  }
  return data;
}

export function signup({ email, password, name }) {
  return apiFetch('/api/auth/signup', {
    method: 'POST',
    body: { email, password, name },
  });
}

export function login({ email, password }) {
  return apiFetch('/api/auth/login', {
    method: 'POST',
    body: { email, password },
  });
}

export function getMatches() {
  return apiFetch('/api/matches');
}

export function getBalls(matchId, since = 0) {
  return apiFetch(`/api/matches/${encodeURIComponent(matchId)}/balls?since=${since}`);
}

export function simulateBall(matchId, token, payload = {}) {
  return apiFetch(`/api/matches/${encodeURIComponent(matchId)}/simulate`, {
    method: 'POST',
    body: payload,
    token,
  });
}

export function submitPrediction(matchId, token, { innings, over, bucket }) {
  return apiFetch(`/api/matches/${encodeURIComponent(matchId)}/predictions`, {
    method: 'POST',
    body: { innings, over, bucket },
    token,
  });
}

export function getLeaderboard(matchId) {
  return apiFetch(`/api/matches/${encodeURIComponent(matchId)}/leaderboard`);
}

export function getChatMessages(matchId) {
  return apiFetch(`/api/matches/${encodeURIComponent(matchId)}/chat`);
}

export function sendChatMessage(matchId, token, text) {
  return apiFetch(`/api/matches/${encodeURIComponent(matchId)}/chat`, {
    method: 'POST',
    body: { text },
    token,
  });
}

export function askMatch(matchId, question) {
  return apiFetch(`/api/matches/${encodeURIComponent(matchId)}/ask`, {
    method: 'POST',
    body: { question },
  });
}
