const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/+$/, '');

export async function api(path, { negocioId, ...options } = {}) {
  const headers = new Headers(options.headers || {});
  if (negocioId) headers.set('X-Negocio-Id', negocioId);
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const requestUrl = `${API_URL}${path}`;
  let response;
  try {
    response = await fetch(requestUrl, { ...options, headers, credentials: 'include' });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error(
      `No se pudo conectar con la API en ${requestUrl}. Verifica que el backend esté activo y que VITE_API_URL sea correcto.`,
    );
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const requestError = new Error(payload?.error || `Error HTTP ${response.status}`);
    requestError.status = response.status;
    requestError.code = payload?.code;
    throw requestError;
  }
  return payload;
}

export const apiUrl = API_URL;
export const assetUrl = (path) => (
  path && path.startsWith('/uploads/') ? `${API_URL}${path}` : path
);
