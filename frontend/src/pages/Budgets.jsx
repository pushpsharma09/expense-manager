import { useEffect, useState } from "react";
import api from "../api";
export default function Budgets() {
  const [items, setItems] = useState([]);
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Overall");
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  async function load() {
    setItems((await api.get("/budgets")).data);
  }
  useEffect(() => {
    load().catch(() => {});
  }, []);
  async function save(e) {
    e.preventDefault();
    await api.post("/budgets", { amount: Number(amount), month, category });
    setAmount("");
    load();
  }
  return (
    <>
      <header className="page-header">
        <div>
          <h1>Budgets</h1>
          <p>Set monthly spending limits</p>
        </div>
      </header>
      <section className="panel">
        <form className="inline-form" onSubmit={save}>
          <input
            type="number"
            min="1"
            required
            placeholder="Budget amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
          <input
            placeholder="Category or Overall"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
          <button className="primary">Save budget</button>
        </form>
        <div className="simple-list">
          {items.map((b) => (
            <div className="list-row" key={b._id}>
              <div>
                <strong>{b.category}</strong>
                <p>{b.month}</p>
              </div>
              <strong>{Number(b.amount).toLocaleString()}</strong>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
