import { useState } from "react";
import {
  NavLink,
  useNavigate,
} from "react-router-dom";

import "../css/adminLayout.css";

const AdminNavIcon = ({ type }) => {
  const icons = {
    dashboard: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),

    clients: (
      <>
        <circle cx="9" cy="8" r="3" />
        <circle cx="17" cy="9" r="2.5" />
        <path d="M3 20c0-4 2.5-6 6-6s6 2 6 6" />
        <path d="M15 15c3 0 5 1.7 5 5" />
      </>
    ),

    map: (
      <>
        <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),

    ai: (
      <>
        <rect x="4" y="5" width="16" height="15" rx="2" />
        <path d="M8 9h8" />
        <path d="M8 13h5" />
        <path d="M8 17h7" />
        <path d="M12 2v3" />
      </>
    ),

    reviews: (
      <>
        <path d="M12 2.5 15 8l6 .9-4.5 4.3 1.1 6-5.6-3-5.6 3 1.1-6L3 8.9 9 8Z" />
      </>
    ),

    sync: (
      <>
        <path d="M20 7h-5V2" />
        <path d="M4 17h5v5" />
        <path d="M5.5 9A8 8 0 0 1 19 6l1 1" />
        <path d="M18.5 15A8 8 0 0 1 5 18l-1-1" />
      </>
    ),

    history: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),

    logout: (
      <>
        <path d="M10 17l5-5-5-5" />
        <path d="M15 12H3" />
        <path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5" />
      </>
    ),

    menu: (
      <>
        <path d="M4 7h16" />
        <path d="M4 12h16" />
        <path d="M4 17h16" />
      </>
    ),

    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </>
    ),

    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),

    chevron: (
      <path d="m9 10 3 3 3-3" />
    ),
  };

  return (
    <svg
      className="admin-layout-svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icons[type]}
    </svg>
  );
};

const AdminLayout = ({ children }) => {
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] =
    useState(false);

  const loggedUser = JSON.parse(
    sessionStorage.getItem(
      "user"
    ) || "{}"
  );

  const logout = () => {
    sessionStorage.removeItem(
      "token"
    );

    sessionStorage.removeItem(
      "user"
    );

    // Clean any old login data too
    localStorage.removeItem(
      "token"
    );

    localStorage.removeItem(
      "user"
    );

    navigate(
      "/login",
      {
        replace: true,
      }
    );
  };

  const closeMobileSidebar = () => {
    setMobileOpen(false);
  };

  const navItems = [
    {
      label: "Dashboard",
      path: "/admin/dashboard",
      icon: "dashboard",
    },
    {
      label: "Clients & Services",
      path: "/admin/clients",
      icon: "clients",
    },
    {
      label: "Google Mapping",
      path: "/admin/google-mapping",
      icon: "map",
    },
    {
      label: "AI Posting Center",
      path: "/admin/ai-posting-center",
      icon: "ai",
    },
    {
      label: "Poster History",
      path: "/admin/poster-history",
      icon: "history",
    },
    {
      label: "Review Management",
      path: "/admin/reviews",
      icon: "reviews",
    },
    {
      label: "Review History",
      path: "/admin/review-history",
      icon: "history",
    },
    {
      label: "Sync Center",
      path: "/admin/sync-center",
      icon: "sync",
    },
  ];

  const displayName =
    loggedUser?.name || "CTS Admin";

  const initial =
    displayName
      .trim()
      .charAt(0)
      .toUpperCase() || "A";

  return (
    <div className="admin-layout">
      {/* ==========================================
          MOBILE OVERLAY
      ========================================== */}

      {mobileOpen && (
        <button
          type="button"
          className="admin-sidebar-overlay"
          aria-label="Close sidebar"
          onClick={closeMobileSidebar}
        />
      )}

      {/* ==========================================
          SIDEBAR
      ========================================== */}

      <aside
        className={`admin-sidebar ${mobileOpen
            ? "admin-sidebar--open"
            : ""
          }`}
      >
        {/* BRAND */}

        <div className="admin-sidebar-brand">
          <div className="admin-sidebar-logo-wrap">
            <img
              src="/images/cts-logo.png"
              alt="CTS"
              className="admin-sidebar-logo"
            />
          </div>

          <div className="admin-sidebar-brand-text">
            <h2>CTS Portal</h2>
            <p>Admin Panel</p>
          </div>
        </div>

        {/* NAVIGATION */}

        <nav className="admin-sidebar-nav">
          <span className="admin-sidebar-section-label">
            MANAGEMENT
          </span>

          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={closeMobileSidebar}
              className={({ isActive }) =>
                `admin-sidebar-link ${isActive
                  ? "admin-sidebar-link--active"
                  : ""
                }`
              }
            >
              <span className="admin-sidebar-link-icon">
                <AdminNavIcon
                  type={item.icon}
                />
              </span>

              <span>
                {item.label}
              </span>
            </NavLink>
          ))}
        </nav>

        {/* PROFILE */}

        <div className="admin-sidebar-footer">
          <div className="admin-sidebar-profile">
            <div className="admin-sidebar-avatar">
              {initial}
            </div>

            <div className="admin-sidebar-profile-info">
              <span>
                Logged in as
              </span>

              <strong>
                {displayName}
              </strong>

              {loggedUser?.phone && (
                <small>
                  {loggedUser.phone}
                </small>
              )}
            </div>
          </div>

          <button
            type="button"
            className="admin-sidebar-logout"
            onClick={logout}
          >
            <AdminNavIcon type="logout" />

            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* ==========================================
          WORKSPACE
      ========================================== */}

      <div className="admin-workspace">
        {/* TOP BAR */}

        <header className="admin-topbar">
          <button
            type="button"
            className="admin-mobile-menu"
            onClick={() =>
              setMobileOpen(true)
            }
          >
            <AdminNavIcon type="menu" />
          </button>

          <div className="admin-topbar-search">
            <AdminNavIcon type="search" />

            <input
              type="text"
              placeholder="Search clients, locations, or anything..."
            />
          </div>

          <div className="admin-topbar-right">
            <button
              type="button"
              className="admin-notification-button"
            >
              <AdminNavIcon type="bell" />

              <span />
            </button>

            <div className="admin-topbar-profile">
              <div className="admin-topbar-avatar">
                {initial}
              </div>

              <div className="admin-topbar-user">
                <strong>
                  {displayName}
                </strong>

                <span>
                  Administrator
                </span>
              </div>

              <AdminNavIcon type="chevron" />
            </div>
          </div>
        </header>

        {/* PAGE */}

        <main className="admin-main">
          {children}
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;