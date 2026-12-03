// Client for languages-api (the central API shared by all the language sites).
// Authentication is the shared session cookie set by the auth service, so every call sends
// credentials; there are no tokens to manage here.

import language from '@language';

// Where the API lives. Empty means "no account sync": the app works from localStorage only.
export const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

async function request(path, { method = 'GET', body } = {}) {
  const res = await fetch(`${API_URL}/languages/${language.code}/piles${path}`, {
    method,
    credentials: 'include',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const error = new Error(`API ${method} ${path || '/'} failed: ${res.status}`);
    error.status = res.status; // 401 means the session has expired
    throw error;
  }
  return res.json();
}

const verbPath = verb => '/' + encodeURIComponent(verb);

export const api = {
  // -> { "être": "always", ... }
  listPiles: () => request('').then(data => data.piles),
  setPile: (verb, pile) => request(verbPath(verb), { method: 'PUT', body: { pile } }),
  removePile: verb => request(verbPath(verb), { method: 'DELETE' }),
  clearPiles: () => request('', { method: 'DELETE' }),
  // Adds verbs the account doesn't have yet; existing server piles win.
  importPiles: piles => request('/import', { method: 'POST', body: { piles } }),
};
