import { API_BASE_URL } from './config.js';
import { handleExpiredSession } from './auth.js';

/**
 * Pembungkus fetch terpusat untuk seluruh request ke FlipPlay REST API.
 * Otomatis melampirkan Bearer Token, Accept JSON, dan menangani 401/error.
 */
export async function apiFetch(endpoint, options = {}) {
  const token = localStorage.getItem('token');
  const headers = {
    Accept: 'application/json',
    ...options.headers,
  };

  if (!(options.body instanceof FormData) && options.body) {
    headers['Content-Type'] = 'application/json';
  }

  if (token && !options.skipAuthHeader) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });
  } catch {
    const err = new Error('Tidak dapat terhubung ke server API. Pastikan backend Laravel sedang berjalan.');
    err.status = 0;
    throw err;
  }

  if (response.status === 401 && !options.skipAuthRedirect) {
    handleExpiredSession();
    const err = new Error('Sesi kamu telah berakhir, silakan login kembali.');
    err.status = 401;
    throw err;
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    const error = new Error(errorBody?.message || `Permintaan gagal diproses (kode ${response.status}).`);
    error.status = response.status;
    error.body = errorBody;
    throw error;
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}
