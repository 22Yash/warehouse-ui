import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";

export function AppShell() {
  const { user, logout } = useAuth();

  if (!user) {
    return null;
  }

  const canViewDashboard = user.role === "AUDITOR" || user.role === "ADMIN";
  const canManageUsers = user.role === "ADMIN";

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-top">
          <span className="brand">Warehouse WMS</span>
          <div className="user-controls">
            <span className="user-badge">
              {user.username} ({user.role})
            </span>
            <button
              type="button"
              className="btn-secondary btn-logout"
              data-testid="logout-button"
              onClick={() => void logout()}
            >
              Logout
            </button>
          </div>
        </div>

        <nav className="main-nav" aria-label="Primary navigation">
          <NavLink
            to="/"
            end
            data-testid="nav-map"
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
          >
            Map
          </NavLink>
          <NavLink
            to="/shuttle"
            data-testid="nav-shuttle"
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
          >
            Shuttle
          </NavLink>
          {canViewDashboard && (
            <NavLink
              to="/dashboard"
              data-testid="nav-dashboard"
              className={({ isActive }) =>
                isActive ? "nav-link active" : "nav-link"
              }
            >
              Dashboard
            </NavLink>
          )}
          {canManageUsers && (
            <NavLink
              to="/admin/users"
              data-testid="nav-users"
              className={({ isActive }) =>
                isActive ? "nav-link active" : "nav-link"
              }
            >
              Users
            </NavLink>
          )}
        </nav>
      </header>

      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
