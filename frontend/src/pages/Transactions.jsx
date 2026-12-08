import { useEffect, useState } from "react";
import api from "../api";
import TransactionForm from "../components/TransactionForm";
import { TransactionTable } from "./Dashboard";
export default function Transactions() {
  const [data, setData] = useState({ items: [], page: 1, pages: 1, total: 0 });
  const [filters, setFilters] = useState({
    search: "",
    type: "",
    category: "",
    from: "",
    to: "",
  });
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  async function load(page = 1) {
    const r = await api.get("/transactions", {
      params: { ...filters, page, limit: 10 },
    });
    setData(r.data);
  }
  useEffect(() => {
    load().catch(() => {});
  }, []);
  async function remove(id) {
    if (!confirm("Delete this transaction?")) return;
    await api.delete(`/transactions/${id}`);
    load(data.page);
  }
  function exportCsv() {
    api
      .get("/transactions/export/csv", {
        params: filters,
        responseType: "blob",
      })
      .then((r) => {
        const url = URL.createObjectURL(r.data);
        const a = document.createElement("a");
        a.href = url;
        a.download = "transactions.csv";
        a.click();
        URL.revokeObjectURL(url);
      });
  }
  return (
    <>
      <header className="page-header">
        <div>
          <h1>Transactions</h1>
          <p>Manage your income and expenses</p>
        </div>
        <button
          className="primary"
          onClick={() => {
            setEditing(null);
            setShowForm(true);
          }}
        >
          Add transaction
        </button>
      </header>
      <section className="panel">
        <div className="filters">
          <input
            placeholder="Search note or category"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
          <select
            value={filters.type}
            onChange={(e) => setFilters({ ...filters, type: e.target.value })}
          >
            <option value="">All types</option>
            <option>Income</option>
            <option>Expense</option>
          </select>
          <input
            placeholder="Category"
            value={filters.category}
            onChange={(e) =>
              setFilters({ ...filters, category: e.target.value })
            }
          />
          <label>
            From{" "}
            <input
              type="date"
              value={filters.from}
              onChange={(e) => setFilters({ ...filters, from: e.target.value })}
            />
          </label>
          <label>
            To{" "}
            <input
              type="date"
              value={filters.to}
              onChange={(e) => setFilters({ ...filters, to: e.target.value })}
            />
          </label>
          <button className="secondary" onClick={() => load(1)}>
            Apply
          </button>
          <button className="secondary" onClick={exportCsv}>
            Export CSV
          </button>
        </div>
        {showForm && (
          <TransactionForm
            initial={editing}
            onCancel={() => setShowForm(false)}
            onSaved={() => {
              setShowForm(false);
              setEditing(null);
              load(1);
            }}
          />
        )}
        <TransactionTable
          rows={data.items}
          onEdit={(t) => {
            setEditing(t);
            setShowForm(true);
          }}
          onDelete={remove}
        />
        <div className="pagination">
          <span>{data.total} transactions</span>
          <div>
            <button
              className="secondary"
              disabled={data.page <= 1}
              onClick={() => load(data.page - 1)}
            >
              Previous
            </button>
            <span>
              {" "}
              Page {data.page} of {Math.max(data.pages, 1)}{" "}
            </span>
            <button
              className="secondary"
              disabled={data.page >= data.pages}
              onClick={() => load(data.page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
