import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

import api from "../api";

const money = (n) =>

  new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n || 0);
  
export default function Dashboard() {

  const [data, setData] = useState(null);
  const [trend, setTrend] = useState([]);

  async function load() {
    
    const [d, a] = await Promise.all([
      api.get("/dashboard"),
      api.get("/analytics?range=year"),
    ]);
    setData(d.data);
    setTrend(a.data.trends.slice(-8));
  }
  useEffect(() => {
    load().catch(() => {});
  }, []);
  if (!data) return <div className="loading">Loading dashboard...</div>;
  return (
    <>
      <header className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p>Your financial overview</p>
        </div>
        <Link className="primary button-link" to="/transactions">
          Add transaction
        </Link>
      </header>
      <section className="stat-grid">
        <Stat title="Total balance" value={money(data.balance)} />
        <Stat title="Total income" value={money(data.income)} />
        <Stat title="Total expenses" value={money(data.expenses)} />
        <Stat
          title="Monthly budget remaining"
          value={money(data.remainingBudget)}
        />
      </section>
      <section className="content-grid">
        <div className="panel">
          <h2>Income and expenses</h2>
          <div className="chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trend}>
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="income" fill="#39856a" name="Income" />
                <Bar dataKey="expenses" fill="#d17b66" name="Expenses" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="panel">
          <h2>Monthly budget</h2>
          <h2>
            {money(data.monthlySpent)} <small>spent</small>
          </h2>
          <p>
            {data.monthlyBudget
              ? `${data.budgetUsed.toFixed(0)}% of ${money(data.monthlyBudget)}`
              : "No budget set for this month"}
          </p>
          <div className="progress">
            <span style={{ width: `${Math.min(data.budgetUsed, 100)}%` }} />
          </div>
          {data.budgetUsed >= 100 && (
            <p className="error">Your monthly budget has been exceeded.</p>
          )}
        </div>
      </section>
      <section className="panel">
        <div className="section-heading">
          <h2>Recent transactions</h2>
          <Link to="/transactions">View all</Link>
        </div>
        <TransactionTable rows={data.recent} />
      </section>
    </>
  );
}
function Stat({ title, value }) {
  return (
    <div className="stat-card">
      <p>{title}</p>
      <strong>{value}</strong>
    </div>
  );
}
export function TransactionTable({ rows, onEdit, onDelete }) {
  if (!rows?.length) return <p className="empty">No transactions yet.</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Category</th>
            <th>Note</th>
            <th>Account</th>
            <th>Amount</th>
            <th>Type</th>
            {onEdit && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => (
            <tr key={t._id}>
              <td>{new Date(t.date).toLocaleDateString()}</td>
              <td>{t.category}</td>
              <td>{t.note || "—"}</td>
              <td>{t.account?.name || "—"}</td>
              <td className={t.type === "Income" ? "income" : "expense"}>
                {t.type === "Income" ? "+" : "−"}
                {money(t.amount)}
              </td>
              <td>{t.type}</td>
              {onEdit && (
                <td>
                  <button className="text-button" onClick={() => onEdit(t)}>
                    Edit
                  </button>{" "}
                  <button
                    className="text-button danger"
                    onClick={() => onDelete(t._id)}
                  >
                    Delete
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
