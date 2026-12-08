import { useEffect, useState } from "react";
import api from "../api";
const expenseCats = [
  "Food",
  "Travel",
  "Shopping",
  "Bills",
  "Rent",
  "Entertainment",
  "Health",
  "Education",
  "Subscription",
  "Other",
];
const incomeCats = [
  "Salary",
  "Freelance",
  "Business",
  "Investment",
  "Gift",
  "Other",
];
export default function TransactionForm({ initial, onSaved, onCancel }) {
  const [accounts, setAccounts] = useState([]);
  const [form, setForm] = useState({
    amount: "",
    type: "Expense",
    category: "Food",
    account: "",
    note: "",
    date: new Date().toISOString().slice(0, 10),
    recurring: false,
  });
  const [error, setError] = useState("");
  useEffect(() => {
    api
      .get("/accounts")
      .then((r) => {
        setAccounts(r.data);
        if (r.data[0])
          setForm((f) => ({ ...f, account: f.account || r.data[0]._id }));
      })
      .catch(() => {});
  }, []);
  useEffect(() => {
    if (initial)
      setForm({
        ...initial,
        account: initial.account?._id || initial.account,
        date: new Date(initial.date).toISOString().slice(0, 10),
      });
  }, [initial]);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  async function submit(e) {
    e.preventDefault();
    setError("");
    try {
      if (initial) await api.put(`/transactions/${initial._id}`, form);
      else await api.post("/transactions", form);
      onSaved();
    } catch (err) {
      setError(err.response?.data?.message || "Could not save transaction");
    }
  }
  return (
    <form className="form-card" onSubmit={submit}>
      <h3>{initial ? "Edit transaction" : "Add transaction"}</h3>
      {error && <p className="error">{error}</p>}
      <div className="form-grid">
        <label>
          Amount
          <input
            type="number"
            min="0.01"
            step="0.01"
            required
            value={form.amount}
            onChange={(e) => set("amount", e.target.value)}
          />
        </label>
        <label>
          Type
          <select
            value={form.type}
            onChange={(e) => {
              set("type", e.target.value);
              set("category", e.target.value === "Income" ? "Salary" : "Food");
            }}
          >
            <option>Expense</option>
            <option>Income</option>
          </select>
        </label>
        <label>
          Category
          <input
            list="categories"
            required
            value={form.category}
            onChange={(e) => set("category", e.target.value)}
          />
          <datalist id="categories">
            {(form.type === "Income" ? incomeCats : expenseCats).map((x) => (
              <option key={x} value={x} />
            ))}
          </datalist>
        </label>
        <label>
          Account
          <select
            required
            value={form.account}
            onChange={(e) => set("account", e.target.value)}
          >
            {accounts.map((a) => (
              <option key={a._id} value={a._id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Date
          <input
            type="date"
            required
            value={form.date}
            onChange={(e) => set("date", e.target.value)}
          />
        </label>
        <label>
          Note
          <input
            maxLength="250"
            value={form.note}
            onChange={(e) => set("note", e.target.value)}
            placeholder="What was this for?"
          />
        </label>
      </div>
      <label className="check-label">
        <input
          type="checkbox"
          checked={form.recurring}
          onChange={(e) => set("recurring", e.target.checked)}
        />{" "}
        Recurring transaction
      </label>
      <div className="actions">
        <button className="primary">Save transaction</button>
        <button type="button" className="secondary" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
