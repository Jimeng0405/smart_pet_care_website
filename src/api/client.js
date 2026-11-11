// Calls the Express backend /admin routes with the admin's Firebase ID token.
// Every backend response is { code, msg, data } ; a failed one throws ApiError(msg).

import { auth } from '../firebase';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

// called when the backend says the token is bad or the user is not an admin (set by AuthContext)
let onUnauthorized = () => {};
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

function queryString(params) {
  if (!params) return '';
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.append(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}

export async function request(method, path, { params, body } = {}) {
  const user = auth.currentUser;
  if (!user) throw new ApiError('Not signed in', 401);
  // the SDK refreshes the token when it is about to expire
  const token = await user.getIdToken();
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/admin${path}${queryString(params)}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Is the backend running?', 0);
  }
  let json = null;
  try {
    json = await response.json();
  } catch {
    // not JSON (exp : a proxy error page)
  }
  if (!response.ok) {
    const message = json?.msg || `Request failed (${response.status})`;
    if (response.status === 401 || response.status === 403) onUnauthorized(message, response.status);
    throw new ApiError(message, response.status);
  }
  return json ? json.data : null;
}

export const api = {
  get: (path, params) => request('GET', path, { params }),
  post: (path, body) => request('POST', path, { body: body ?? {} }),
  put: (path, body) => request('PUT', path, { body: body ?? {} }),
  patch: (path, body) => request('PATCH', path, { body: body ?? {} }),
  del: (path) => request('DELETE', path),
};

// photos saved by the backend are relative ('uploads/listings/x.jpg') ; seeded ones are full urls
export function photoUrl(url) {
  if (!url) return null;
  return /^https?:\/\//.test(url) ? url : `${API_BASE_URL}/${url.replace(/^\/+/, '')}`;
}
