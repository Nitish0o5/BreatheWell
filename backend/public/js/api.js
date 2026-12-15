window.BW_API = (function () {
  const TOKEN_KEY = "bw_auth_token";

  function getToken() {
    return localStorage.getItem(TOKEN_KEY);
  }

  function setToken(token) {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  }

  async function request(path, options = {}) {
    const headers = Object.assign({ "Content-Type": "application/json" }, options.headers || {});
    const token = getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const res = await fetch(path, Object.assign({}, options, { headers }));
    const contentType = res.headers.get("Content-Type") || "";
    const payload = contentType.includes("application/json") ? await res.json() : await res.text();
    if (!res.ok) {
      const msg = (payload && payload.error) || `Request failed (${res.status})`;
      const err = new Error(msg);
      err.status = res.status;
      throw err;
    }
    return payload;
  }

  return {
    getToken,
    setToken,
    register: (data) => request("/api/auth/register", { method: "POST", body: JSON.stringify(data) }),
    login: (email, password) => request("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
    demoLogin: () => request("/api/auth/demo", { method: "POST" }),
    logout: () => request("/api/auth/logout", { method: "POST" }),
    getDashboard: () => request("/api/dashboard"),
    updateProfile: (data) => request("/api/profile", { method: "PUT", body: JSON.stringify(data) }),
    createCheckin: (data) => request("/api/checkins", { method: "POST", body: JSON.stringify(data) }),
    logExercise: (data) => request("/api/exercises", { method: "POST", body: JSON.stringify(data) }),
    completeEducation: (moduleId) => request("/api/education/complete", { method: "POST", body: JSON.stringify({ module_id: moduleId }) }),
    sendPhysioMessage: (data) => request("/api/physio/messages", { method: "POST", body: JSON.stringify(data) }),
    downloadCsvReport: async () => {
      const token = getToken();
      const res = await fetch("/api/progress/export", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error("Failed to export CSV");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "breathewell-progress-report.csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    },
  };
})();
