import { useEffect, useState } from "react";
import BarcodeScanner from "./BarcodeScanner";
import {
  getFoodItems,
  lookupBarcode,
  createFoodItem,
  updateFoodItem,
  deleteFoodItem,
  loginUser,
  getToken,
  clearToken,
} from "./api";
import "./App.css";

const CATEGORIES = [
  "Leafy Vegetables",
  "Vegetables",
  "Fruits",
  "Dairy Products",
  "Bakery Products",
  "Chocolates and Sweets",
  "Biscuits and Snacks",
  "Rice and Grains",
  "Meat and Poultry",
  "Seafood",
  "Beverages",
  "Other Packaged Foods",
];

const FOOD_TYPES = [
  "Vegetarian",
  "Non-Vegetarian",
  "Vegan",
  "Contains Egg",
  "Not Specified",
];

const EMPTY_FORM = {
  food_name: "",
  brand: "",
  category: CATEGORIES[0],
  food_type: FOOD_TYPES[0],
  quantity: 1,
  quantity_unit: "packets",
  expiry_date: "",
};

function formatDate(isoDate) {
  if (!isoDate) return "";
  const [year, month, day] = isoDate.split("-");
  return `${day}-${month}-${year}`;
}

function getStatusClass(remainingDays) {
  if (remainingDays < 0) return "expired";
  if (remainingDays <= 3) return "expiring-soon";
  return "fresh";
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [isDissolving, setIsDissolving] = useState(false);

  // Auth state
  const [token, setToken] = useState(null);
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  const [items, setItems] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Barcode scanner & EAN lookup state
  const [ean, setEan] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [barcodeStatus, setBarcodeStatus] = useState("");
  const [scanSuccess, setScanSuccess] = useState(false);

  async function loadItems() {
    try {
      setError("");
      const data = await getFoodItems();
      setItems(data);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    if (token) {
      loadItems();
    }
  }, [token]);

  // 5-second floating splash screen -> smooth dissolve -> login/dashboard
  useEffect(() => {
    if (!showSplash) return;
    setIsDissolving(false);

    const dissolveTimer = setTimeout(() => {
      setIsDissolving(true);
    }, 4200);

    const hideTimer = setTimeout(() => {
      setShowSplash(false);
    }, 5000);

    return () => {
      clearTimeout(dissolveTimer);
      clearTimeout(hideTimer);
    };
  }, [showSplash]);

  async function handleLogin(e) {
    e.preventDefault();
    setLoginError("");
    try {
      const data = await loginUser(loginUsername, loginPassword);
      setToken(data.access_token);
      setLoginPassword("");
    } catch (err) {
      setLoginError(err.message);
    }
  }

  function handleLogout() {
    clearToken();
    setToken(null);
    setItems([]);
    setError("");
  }

  function stopScanner() {
    setIsScanning(false);
  }

  function handleBarcodeDetected(decodedText) {
    const cleaned = decodedText.replace(/\D/g, "");
    if (!cleaned) return;
    setScanSuccess(true);
    setEan(cleaned);
    setIsScanning(false);
    setTimeout(() => {
      setScanSuccess(false);
    }, 2000);
    fetchProductByEan(cleaned);
  }

  // Auto-fetch product info when user finishes typing a valid EAN (8/12/13/14 digits)
  useEffect(() => {
    const clean = ean.trim();
    if (!isModalOpen || editingId !== null) return;
    if (!/^\d{8}$|^\d{12,14}$/.test(clean)) return;

    const timer = setTimeout(() => {
      fetchProductByEan(clean);
    }, 500);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ean]);

  async function fetchProductByEan(code) {
    const clean = (code ?? ean).trim();
    if (!clean) return;
    setIsLookingUp(true);
    setBarcodeStatus("Looking up product...");
    setError("");

    try {
      const product = await lookupBarcode(clean);
      setForm((prev) => ({
        ...prev,
        food_name: product.food_name || prev.food_name,
        brand: product.brand || prev.brand,
        category: CATEGORIES.includes(product.category) ? product.category : prev.category,
        food_type: FOOD_TYPES.includes(product.food_type) ? product.food_type : prev.food_type,
        quantity: product.quantity || prev.quantity,
        quantity_unit: product.quantity_unit || prev.quantity_unit,
      }));
      setBarcodeStatus("Product details filled! Now select the expiry date.");
    } catch (err) {
      setBarcodeStatus(err.message);
    } finally {
      setIsLookingUp(false);
    }
  }

  function skipSplash() {
    setIsDissolving(true);
    setTimeout(() => setShowSplash(false), 350);
  }

  const totalCount = items.length;
  const expiredCount = items.filter((i) => i.remaining_days < 0).length;
  const expiringSoonCount = items.filter(
    (i) => i.remaining_days >= 0 && i.remaining_days <= 3
  ).length;
  const freshCount = items.filter((i) => i.remaining_days > 3).length;

  const filteredItems = items.filter((item) => {
    const query = search.trim().toLowerCase();
    const matchesSearch =
      !query ||
      item.food_name.toLowerCase().includes(query) ||
      (item.brand || "").toLowerCase().includes(query);

    const matchesCategory =
      categoryFilter === "ALL" || item.category === categoryFilter;

    const status = getStatusClass(item.remaining_days);
    const matchesStatus = statusFilter === "ALL" || status === statusFilter;

    return matchesSearch && matchesCategory && matchesStatus;
  });

  function openAddModal() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setEan("");
    setBarcodeStatus("");
    setScanSuccess(false);
    setError("");
    setIsModalOpen(true);
  }

  function handleEdit(item) {
    setEditingId(item.id);
    setForm({
      food_name: item.food_name,
      brand: item.brand || "",
      category: item.category,
      food_type: item.food_type,
      quantity: item.quantity,
      quantity_unit: item.quantity_unit,
      expiry_date: item.expiry_date,
    });
    setEan("");
    setBarcodeStatus("");
    setScanSuccess(false);
    setError("");
    setIsModalOpen(true);
  }

  function closeModal() {
    stopScanner();
    setIsModalOpen(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setEan("");
    setBarcodeStatus("");
    setScanSuccess(false);
    setError("");
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: name === "quantity" ? Number(value) : value,
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.food_name.trim()) {
      setError("Food name cannot be empty.");
      return;
    }
    if (!form.expiry_date) {
      setError("Please select a valid expiry date.");
      return;
    }
    if (form.quantity <= 0) {
      setError("Quantity must be greater than zero.");
      return;
    }

    const payload = {
      ...form,
      food_name: form.food_name.trim(),
      brand: form.brand.trim() || null,
    };

    try {
      setError("");
      if (editingId === null) {
        await createFoodItem(payload);
      } else {
        await updateFoodItem(editingId, payload);
      }
      closeModal();
      await loadItems();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(item) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${item.food_name}"?`
    );
    if (!confirmed) return;

    try {
      setError("");
      await deleteFoodItem(item.id);
      await loadItems();
    } catch (err) {
      setError(err.message);
    }
  }

  function resetFilters() {
    setSearch("");
    setCategoryFilter("ALL");
    setStatusFilter("ALL");
  }

  const hasActiveFilters =
    search.trim() !== "" || categoryFilter !== "ALL" || statusFilter !== "ALL";

  /* ---------------- 5-SECOND FLOATING & DISSOLVING SPLASH ---------------- */
  if (showSplash) {
    return (
      <div
        className={`splash-screen ${isDissolving ? "dissolve" : ""}`}
        onClick={skipSplash}
        title="Click anywhere to skip"
      >
        <div className="splash-orb orb-1" />
        <div className="splash-orb orb-2" />
        <div className="splash-orb orb-3" />

        <div className="splash-content">
          <div className="splash-logo-icon">ST</div>
          <h1 className="splash-logo-title">SciTrack</h1>
          <p className="splash-tagline">track your food smartly</p>
          <div className="splash-progress-track">
            <div className="splash-progress-bar" />
          </div>
          <span className="splash-skip">Click anywhere to enter</span>
        </div>
      </div>
    );
  }

  /* ---------------- LOGIN SCREEN ---------------- */
  if (!token) {
    return (
      <div className="modal-backdrop">
        <div className="modal" style={{ maxWidth: "400px" }}>
          <div className="modal-header">
            <h2>SciTrack Login</h2>
          </div>

          {loginError && <div className="error-banner">{loginError}</div>}

          <form onSubmit={handleLogin} className="modal-form">
            <label>
              Username
              <input
                type="text"
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                placeholder="Enter username"
                required
              />
            </label>

            <label>
              Password
              <input
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter password"
                required
              />
            </label>

            <button type="submit" className="btn-primary">
              Login
            </button>
          </form>
        </div>
      </div>
    );
  }

  /* ---------------- INTERACTIVE FULL-SCREEN DASHBOARD ---------------- */
  return (
    <div className="app-shell dashboard-enter">
      <nav className="navbar">
        <div className="nav-inner">
          <div
            className="brand clickable"
            onClick={() => setShowSplash(true)}
            title="Replay intro"
          >
            <div className="brand-logo">ST</div>
            <div>
              <h1>SciTrack</h1>
              <span className="brand-sub">track your food smartly</span>
            </div>
          </div>

          <div className="nav-actions">
            <button className="btn-secondary" onClick={loadItems}>
              ↻ Refresh
            </button>
            <button className="btn-primary" onClick={openAddModal}>
              + Add Food Item
            </button>
            <button className="btn-secondary" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </nav>

      <main className="container">
        {error && !isModalOpen && <div className="error-banner">{error}</div>}

        <section className="kpi-grid">
          <button
            className={`kpi-card total ${statusFilter === "ALL" ? "active" : ""}`}
            onClick={() => setStatusFilter("ALL")}
          >
            <span className="kpi-label">Total Inventory</span>
            <strong className="kpi-value">{totalCount}</strong>
            <span className="kpi-hint">All tracked items</span>
          </button>

          <button
            className={`kpi-card expired ${statusFilter === "expired" ? "active" : ""}`}
            onClick={() => setStatusFilter("expired")}
          >
            <span className="kpi-label">Already Expired</span>
            <strong className="kpi-value">{expiredCount}</strong>
            <span className="kpi-hint">Needs attention</span>
          </button>

          <button
            className={`kpi-card expiring-soon ${statusFilter === "expiring-soon" ? "active" : ""}`}
            onClick={() => setStatusFilter("expiring-soon")}
          >
            <span className="kpi-label">Expiring Soon</span>
            <strong className="kpi-value">{expiringSoonCount}</strong>
            <span className="kpi-hint">Within 0–3 days</span>
          </button>

          <button
            className={`kpi-card fresh ${statusFilter === "fresh" ? "active" : ""}`}
            onClick={() => setStatusFilter("fresh")}
          >
            <span className="kpi-label">Fresh Items</span>
            <strong className="kpi-value">{freshCount}</strong>
            <span className="kpi-hint">More than 3 days left</span>
          </button>
        </section>

        <section className="panel">
          <div className="toolbar">
            <div>
              <h2>Food Inventory</h2>
              <p className="panel-sub">
                Showing {filteredItems.length} of {items.length} items (earliest expiry first)
              </p>
            </div>

            <div className="filters">
              <input
                type="text"
                className="search-input"
                placeholder="Search food or brand..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select
                className="filter-select"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="ALL">All Categories</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              {hasActiveFilters && (
                <button className="btn-secondary" onClick={resetFilters}>
                  Reset
                </button>
              )}
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <div className="empty-state">
              <p>
                {items.length === 0
                  ? "Your pantry is empty. Click “+ Add Food Item” to start tracking!"
                  : "No items match your current search or filter."}
              </p>
              {hasActiveFilters && (
                <button className="btn-secondary" onClick={resetFilters}>
                  Clear Filters
                </button>
              )}
            </div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Food Item</th>
                    <th>Category</th>
                    <th>Type</th>
                    <th>Quantity</th>
                    <th>Expiry Date</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map((item) => {
                    const statusClass = getStatusClass(item.remaining_days);
                    return (
                      <tr key={item.id}>
                        <td>
                          <div className="item-name">{item.food_name}</div>
                          <div className="item-brand">
                            {item.brand || "No brand specified"}
                          </div>
                        </td>
                        <td>{item.category}</td>
                        <td>
                          <span className="type-pill">{item.food_type}</span>
                        </td>
                        <td className="qty-cell">
                          {item.quantity} {item.quantity_unit}
                        </td>
                        <td className="date-cell">
                          {formatDate(item.expiry_date)}
                        </td>
                        <td>
                          <span className={`badge ${statusClass}`}>
                            {item.expiry_message}
                          </span>
                        </td>
                        <td className="actions text-right">
                          <button
                            className="btn-edit"
                            onClick={() => handleEdit(item)}
                          >
                            Edit
                          </button>
                          <button
                            className="btn-delete"
                            onClick={() => handleDelete(item)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      {isModalOpen && (
        <div className="modal-backdrop" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingId === null ? "Add New Food Item" : "Edit Food Item"}</h2>
              <button className="close-btn" onClick={closeModal} aria-label="Close">
                ×
              </button>
            </div>

            {editingId === null && (
              <div className="barcode-box">
                <div className="barcode-row">
                  <input
                    type="text"
                    className="barcode-input"
                    placeholder="Type EAN barcode (e.g. 8901262010016)"
                    value={ean}
                    onChange={(e) => setEan(e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => fetchProductByEan(ean)}
                    disabled={isLookingUp || !ean.trim()}
                  >
                    {isLookingUp ? "Finding..." : "Fetch"}
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => (isScanning ? stopScanner() : setIsScanning(true))}
                  >
                    {isScanning ? "Stop" : "Scan"}
                  </button>
                </div>

                {isScanning && (
                  <BarcodeScanner
                    onScan={handleBarcodeDetected}
                    onError={() => {}}
                  />
                )}

                {barcodeStatus && (
                  <p className="barcode-status">{barcodeStatus}</p>
                )}
              </div>
            )}

            {error && <div className="error-banner">{error}</div>}

            <form onSubmit={handleSubmit} className="modal-form">
              <label>
                Food Name *
                <input
                  type="text"
                  name="food_name"
                  value={form.food_name}
                  onChange={handleChange}
                  placeholder="e.g. Milk"
                  required
                />
              </label>

              <label>
                Brand (optional)
                <input
                  type="text"
                  name="brand"
                  value={form.brand}
                  onChange={handleChange}
                  placeholder="e.g. Amul"
                />
              </label>

              <div className="form-row">
                <label>
                  Food Category *
                  <select
                    name="category"
                    value={form.category}
                    onChange={handleChange}
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Food Type *
                  <select
                    name="food_type"
                    value={form.food_type}
                    onChange={handleChange}
                  >
                    {FOOD_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="form-row">
                <label>
                  Quantity *
                  <input
                    type="number"
                    name="quantity"
                    min="0.1"
                    step="any"
                    value={form.quantity}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label>
                  Unit *
                  <input
                    type="text"
                    name="quantity_unit"
                    value={form.quantity_unit}
                    onChange={handleChange}
                    placeholder="packets, kg, litres"
                    required
                  />
                </label>
              </div>

              <label>
                Expiry Date *
                <input
                  type="date"
                  name="expiry_date"
                  value={form.expiry_date}
                  onChange={handleChange}
                  required
                />
              </label>

              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  {editingId === null ? "Save Item" : "Update Item"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {scanSuccess && <div className="scan-success-overlay" />}
    </div>
  );
}