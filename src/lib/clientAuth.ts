/**
 * Client-side authenticated fetch wrapper.
 * Automatically injects the Samar session token into outgoing requests.
 */
export function getAuthHeaders(extraHeaders: Record<string, string> = {}): Record<string, string> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('samar_token') || '' : '';
  return {
    ...extraHeaders,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

let isLoggingOut = false;

export async function authFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('samar_token') || '' : '';
  const headers = new Headers(init.headers || {});
  
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(input, { ...init, headers });

  // If server reports unauthorized (expired session token or revoked PIN), reset client cleanly
  if (res.status === 401 && typeof window !== 'undefined' && !isLoggingOut) {
    isLoggingOut = true;
    localStorage.removeItem('samar_user');
    localStorage.removeItem('samar_role');
    localStorage.removeItem('samar_token');
    window.location.reload();
  }

  return res;
}
