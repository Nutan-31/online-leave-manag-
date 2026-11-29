// Everything that talks to the Spring Boot backend lives here.
// In dev, Vite proxies /api -> http://localhost:8080 (see vite.config.js).
// For a separately hosted build, set VITE_API_URL (e.g. https://my-server.com).
const BASE = import.meta.env.VITE_API_URL || '';
const KEY = 'lms.session';

export const session = {
  get() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } },
  set(v) { localStorage.setItem(KEY, JSON.stringify(v)); },
  clear() { localStorage.removeItem(KEY); },
};

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

async function request(path, { method = 'GET', body } = {}) {
  const s = session.get();
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (s?.token) headers.Authorization = `Bearer ${s.token}`;

  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method, headers, body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Is the Spring Boot backend running on port 8080?', 0);
  }

  const text = await res.text();
  let data = null;
  if (text) { try { data = JSON.parse(text); } catch { data = text; } }

  if (!res.ok) {
    if (res.status === 401 && path !== '/auth/login') onUnauthorized();
    const extra = Object.values(data?.fieldErrors || {}).join(' · ');
    const msg = (data && data.message) || res.statusText || 'Something went wrong';
    throw new ApiError(extra ? `${msg} — ${extra}` : msg, res.status);
  }
  return data;
}

export const api = {
  get: (p) => request(p),
  post: (p, body) => request(p, { method: 'POST', body: body ?? {} }),
  put: (p, body) => request(p, { method: 'PUT', body }),
};

/* ---------- small helpers used all over the UI ---------- */
export const num = (n) => (n === null || n === undefined ? '—' : String(Number(n)));

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const fmtDate = (d) => {
  if (!d) return '—';
  const [y, m, day] = String(d).slice(0, 10).split('-').map(Number);
  return `${day} ${MONTHS[m - 1]} ${y}`;
};
export const fmtDateTime = (d) => {
  if (!d) return '—';
  const t = new Date(d);
  const hh = String(t.getHours()).padStart(2, '0');
  const mm = String(t.getMinutes()).padStart(2, '0');
  return `${fmtDate(String(d).slice(0, 10))}, ${hh}:${mm}`;
};
export const label = (s) => (s ? s.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase()) : '');
