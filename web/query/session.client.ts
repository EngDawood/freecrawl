/**
 * Everything here talks to the worker that serves this page. The login cookie
 * is HttpOnly and scoped to /app, so the page never holds a token.
 */

function redirectToLogin() {
  window.location.assign('/app/login');
}

/** Sends the browser to the login page once the cookie has expired. */
export async function appFetch(input: RequestInfo | URL, init?: RequestInit) {
  const response = await fetch(input, init);
  if (response.status === 401) {
    redirectToLogin();
  }
  return response;
}

export async function login(password: string) {
  const response = await fetch('/app/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  if (!response.ok) {
    // Not every failure is JSON: a worker without its secrets answers in text.
    const text = await response.text();
    let message = text;
    try {
      message = JSON.parse(text).error ?? text;
    } catch {}
    throw new Error(message || `The server answered ${response.status}`);
  }
  window.location.assign('/app');
}

export async function logout() {
  await fetch('/app/logout', { method: 'POST' });
  redirectToLogin();
}
