import { useEffect, useState } from "react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Legend,
} from "recharts";
import api from "../api";
const money = (n) =>
  new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n || 0);
export default function Analytics() {
  const [range, setRange] = useState("month");
  const [d, setD] = useState(null);
  useEffect(() => {
    api
      .get(`/analytics?range=${range}`)
      .then((r) => setD(r.data))
      .catch(() => setD(null));
  }, [range]);
  return (
    <>
      <header className="page-header">
        <div>
          <h1>Analytics</h1>
          <p>Understand your income and spending</p>
        </div>
        <select value={range} onChange={(e) => setRange(e.target.value)}>
          <option value="week">Week</option>
          <option value="month">Month</option>
          <option value="3months">3 Months</option>
          <option value="year">Year</option>
        </select>
      </header>
      {!d ? (
        <p className="loading">Loading analytics...</p>
      ) : (
        <>
          <div className="stat-grid">
            <div className="stat-card">
              <p>Income</p>
              <strong>{money(d.income)}</strong>
            </div>
            <div className="stat-card">
              <p>Expenses</p>
              <strong>{money(d.expenses)}</strong>
            </div>
            <div className="stat-card">
              <p>Net savings</p>
              <strong>{money(d.savings)}</strong>
            </div>
          </div>
          <div className="content-grid">
            <div className="panel">
              <h2>Expenses by category</h2>
              <div className="chart">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={d.categories}
                      dataKey="value"
                      nameKey="name"
                      outerRadius={100}
                      label
                    >
                      {d.categories.map((x, i) => (
                        <Cell
                          key={x.name}
                          fill={
                            [
                              "#39856a",
                              "#d17b66",
                              "#6485a5",
                              "#c5a45d",
                              "#8b78a8",
                            ][i % 5]
                          }
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="panel">
              <h2>Spending trend</h2>
              <div className="chart">
                <ResponsiveContainer>
                  <BarChart data={d.trends}>
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="income" fill="#39856a" />
                    <Bar dataKey="expenses" fill="#d17b66" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
