
import React, { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  adminLogin,
  getAdminStatus,
} from "../../../api/api";
import "./AdminAuth.css";

const AdminLogin = () => {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(true);
  const [alreadyAuthenticated, setAlreadyAuthenticated] =
    useState(false);

  React.useEffect(() => {
    let active = true;

    const checkSession = async () => {
      try {
        const result = await getAdminStatus();

        if (active && result.authenticated) {
          setAlreadyAuthenticated(true);
        }
      } catch {
        // Show the login form if session verification fails.
      } finally {
        if (active) {
          setChecking(false);
        }
      }
    };

    checkSession();

    return () => {
      active = false;
    };
  }, []);

  if (checking) {
    return (
      <div className="admin-auth-state">
        <div className="admin-auth-spinner" />
        <p>Loading administrator login...</p>
      </div>
    );
  }

  if (alreadyAuthenticated) {
    return (
      <Navigate
        to="/media-admin"
        replace
      />
    );
  }

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      await adminLogin(username.trim(), password);

      navigate("/media-admin", {
        replace: true,
      });
    } catch (err) {
      setError(
        err.message || "Unable to sign in. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="admin-login-page">
      <section className="admin-login-card">
        <div className="admin-login-heading">
          <div className="admin-login-mark">M</div>

          <h1>Media Admin</h1>

          <p>
            Sign in with your administrator account to manage
            church media content.
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="admin-login-field">
            <label htmlFor="admin-username">
              Username or email
            </label>

            <input
              id="admin-username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(event) =>
                setUsername(event.target.value)
              }
              placeholder="Enter your username or email"
              required
              disabled={loading}
            />
          </div>

          <div className="admin-login-field">
            <label htmlFor="admin-password">
              Password
            </label>

            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) =>
                setPassword(event.target.value)
              }
              placeholder="Enter your password"
              required
              disabled={loading}
            />
          </div>

          {error && (
            <div className="admin-login-error" role="alert">
              {error}
            </div>
          )}

          <button
            className="admin-login-submit"
            type="submit"
            disabled={loading}
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="admin-login-footer">
          Authorized administrators only.
        </p>
      </section>
    </main>
  );
};

export default AdminLogin;
