/**
 * Centralized API client for ScopeGuard AI backend.
 * Never handles or stores secret API keys on the client.
 */

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

function buildUrl(path) {
  return `${API_BASE}${path}`;
}

async function request(path, options = {}) {
  const config = {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  };

  let response;
  try {
    response = await fetch(buildUrl(path), config);
  } catch {
    throw new Error("Unable to reach backend server. Ensure FastAPI is running.");
  }

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");
  const payload = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    if (isJson && payload?.detail) {
      if (Array.isArray(payload.detail)) {
        const msg = payload.detail
          .map((err) => `${err.loc?.slice(-1)[0] || "field"}: ${err.msg}`)
          .join("; ");
        throw new Error(msg);
      }
      throw new Error(String(payload.detail));
    }
    throw new Error(`Request failed with status ${response.status}`);
  }

  return payload;
}

export const api = {
  getHealth: () => request("/api/health"),
  getPresets: () => request("/api/presets"),

  listProjects: ({ search = "", status = "all", domain = "all" } = {}) => {
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (status && status !== "all") params.set("status", status);
    if (domain && domain !== "all") params.set("domain", domain);
    const qs = params.toString();
    return request(`/api/projects${qs ? `?${qs}` : ""}`);
  },

  getProject: (id) => request(`/api/projects/${id}`),
  createProject: (data) =>
    request("/api/projects", { method: "POST", body: JSON.stringify(data) }),
  updateProject: (id, data) =>
    request(`/api/projects/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteProject: (id) => request(`/api/projects/${id}`, { method: "DELETE" }),
  duplicateProject: (id) =>
    request(`/api/projects/${id}/duplicate`, { method: "POST" }),
  analyzeProject: (id, preferredMode = null) =>
    request(`/api/projects/${id}/analyze`, {
      method: "POST",
      body: JSON.stringify(preferredMode ? { preferred_mode: preferredMode } : {}),
    }),

  exportProjectText: async (id, format = "markdown") => {
    const res = await fetch(buildUrl(`/api/projects/${id}/export?format=${format}`));
    if (!res.ok) throw new Error("Failed to export proposal");
    return res.text();
  },

  createRequirement: (projectId, data) =>
    request(`/api/projects/${projectId}/requirements`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateRequirement: (reqId, data) =>
    request(`/api/requirements/${reqId}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deleteRequirement: (reqId) =>
    request(`/api/requirements/${reqId}`, { method: "DELETE" }),

  createRisk: (projectId, data) =>
    request(`/api/projects/${projectId}/risks`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateRisk: (riskId, data) =>
    request(`/api/risks/${riskId}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deleteRisk: (riskId) => request(`/api/risks/${riskId}`, { method: "DELETE" }),

  createClarification: (projectId, data) =>
    request(`/api/projects/${projectId}/clarifications`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateClarification: (qId, data) =>
    request(`/api/clarifications/${qId}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deleteClarification: (qId) =>
    request(`/api/clarifications/${qId}`, { method: "DELETE" }),

  getSettings: () => request("/api/settings"),
  updateSettings: (data) =>
    request("/api/settings", { method: "PUT", body: JSON.stringify(data) }),
};
