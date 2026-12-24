
import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { getAdminStatus } from "../../../api/api";
import "./AdminAuth.css";

const AdminAuthGuard = ({ children }) => {
  const [status, setStatus] = useState("checking");

  useEffect(() => {
    let active = true;

    const verifySession = async () => {
      try {
        const result = await getAdminStatus();

        if (active) {
          setStatus(
            result.authenticated ? "authenticated" : "unauthenticated"
          );
        }
      } catch {
        if (active) {
          setStatus("error");
        }
      }
    };

    verifySession();

    return () => {
      active = false;
    };
  }, []);

  if (status === "checking") {
    return (
      <div className="admin-auth-state">
        <div className="admin-auth-spinner" />
        <p>Checking administrator access...</p>
      </div>
    );
  }

  if (status === "unauthenticated") {
    return (
      <Navigate
        to="/media-admin/login"
        replace
      />
    );
  }

  if (status === "error") {
    return (
      <div className="admin-auth-state">
        <p>Unable to verify your login session.</p>
        <button onClick={() => window.location.reload()}>
          Try again
        </button>
      </div>
    );
  }

  return children;
};

export default AdminAuthGuard;
