import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
const links = [
  ["/", "Dashboard"],
  ["/transactions", "Transactions"],
  ["/analytics", "Analytics"],
  ["/accounts", "Accounts"],
  ["/budgets", "Budgets"],
  ["/recurring", "Recurring"],
  ["/goals", "Savings goals"],
];
export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  function signOut() {
    logout();
    navigate("/login");
  }
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">Expense Manager</div>
        <nav>
          {links.map(([to, label]) => (
            <NavLink end={to === "/"} key={to} to={to}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="side-bottom">
          <span>{user?.name}</span>
          <button className="link-button" onClick={signOut}>
            Log out
          </button>
        </div>
      </aside>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
