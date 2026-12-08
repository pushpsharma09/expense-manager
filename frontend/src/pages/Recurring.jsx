
import { useEffect, useState } from "react";
import api from "../api";

export default function Recurring() {
  const [items, setItems] = useState([]);
  const [accounts, setAccounts] = useState([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [f, setF] = useState({
    amount: "",
    type: "Expense",
    category: "Rent",
    account: "",
    frequency: "Monthly",
    nextDate: new Date(
      Date.now() - new Date().getTimezoneOffset() * 60000
    ).toISOString().slice(0, 10),
    note: "",
  });

  function updateField(e) {
    const { name, value } = e.target;

    setF((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  async function load() {
    const [r, a] = await Promise.all([
      api.get("/recurring"),
      api.get("/accounts"),
    ]);

    setItems(r.data);
    setAccounts(a.data);

    setF((prev) => ({
      ...prev,
      account: prev.account || a.data[0]?._id || "",
    }));
  }

  useEffect(() => {
    load().catch((err) => {
      setError(
        err.response?.data?.message || "Failed to load recurring transactions."
      );
    });
  }, []);

  async function add(e) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!f.account) {
      setError("Please create or select an account first.");
      return;
    }

    if (!f.amount || Number(f.amount) <= 0) {
      setError("Please enter a valid amount.");
      return;
    }

    setLoading(true);

    try {
      await api.post("/recurring", {
        ...f,
        amount: Number(f.amount),
      });

      await load();

      setF((prev) => ({
        ...prev,
        amount: "",
        note: "",
      }));

      setSuccess("Recurring transaction added successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.errors?.map((e) => e.msg).join(", ") ||
          err.message ||
          "Failed to add recurring transaction."
      );
    } finally {
      setLoading(false);
    }
  }

  async function remove(id) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this recurring item?"
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await api.delete(`/recurring/${id}`);
      await load();

      setSuccess("Recurring transaction deleted successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to delete recurring transaction."
      );
    }
  }

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Recurring transactions</h1>
          <p>Set up scheduled income and expenses</p>
        </div>
      </header>

      <section className="panel">
        <form className="form-grid" onSubmit={add}>
          <label>
            Amount
            <input
              type="number"
              name="amount"
              min="0.01"
              step="0.01"
              required
              value={f.amount}
              onChange={updateField}
              placeholder="Enter amount"
            />
          </label>

          <label>
            Type
            <select
              name="type"
              value={f.type}
              onChange={updateField}
            >
              <option value="Expense">Expense</option>
              <option value="Income">Income</option>
            </select>
          </label>

          <label>
            Category
            <input
              type="text"
              name="category"
              required
              maxLength={60}
              value={f.category}
              onChange={updateField}
            />
          </label>

          <label>
            Account
            <select
              name="account"
              required
              value={f.account}
              onChange={updateField}
            >
              <option value="">Select account</option>

              {accounts.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            Frequency
            <select
              name="frequency"
              value={f.frequency}
              onChange={updateField}
            >
              {["Daily", "Weekly", "Monthly", "Yearly"].map((x) => (
                <option key={x} value={x}>
                  {x}
                </option>
              ))}
            </select>
          </label>

          <label>
            Next date
            <input
              type="date"
              name="nextDate"
              required
              value={f.nextDate}
              onChange={updateField}
            />
          </label>

          <label>
            Note
            <input
              type="text"
              name="note"
              maxLength={250}
              value={f.note}
              onChange={updateField}
              placeholder="Optional note"
            />
          </label>

          <button
            className="primary"
            type="submit"
            disabled={loading || accounts.length === 0}
          >
            {loading ? "Adding..." : "Add recurring item"}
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
            <p>No recurring transactions yet.</p>
          ) : (
            items.map((x) => (
              <div className="list-row" key={x._id}>
                <div>
                  <strong>
                    {x.category} · {x.frequency}
                  </strong>

                  <p>
                    {x.type} · ₹{Number(x.amount).toLocaleString("en-IN")}
                    {" · "}
                    Next: {new Date(x.nextDate).toLocaleDateString("en-IN")}
                  </p>

                  {x.note && <p>{x.note}</p>}
                </div>

                <button
                  type="button"
                  className="text-button danger"
                  onClick={() => remove(x._id)}
                >
                  Delete
                </button>
              </div>
            ))
          )}
        </div>
      </section>
    </>
  );
}
