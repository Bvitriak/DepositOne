interface ApiRequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: string;
  expectedStatuses?: readonly number[];
  silent?: boolean;
}

interface ApiErrorResponse {
  error?: string;
  deletable?: boolean;
}

interface AccessTokenResponse {
  access_token: string;
}

type AuthRequestBodies = {
  "/api/login": { email: string; password: string };
  "/api/register": { username: string; email: string; password: string };
  "/api/reset-password/check": { email: string };
  "/api/reset-password/confirm": { email: string; password: string };
};

async function readApiJson<T>(response: Response): Promise<T> {
  const data: unknown = await response.json();
  return data as T;
}

function goToError(code: number) {
  window.location.href = "/pages/error/error.html?code=" + code;
}

function goToLogin() {
  localStorage.removeItem("access_token");
  window.location.href = "/pages/auth/login.html";
}

async function apiRequest(path: string, settings: ApiRequestOptions = {}): Promise<Response | null> {
  const token = localStorage.getItem("access_token");
  if (!token) {
    goToLogin();
    return null;
  }
  const headers: Record<string, string> = { Authorization: "Bearer " + token };
  if (settings.body) {
    headers["Content-Type"] = "application/json";
  }
  let response;
  try {
    response = await fetch(path, { method: settings.method, headers: headers, body: settings.body });
  } catch {
    if (!settings.silent) {
      goToError(503);
    }
    return null;
  }
  if (response.status === 401) {
    goToLogin();
    return null;
  }
  const expected = settings.expectedStatuses || [];
  if (response.ok || expected.includes(response.status)) {
    return response;
  }
  if (!settings.silent) {
    goToError(response.status);
  }
  return null;
}

async function apiRead<T>(path: string, options?: ApiRequestOptions): Promise<T | null> {
  const response = await apiRequest(path, options);
  if (!response) {
    return null;
  }
  return readApiJson<T>(response);
}

async function apiReadItem<T>(path: string, listUrl: string): Promise<T | null> {
  const response = await apiRequest(path, { expectedStatuses: [404] });
  if (!response) {
    return null;
  }
  if (response.status === 404) {
    window.location.href = listUrl;
    return null;
  }
  return readApiJson<T>(response);
}

async function publicPost<P extends keyof AuthRequestBodies>(path: P, body: AuthRequestBodies[P]): Promise<Response | null> {
  let response;
  try {
    response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    goToError(503);
    return null;
  }
  if (response.status >= 500) {
    goToError(response.status);
    return null;
  }
  return response;
}
