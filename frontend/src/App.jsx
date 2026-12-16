import { useEffect, useState } from "react";

const BASE_URL = "https://job-application-tracker-api-zid6.onrender.com";
const API_URL = `${BASE_URL}/applications`;

const STATUS_STYLES = {
  Applied: { bg: "#0c4a6e", color: "#7dd3fc", border: "#0284c7" },
  "OA/Test": { bg: "#78350f", color: "#fde68a", border: "#d97706" },
  Interview: { bg: "#4c1d95", color: "#ddd6fe", border: "#7c3aed" },
  Offer: { bg: "#14532d", color: "#86efac", border: "#16a34a" },
  Rejected: { bg: "#7f1d1d", color: "#fca5a5", border: "#dc2626" },
};

const EMPTY_FORM = {
  company: "",
  role: "",
  status: "Applied",
  location: "",
  jobLink: "",
  notes: "",
};

const inputStyle = {
  padding: "11px 13px",
  borderRadius: "8px",
  border: "1px solid #334155",
  backgroundColor: "#0f172a",
  color: "#f8fafc",
  fontSize: "14px",
  outline: "none",
  width: "100%",
  boxSizing: "border-box",
};

function getSafeUrl(url = "") {
  const trimmed = url.trim();
  if (!trimmed) return "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function Footer() {
  const socials = [
    { label: "GitHub", href: "https://github.com/Arijittatai" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/arijit-gantait" },
    { label: "Instagram", href: "https://www.instagram.com/_arijitgantait_" },
  ];

  return (
    <footer
      style={{
        maxWidth: "840px",
        margin: "44px auto 0",
        paddingTop: "20px",
        borderTop: "1px solid #1e293b",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: "12px",
        flexWrap: "wrap",
        fontSize: "13px",
        color: "#94a3b8",
      }}
    >
      <div>© {new Date().getFullYear()} Arijit Gantait. All rights reserved.</div>

      <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
        {socials.map((item) => (
          <a
            key={item.label}
            href={item.href}
            target="_blank"
            rel="noreferrer"
            style={{
              color: "#94a3b8",
              textDecoration: "none",
              fontWeight: 500,
            }}
          >
            {item.label}
          </a>
        ))}
      </div>
    </footer>
  );
}

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem("token") || "");
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("user");
    return saved ? JSON.parse(saved) : null;
  });

  // Auth form state
  const [authMode, setAuthMode] = useState("login"); // "login" | "signup"
  const [authForm, setAuthForm] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Tracker state
  const [applications, setApplications] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [banner, setBanner] = useState("");

  function showBanner(message) {
    setBanner(message);
    setTimeout(() => {
      setBanner((prev) => (prev === message ? "" : prev));
    }, 3000);
  }

  function authHeaders(includeJson = false) {
    const headers = { Authorization: `Bearer ${token}` };
    if (includeJson) headers["Content-Type"] = "application/json";
    return headers;
  }

  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setToken("");
    setUser(null);
    setApplications([]);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError("");
    setBanner("");
  }

  async function handleAuthSubmit(e) {
    e.preventDefault();
    setError("");

    const endpoint = authMode === "signup" ? "/auth/signup" : "/auth/login";
    const payload =
      authMode === "signup"
        ? authForm
        : { email: authForm.email, password: authForm.password };

    try {
      setAuthSubmitting(true);
      const res = await fetch(`${BASE_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const contentType = res.headers.get("content-type") || "";
      const data = contentType.includes("application/json")
        ? await res.json()
        : { error: `Server returned status ${res.status} (non-JSON response).` };

      if (!res.ok) throw new Error(data.error || "Authentication failed.");

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
      setAuthForm({ name: "", email: "", password: "" });
    } catch (err) {
      setError(err.message);
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function fetchApplications() {
    if (!token) return;
    try {
      setLoading(true);
      setError("");
      const res = await fetch(API_URL, {
        headers: authHeaders(),
      });
      if (res.status === 401) {
        handleLogout();
        setError("Session expired. Please log in again.");
        return;
      }
      if (!res.ok) throw new Error("Failed to load applications.");
      const data = await res.json();
      setApplications(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) {
      fetchApplications();
    }
  }, [token]);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function handleStartEdit(appItem) {
    setEditingId(appItem._id);
    setForm({
      company: appItem.company || "",
      role: appItem.role || "",
      status: appItem.status || "Applied",
      location: appItem.location || "",
      jobLink: appItem.jobLink || "",
      notes: appItem.notes || "",
    });
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleCancelEdit() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.company.trim() || !form.role.trim()) {
      setError("Company and Role are both required.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");

      if (editingId) {
        const res = await fetch(`${API_URL}/${editingId}`, {
          method: "PATCH",
          headers: authHeaders(true),
          body: JSON.stringify(form),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to update application.");

        setApplications((prev) =>
          prev.map((item) => (item._id === editingId ? data : item))
        );
        setEditingId(null);
        setForm(EMPTY_FORM);
        showBanner("Application updated successfully.");
      } else {
        const res = await fetch(API_URL, {
          method: "POST",
          headers: authHeaders(true),
          body: JSON.stringify(form),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to save application.");

        setApplications((prev) => [data, ...prev]);
        setForm(EMPTY_FORM);
        showBanner("Application added.");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(id, newStatus) {
    try {
      setError("");
      const res = await fetch(`${API_URL}/${id}`, {
        method: "PATCH",
        headers: authHeaders(true),
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update status.");

      setApplications((prev) =>
        prev.map((item) => (item._id === id ? data : item))
      );
      showBanner(`Status updated to ${newStatus}.`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    try {
      setError("");
      const res = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete application.");

      setApplications((prev) => prev.filter((item) => item._id !== id));
      if (editingId === id) {
        handleCancelEdit();
      }
      showBanner("Application deleted.");
    } catch (err) {
      setError(err.message);
    }
  }

  const filteredApplications = applications.filter((item) => {
    const matchesStatus =
      statusFilter === "All" || item.status === statusFilter;

    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.company.toLowerCase().includes(q) ||
      item.role.toLowerCase().includes(q) ||
      (item.location || "").toLowerCase().includes(q);

    return matchesStatus && matchesSearch;
  });

  const counts = {
    Total: applications.length,
    Applied: applications.filter((item) => item.status === "Applied").length,
    "OA/Test": applications.filter((item) => item.status === "OA/Test").length,
    Interview: applications.filter((item) => item.status === "Interview").length,
    Offer: applications.filter((item) => item.status === "Offer").length,
    Rejected: applications.filter((item) => item.status === "Rejected").length,
  };

  if (!token) {
    return (
      <div
        style={{
          minHeight: "100vh",
          backgroundColor: "#0b1120",
          color: "#f1f5f9",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px 16px",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: "420px",
            backgroundColor: "#111827",
            border: "1px solid #1e293b",
            borderRadius: "14px",
            padding: "24px",
          }}
        >
          <h1 style={{ marginTop: 0, marginBottom: "8px", fontSize: "26px" }}>
            Job Application Tracker
          </h1>
          <p style={{ marginTop: 0, marginBottom: "20px", color: "#94a3b8" }}>
            {authMode === "login"
              ? "Sign in to view and manage your job applications."
              : "Create an account to start tracking your applications."}
          </p>

          <form
            onSubmit={handleAuthSubmit}
            style={{ display: "grid", gap: "12px" }}
          >
            {authMode === "signup" && (
              <input
                type="text"
                placeholder="Full Name"
                value={authForm.name}
                onChange={(e) =>
                  setAuthForm((prev) => ({ ...prev, name: e.target.value }))
                }
                required
                style={inputStyle}
              />
            )}

            <input
              type="email"
              placeholder="Email address"
              value={authForm.email}
              onChange={(e) =>
                setAuthForm((prev) => ({ ...prev, email: e.target.value }))
              }
              required
              style={inputStyle}
            />

            <input
              type="password"
              placeholder="Password (min 6 characters)"
              value={authForm.password}
              onChange={(e) =>
                setAuthForm((prev) => ({ ...prev, password: e.target.value }))
              }
              required
              minLength={6}
              style={inputStyle}
            />

            {error && (
              <p style={{ color: "#f87171", margin: 0, fontSize: "14px" }}>
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={authSubmitting}
              style={{
                padding: "11px 16px",
                borderRadius: "8px",
                border: "none",
                backgroundColor: "#2563eb",
                color: "#ffffff",
                fontWeight: 600,
                fontSize: "14px",
                cursor: "pointer",
                marginTop: "4px",
              }}
            >
              {authSubmitting
                ? "Please wait..."
                : authMode === "login"
                ? "Sign In"
                : "Create Account"}
            </button>
          </form>

          <div style={{ marginTop: "16px", fontSize: "14px", color: "#94a3b8" }}>
            {authMode === "login" ? (
              <>
                Don&apos;t have an account?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setAuthMode("signup");
                  }}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#38bdf8",
                    fontWeight: 600,
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  Sign up
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setAuthMode("login");
                  }}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#38bdf8",
                    fontWeight: 600,
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  Sign in
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "#0b1120",
        color: "#f1f5f9",
        padding: "40px 16px",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      <div style={{ maxWidth: "840px", margin: "0 auto" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: "12px",
            flexWrap: "wrap",
            marginBottom: "24px",
          }}
        >
          <div>
            <h1
              style={{
                marginTop: 0,
                marginBottom: "8px",
                lineHeight: 1.2,
                fontSize: "34px",
                color: "#f8fafc",
              }}
            >
              Job Application Tracker
            </h1>
            <p
              style={{
                marginTop: 0,
                marginBottom: 0,
                lineHeight: 1.5,
                color: "#94a3b8",
                fontSize: "15px",
              }}
            >
              {user?.name ? `Welcome, ${user.name} — ` : ""}Track roles, interview
              stages, job links, and notes in one place.
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            style={{
              padding: "8px 14px",
              borderRadius: "8px",
              border: "1px solid #334155",
              backgroundColor: "#111827",
              color: "#e2e8f0",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Sign Out
          </button>
        </div>

        {banner && (
          <div
            style={{
              marginBottom: "18px",
              padding: "10px 14px",
              borderRadius: "10px",
              backgroundColor: "#052e16",
              border: "1px solid #16a34a",
              color: "#86efac",
              fontSize: "14px",
              fontWeight: 500,
            }}
          >
            {banner}
          </div>
        )}

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
            gap: "12px",
            marginBottom: "24px",
          }}
        >
          {Object.entries(counts).map(([label, value]) => (
            <div
              key={label}
              style={{
                backgroundColor: "#111827",
                border: "1px solid #1e293b",
                borderRadius: "12px",
                padding: "14px 16px",
              }}
            >
              <div style={{ fontSize: "13px", color: "#94a3b8" }}>{label}</div>
              <div
                style={{
                  fontSize: "24px",
                  fontWeight: 700,
                  marginTop: "6px",
                  color: "#38bdf8",
                }}
              >
                {value}
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          style={{
            display: "grid",
            gap: "12px",
            marginBottom: "28px",
            backgroundColor: "#111827",
            border: editingId ? "1px solid #2563eb" : "1px solid #1e293b",
            borderRadius: "14px",
            padding: "20px",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <h2 style={{ margin: 0, fontSize: "17px", color: "#f8fafc" }}>
              {editingId ? "Edit Application" : "Add New Application"}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={handleCancelEdit}
                style={{
                  padding: "6px 12px",
                  borderRadius: "8px",
                  border: "1px solid #475569",
                  backgroundColor: "transparent",
                  color: "#cbd5e1",
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                Cancel Edit
              </button>
            )}
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "12px",
            }}
          >
            <input
              type="text"
              name="company"
              placeholder="Company Name (e.g. TCS, Infosys)"
              value={form.company}
              onChange={handleChange}
              required
              style={inputStyle}
            />
            <input
              type="text"
              name="role"
              placeholder="Role (e.g. MERN Developer)"
              value={form.role}
              onChange={handleChange}
              required
              style={inputStyle}
            />
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: "12px",
            }}
          >
            <select
              name="status"
              value={form.status}
              onChange={handleChange}
              style={inputStyle}
            >
              <option value="Applied">Applied</option>
              <option value="OA/Test">OA/Test</option>
              <option value="Interview">Interview</option>
              <option value="Offer">Offer</option>
              <option value="Rejected">Rejected</option>
            </select>

            <input
              type="text"
              name="location"
              placeholder="Location (e.g. Kolkata / Remote)"
              value={form.location}
              onChange={handleChange}
              style={inputStyle}
            />

            <input
              type="url"
              name="jobLink"
              placeholder="Job Posting URL (optional)"
              value={form.jobLink}
              onChange={handleChange}
              style={inputStyle}
            />
          </div>

          <textarea
            name="notes"
            placeholder="Notes (interview date, referral, compensation...)"
            rows={3}
            value={form.notes}
            onChange={handleChange}
            style={{ ...inputStyle, resize: "vertical" }}
          />

          <button
            type="submit"
            disabled={submitting}
            style={{
              padding: "11px 16px",
              borderRadius: "8px",
              border: "none",
              backgroundColor: editingId ? "#16a34a" : "#2563eb",
              color: "#ffffff",
              fontWeight: 600,
              fontSize: "14px",
              cursor: "pointer",
            }}
          >
            {submitting
              ? editingId
                ? "Updating..."
                : "Saving..."
              : editingId
              ? "Save Changes"
              : "Add Application"}
          </button>
        </form>

        {error && (
          <p style={{ color: "#f87171", marginBottom: "16px" }}>{error}</p>
        )}

        <h2 style={{ marginBottom: "14px", fontSize: "20px" }}>
          Tracked Applications ({filteredApplications.length} /{" "}
          {applications.length})
        </h2>

        <div
          style={{
            display: "flex",
            gap: "10px",
            marginBottom: "18px",
            flexWrap: "wrap",
          }}
        >
          <input
            type="text"
            placeholder="Search by company, role, or location..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ ...inputStyle, flex: 1, minWidth: "200px" }}
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ ...inputStyle, width: "auto" }}
          >
            <option value="All">All Statuses</option>
            <option value="Applied">Applied</option>
            <option value="OA/Test">OA/Test</option>
            <option value="Interview">Interview</option>
            <option value="Offer">Offer</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>

        {loading ? (
          <p style={{ color: "#94a3b8" }}>Loading...</p>
        ) : filteredApplications.length === 0 ? (
          <p style={{ color: "#94a3b8" }}>
            No applications match your search or filter.
          </p>
        ) : (
          <ul
            style={{
              listStyle: "none",
              padding: 0,
              margin: 0,
              display: "grid",
              gap: "14px",
            }}
          >
            {filteredApplications.map((app) => {
              const badge = STATUS_STYLES[app.status] || {
                bg: "#1e293b",
                color: "#e2e8f0",
                border: "#475569",
              };
              const safeUrl = getSafeUrl(app.jobLink);

              return (
                <li
                  key={app._id}
                  style={{
                    backgroundColor: "#111827",
                    border:
                      editingId === app._id
                        ? "1px solid #2563eb"
                        : "1px solid #1e293b",
                    borderRadius: "12px",
                    padding: "16px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "12px",
                      flexWrap: "wrap",
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: "16px", color: "#f8fafc" }}>
                        {app.company}
                      </strong>{" "}
                      <span style={{ color: "#cbd5e1" }}>— {app.role}</span>
                    </div>
                    <span
                      style={{
                        backgroundColor: badge.bg,
                        color: badge.color,
                        border: `1px solid ${badge.border}`,
                        padding: "4px 11px",
                        borderRadius: "999px",
                        fontSize: "12px",
                        fontWeight: 600,
                      }}
                    >
                      {app.status}
                    </span>
                  </div>

                  <div
                    style={{
                      marginTop: "8px",
                      color: "#94a3b8",
                      fontSize: "14px",
                      display: "flex",
                      gap: "14px",
                      flexWrap: "wrap",
                      alignItems: "center",
                    }}
                  >
                    <span>Location: {app.location || "Remote"}</span>
                    {safeUrl && (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          color: "#38bdf8",
                          textDecoration: "none",
                          fontWeight: 500,
                        }}
                      >
                        View Job Link ↗
                      </a>
                    )}
                  </div>

                  {app.notes && (
                    <p
                      style={{
                        marginTop: "10px",
                        marginBottom: "10px",
                        color: "#e2e8f0",
                        lineHeight: 1.5,
                      }}
                    >
                      {app.notes}
                    </p>
                  )}

                  <div
                    style={{
                      display: "flex",
                      gap: "10px",
                      alignItems: "center",
                      marginTop: "12px",
                      flexWrap: "wrap",
                    }}
                  >
                    <select
                      value={app.status}
                      onChange={(e) =>
                        handleStatusChange(app._id, e.target.value)
                      }
                      style={{
                        ...inputStyle,
                        width: "auto",
                        padding: "7px 10px",
                      }}
                    >
                      <option value="Applied">Applied</option>
                      <option value="OA/Test">OA/Test</option>
                      <option value="Interview">Interview</option>
                      <option value="Offer">Offer</option>
                      <option value="Rejected">Rejected</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => handleStartEdit(app)}
                      style={{
                        padding: "7px 13px",
                        borderRadius: "8px",
                        border: "1px solid #1d4ed8",
                        backgroundColor: "#172554",
                        color: "#93c5fd",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(app._id)}
                      style={{
                        padding: "7px 13px",
                        borderRadius: "8px",
                        border: "1px solid #7f1d1d",
                        backgroundColor: "#450a0a",
                        color: "#fca5a5",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <Footer />
      </div>
    </div>
  );
}