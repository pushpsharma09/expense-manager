import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";


export default function Auth({ mode }) {

  const { login, register } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    setError("");
    
    try {
      if (mode === "register")
        await register(form.name, form.email, form.password);
      else await login(form.email, form.password);
      nav("/");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to continue");
    }
  }

  return (
    <div className="auth-wrap">
      <form className="auth-card" onSubmit={submit}>
        <h1>Expense Manager</h1>
        <p>
          {mode === "login" ? "Sign in to your account" : "Create your account"}
        </p>
        {error && <p className="error">{error}</p>}
        {mode === "register" && (
          <label>
            Name
            <input
              required
              minLength="2"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>
        )}
        <label>
          Email
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </label>
        <label>
          Password
          <input
            type="password"
            minLength="8"
            required
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </label>
        <button className="primary full">
          {mode === "login" ? "Log in" : "Create account"}
        </button>
        <p className="muted">
          {mode === "login"
            ? "Don't have an account? "
            : "Already registered? "}
          <Link to={mode === "login" ? "/register" : "/login"}>
            {mode === "login" ? "Register" : "Log in"}
          </Link>
        </p>
      </form>
    </div>
  );
}
