const BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";
const KEY = "yoroma_admin_token";

export const tokenStore = {
  get() {
    try {
      return localStorage.getItem(KEY);
    } catch {
      return null;
    }
  },
  set(token) {
    try {
      localStorage.setItem(KEY, token);
    } catch {
      return;
    }
  },
  clear() {
    try {
      localStorage.removeItem(KEY);
    } catch {
      return;
    }
  },
};

export async function api(path, { method = "GET", body } = {}) {
  const token = tokenStore.get();
  const isForm = body instanceof FormData;

  let res;
  try {
    res = await fetch(`${BASE}/api/admin${path}`, {
      method,
      headers: {
        ...(isForm ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: isForm ? body : body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Cannot reach the server. Is the backend running?");
  }

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    if (res.status === 401 && token && path !== "/auth/login") {
      tokenStore.clear();
      window.dispatchEvent(new Event("admin:logout"));
    }
    const err = new Error(data?.message || "Something went wrong");
    err.status = res.status;
    throw err;
  }

  return data;
}