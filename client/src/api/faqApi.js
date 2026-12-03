const API = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
const DB_KEY = "yoroma_faq_db";
const KEY_STORE = "yoroma_admin_key";

export const usingMock = !API;

export const getAdminKey = () => sessionStorage.getItem(KEY_STORE) || "";
export const setAdminKey = (k) => sessionStorage.setItem(KEY_STORE, k);
export const clearAdminKey = () => sessionStorage.removeItem(KEY_STORE);

async function request(path, { method = "GET", body, admin = false } = {}) {
  const headers = {};
  if (body) headers["Content-Type"] = "application/json";
  if (admin) headers["x-admin-key"] = getAdminKey();

  let res;
  try {
    res = await fetch(`${API}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    throw new Error("Cannot reach the server. Please try again.");
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || "Something went wrong.");
    err.status = res.status;
    throw err;
  }
  return data;
}

const readDb = () => {
  try {
    return JSON.parse(localStorage.getItem(DB_KEY) || "[]");
  } catch (e) {
    return [];
  }
};
const writeDb = (rows) => localStorage.setItem(DB_KEY, JSON.stringify(rows));
const later = (value) => new Promise((r) => setTimeout(() => r(value), 250));

const mockError = (message, status = 400) => {
  const err = new Error(message);
  err.status = status;
  return err;
};

export async function fetchApprovedFaqs() {
  if (usingMock) {
    const rows = readDb()
      .filter((f) => f.status === "approved")
      .map((f) => ({
        id: f.id,
        question: f.question,
        answer: f.answer,
        group: f.group,
        createdAt: f.createdAt,
      }));
    return later(rows);
  }
  return request("/api/faqs");
}

export async function submitQuestion({ question, userName, contact, website }) {
  if (usingMock) {
    if (website) return later({ ok: true });
    const rows = readDb();
    rows.push({
      id: `m-${Date.now()}`,
      question: question.trim(),
      answer: "",
      status: "pending",
      userName: (userName || "").trim(),
      contact: (contact || "").trim(),
      group: "community",
      createdAt: new Date().toISOString(),
    });
    writeDb(rows);
    return later({ ok: true });
  }
  return request("/api/faqs", {
    method: "POST",
    body: { question, userName, contact, website },
  });
}

export async function adminListFaqs(status) {
  if (usingMock) {
    const rows = readDb();
    const counts = { pending: 0, approved: 0, rejected: 0 };
    rows.forEach((r) => {
      counts[r.status] += 1;
    });
    const items = rows
      .filter((r) => !status || status === "all" || r.status === status)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return later({ items, counts });
  }
  return request(`/api/admin/faqs?status=${status || "all"}`, { admin: true });
}

export async function adminUpdateFaq(id, patch) {
  if (usingMock) {
    const rows = readDb();
    const row = rows.find((r) => r.id === id);
    if (!row) throw mockError("Question not found.", 404);
    const next = { ...row, ...patch };
    if (next.status === "approved" && !String(next.answer || "").trim()) {
      throw mockError("Write an answer before publishing.");
    }
    Object.assign(row, next);
    writeDb(rows);
    return later(row);
  }
  return request(`/api/admin/faqs/${id}`, {
    method: "PATCH",
    body: patch,
    admin: true,
  });
}

export async function adminDeleteFaq(id) {
  if (usingMock) {
    writeDb(readDb().filter((r) => r.id !== id));
    return later({ ok: true });
  }
  return request(`/api/admin/faqs/${id}`, { method: "DELETE", admin: true });
}