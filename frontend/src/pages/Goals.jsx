import { useEffect, useState } from "react";
import api from "../api";
export default function Goals() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({
    name: "",
    targetAmount: "",
    currentAmount: "",
    targetDate: "",
  });
  async function load() {
    setItems((await api.get("/goals")).data);
  }
  useEffect(() => {
    load().catch(() => {});
  }, []);
  async function add(e) {
    e.preventDefault();
    await api.post("/goals", form);
    setForm({ name: "", targetAmount: "", currentAmount: "", targetDate: "" });
    load();
  }
  async function update(g) {
    const value = prompt("Enter updated saved amount", g.currentAmount);
    if (value !== null) {
      await api.put(`/goals/${g._id}`, { currentAmount: Number(value) });
      load();
    }
  }
  return (
    <>
      <header className="page-header">
        <div>
          <h1>Savings goals</h1>
          <p>Track progress towards your targets</p>
        </div>
      </header>
      <section className="panel">
        <form className="form-grid" onSubmit={add}>
          <label>
            Goal name
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>
          <label>
            Target amount
            <input
              type="number"
              min="1"
              required
              value={form.targetAmount}
              onChange={(e) =>
                setForm({ ...form, targetAmount: e.target.value })
              }
            />
          </label>
          <label>
            Current amount
            <input
              type="number"
              min="0"
              value={form.currentAmount}
              onChange={(e) =>
                setForm({ ...form, currentAmount: e.target.value })
              }
            />
          </label>
          <label>
            Target date
            <input
              type="date"
              value={form.targetDate}
              onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
            />
          </label>
          <button className="primary">Add goal</button>
        </form>
        <div className="simple-list">
          {items.map((g) => {
            const pct = Math.min(100, (g.currentAmount / g.targetAmount) * 100);
            return (
              <div className="goal-row" key={g._id}>
                <div className="section-heading">
                  <strong>{g.name}</strong>
                  <button className="text-button" onClick={() => update(g)}>
                    Update saved amount
                  </button>
                </div>
                <p>
                  {g.currentAmount} saved of {g.targetAmount} ({pct.toFixed(0)}
                  %)
                </p>
                <div className="progress">
                  <span style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
