const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1").replace(/\/+$/, "");

export const SERVER_DOWN = "Can't reach the server. It may be starting up, so wait a minute and try again.";

export class SessionExpiredError extends Error {}

function saveTokens(data: { access_token: string; refresh_token: string }): void {
  localStorage.setItem("access_token", data.access_token);
  localStorage.setItem("refresh_token", data.refresh_token);
}

export function clearTokens(): void {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
}

async function request(path: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(`${API_BASE_URL}${path}`, init);
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new Error(SERVER_DOWN);
  }
}

function postJson(path: string, body: unknown, signal?: AbortSignal): Promise<Response> {
  return request(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal
  });
}

export async function login(username: string, password: string): Promise<void> {
  const response = await postJson("/auth/login", { username, password });
  if (response.status === 401) throw new Error("That username and password don't match.");
  if (!response.ok) throw new Error(`Login failed (error ${response.status}). Try again.`);
  saveTokens(await response.json());
}

/** Access tokens last 15 minutes; swap the refresh token for a new pair. */
async function refreshSession(signal: AbortSignal): Promise<void> {
  const refreshToken = localStorage.getItem("refresh_token");
  if (!refreshToken) throw new SessionExpiredError();
  const response = await postJson("/auth/refresh", { refresh_token: refreshToken }, signal);
  if (response.status === 401) throw new SessionExpiredError();
  if (!response.ok) throw new Error(`Couldn't renew your login (error ${response.status}). Try again.`);
  saveTokens(await response.json());
}

export async function streamChatCompletion(
  formData: FormData,
  signal: AbortSignal
): Promise<ReadableStream<Uint8Array>> {
  const send = () =>
    request("/chats/completion", {
      method: "POST",
      body: formData,
      signal,
      headers: { Authorization: `Bearer ${localStorage.getItem("access_token") ?? ""}` }
    });

  let response = await send();
  if (response.status === 401) {
    await refreshSession(signal);
    response = await send();
    if (response.status === 401) throw new SessionExpiredError();
  }
  if (response.status === 429) {
    throw new Error("You've sent 10 messages in a minute, which is the limit. Wait a moment, then try again.");
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const detail = typeof body?.detail === "string" ? body.detail : `error ${response.status}`;
    throw new Error(`The server didn't accept that message: ${detail}.`);
  }
  if (!response.body) throw new Error("The server sent an empty reply. Try again.");
  return response.body;
}
