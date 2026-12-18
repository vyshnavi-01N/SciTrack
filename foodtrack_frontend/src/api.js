const API_URL = "/food-items";
let inMemoryToken = null;

export function getToken() {
  return inMemoryToken;
}

export function setToken(token) {
  inMemoryToken = token;
}

export function clearToken() {
  inMemoryToken = null;
}

function authHeaders() {
  const token = getToken();
  return token
    ? { "Content-Type": "application/json", Authorization: `Bearer ${token}` }
    : { "Content-Type": "application/json" };
}

export async function loginUser(username, password) {
  const res = await fetch("/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: username.trim().toLowerCase(),
      password: password.trim(),
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || `Login failed (HTTP ${res.status})`);
  }
  setToken(data.access_token);
  return data;
}

export async function getFoodItems() {
  const res = await fetch(`${API_URL}/`, {
    headers: authHeaders(),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to fetch food items");
  }
  return res.json();
}

export async function lookupBarcode(ean) {
  const res = await fetch(`${API_URL}/barcode/${encodeURIComponent(ean)}`, {
    headers: authHeaders(),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Product not found for this barcode.");
  }
  return res.json();
}

export async function createFoodItem(payload) {
  const res = await fetch(`${API_URL}/`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to create food item");
  }
  return res.json();
}

export async function updateFoodItem(id, payload) {
  const res = await fetch(`${API_URL}/${id}`, {
    method: "PUT",
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to update food item");
  }
  return res.json();
}

export async function deleteFoodItem(id) {
  const res = await fetch(`${API_URL}/${id}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to delete food item");
  }
  return res.ok;
}