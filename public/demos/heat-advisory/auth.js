// Shared by all pages. Login plumbing only, no design.
//
// Load it before your page script:  <script src="auth.js"></script>
//
// API = "" when the pages are served by FastAPI (http://localhost:8000).
// If you open the pages with VS Code "Go Live", set it to "http://localhost:8000".
const API = "";

const TOKEN_KEY = "heatToken";
const USER_KEY = "heatUser";

function getToken() {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

// { username, name } or null
function currentUser() {
  try {
    return JSON.parse(sessionStorage.getItem(USER_KEY));
  } catch {
    return null;
  }
}

function isLoggedIn() {
  return Boolean(getToken());
}

function logout() {
  const token = getToken();
  if (token) {
    // Tell the server to forget this session (fire and forget)
    fetch(API + "/logout", { method: "POST", keepalive: true, headers: { Authorization: `Bearer ${token}` } })
      .catch(() => {});
  }
  try {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
  } catch {}
  // Pages can listen for this to switch back to the login form:
  // window.addEventListener("auth:logout", showLogin);
  window.dispatchEvent(new Event("auth:logout"));
}

// One helper for every API call. Adds the token and turns errors into readable messages.
async function api(path, method = "GET", body) {
  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(API + path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Can’t reach the server. Is uvicorn running?");
  }

  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token) logout();       // session expired or server restarted
  if (!res.ok) {
    throw new Error(typeof data.detail === "string" ? data.detail : "Check your input and try again.");
  }
  return data;
}

async function login(username, password) {
  const data = await api("/login", "POST", { username, password });
  try {
    sessionStorage.setItem(TOKEN_KEY, data.access_token);
    sessionStorage.setItem(USER_KEY, JSON.stringify(data.user));
  } catch {}
  return data.user;
}
