/**
 * Thin Fetch wrapper: attaches JWT and unwraps JSON errors.
 */
(function (global) {
  const API_BASE = '';

  function getToken() {
    return localStorage.getItem('sdms_token');
  }

  function setToken(t) {
    if (t) localStorage.setItem('sdms_token', t);
    else localStorage.removeItem('sdms_token');
  }

  function getUser() {
    try {
      return JSON.parse(localStorage.getItem('sdms_user') || 'null');
    } catch {
      return null;
    }
  }

  function setUser(u) {
    if (u) localStorage.setItem('sdms_user', JSON.stringify(u));
    else localStorage.removeItem('sdms_user');
  }

  function logout() {
    setToken(null);
    setUser(null);
    window.location.href = 'index.html';
  }

  async function api(path, options = {}) {
    const headers = { Accept: 'application/json', ...options.headers };
    const token = getToken();
    if (token) headers.Authorization = 'Bearer ' + token;
    if (options.body && !(options.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    const res = await fetch(API_BASE + path, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) {
      if (token) {
        logout();
        throw new Error('Session expired. Please sign in again.');
      }
      const msg = data.error || 'Unauthorized';
      throw new Error(msg);
    }
    if (!res.ok) {
      const msg = data.error || res.statusText || 'Request failed';
      throw new Error(msg);
    }
    return data;
  }

  global.SDMS = { api, getToken, setToken, getUser, setUser, logout };
})(typeof window !== 'undefined' ? window : global);
