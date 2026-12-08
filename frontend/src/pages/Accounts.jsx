
import { useEffect, useState } from "react";
import api from "../api";

const money = (n) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n || 0);

export default function Accounts() {
  const [items, setItems] = useState([]);
  const [name, setName] = useState("");
  const [type, setType] = useState("Cash");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function load() {
    const response = await api.get("/accounts");
    setItems(response.data);
  }

  useEffect(() => {
    load().catch((err) => {
      setError(
        err.response?.data?.message || "Failed to load accounts."
      );
    });
  }, []);

  async function add(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      await api.post("/accounts", { name, type });

      setName("");
      await load();

      setSuccess("Account added successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to add account."
      );
    } finally {
      setLoading(false);
    }
  }

  async function deleteAccount(id, accountName) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${accountName}"?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await api.delete(`/accounts/${id}`);

      await load();

      setSuccess("Account deleted successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to delete account. It may have existing transactions."
      );
    }
  }

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Accounts</h1>
          <p>Manage cash, bank accounts and wallets</p>
        </div>
      </header>

      <section className="panel">
        <form className="inline-form" onSubmit={add}>
          <input
            required
            placeholder="Account name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            {[
              "Cash",
              "Bank Account",
              "Credit Card",
              "Wallet",
              "Savings",
            ].map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>

          <button className="primary" disabled={loading}>
            {loading ? "Adding..." : "Add account"}
          </button>
        </form>

        {error && (
          <p role="alert" style={{ color: "red", marginTop: "12px" }}>
            {error}
          </p>
        )}

        {success && (
          <p role="status" style={{ color: "green", marginTop: "12px" }}>
            {success}
          </p>
        )}

        <div className="simple-list">
          {items.length === 0 ? (
            <p>No accounts found. Add your first account.</p>
          ) : (
            items.map((a) => (
              <div className="list-row" key={a._id}>
                <div>
                  <strong>{a.name}</strong>
                  <p>{a.type}</p>
                </div>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "16px",
                  }}
                >
                  <strong>{money(a.balance)}</strong>

                  <button
                    type="button"
                    className="danger"
                    onClick={() => deleteAccount(a._id, a.name)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </>
  );
}
