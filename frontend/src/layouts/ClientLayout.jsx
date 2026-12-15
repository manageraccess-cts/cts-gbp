import { useEffect, useState } from "react";
import {
  NavLink,
  useLocation,
  useNavigate,
} from "react-router-dom";

import "../css/clientLayout.css";

const getUser = () => {
  try {
    const user = sessionStorage.getItem(
      "user"
    );
    return user ? JSON.parse(user) : null;
  } catch {
    return null;
  }
};

const ClientIcon = ({ type }) => {
  const icons = {
    dashboard: (
      <>
        <path d="M4 13h6V4H4v9Z" />
        <path d="M14 20h6V4h-6v16Z" />
        <path d="M4 20h6v-3H4v3Z" />
      </>
    ),

    business: (
      <>
        <path d="M4 21V7l8-4 8 4v14" />
        <path d="M9 21v-6h6v6" />
        <path d="M9 9h.01" />
        <path d="M15 9h.01" />
      </>
    ),

    visibility: (
      <>
        <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),

    actions: (
      <>
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2A19.8 19.8 0 0 1 3.11 5.18 2 2 0 0 1 5.1 3h3a2 2 0 0 1 2 1.72c.12.9.33 1.77.62 2.6a2 2 0 0 1-.45 2.11L9 10.7a16 16 0 0 0 4.3 4.3l1.27-1.27a2 2 0 0 1 2.11-.45c.83.29 1.7.5 2.6.62A2 2 0 0 1 22 16.92Z" />
      </>
    ),

    keywords: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m21 21-4.3-4.3" />
        <path d="M8 11h6" />
        <path d="M11 8v6" />
      </>
    ),

    daily: (
      <>
        <path d="M8 2v4" />
        <path d="M16 2v4" />
        <path d="M3 10h18" />
        <rect
          x="3"
          y="4"
          width="18"
          height="18"
          rx="2"
        />
      </>
    ),

    service: (
      <>
        <path d="M20 6 9 17l-5-5" />
      </>
    ),

    workreport: (
      <>
        <path d="M4 19V5" />
        <path d="M4 19h16" />
        <path d="M8 16v-4" />
        <path d="M12 16V8" />
        <path d="M16 16v-7" />
        <path d="M20 16V6" />
      </>
    ),

    support: (
      <>
        <path d="M4 12a8 8 0 0 1 16 0" />
        <path d="M4 12v4a2 2 0 0 0 2 2h1v-6H6a2 2 0 0 0-2 2Z" />
        <path d="M20 12v4a2 2 0 0 1-2 2h-1v-6h1a2 2 0 0 1 2 2Z" />
        <path d="M13 20h3" />
      </>
    ),

    account: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),

    logout: (
      <>
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
        <path d="M16 17l5-5-5-5" />
        <path d="M21 12H9" />
      </>
    ),

    menu: (
      <>
        <path d="M4 6h16" />
        <path d="M4 12h16" />
        <path d="M4 18h16" />
      </>
    ),

    close: (
      <>
        <path d="M18 6 6 18" />
        <path d="m6 6 12 12" />
      </>
    ),
  };

  return (
    <svg
      className="client-svg-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icons[type]}
    </svg>
  );
};

const ClientLayout = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const user = getUser();

  const [
    isSidebarCollapsed,
    setIsSidebarCollapsed,
  ] = useState(() => {
    return (
      localStorage.getItem(
        "clientSidebarCollapsed"
      ) === "true"
    );
  });

  const [
    isMobileSidebarOpen,
    setIsMobileSidebarOpen,
  ] = useState(false);

  const navSections = [
    {
      title: "Overview",
      items: [
        {
          label: "Dashboard",
          icon: "dashboard",
          path: "/client/dashboard",
        },
        {
          label: "Business Profile",
          icon: "business",
          path: "/client/business-profile",
        },
      ],
    },

    {
      title: "Performance",
      items: [
        {
          label: "Visibility & Reach",
          icon: "visibility",
          path: "/client/visibility-reach",
        },
        {
          label: "Customer Actions",
          icon: "actions",
          path: "/client/customer-actions",
        },
        {
          label: "Search Keywords",
          icon: "keywords",
          path: "/client/search-keywords",
        },
        {
          label: "Daily Performance",
          icon: "daily",
          path: "/client/daily-performance",
        },
      ],
    },

    {
      title: "Work & Reports",
      items: [
        {
          label: "Work Report",
          icon: "workreport",
          path: "/client/work-report",
        },
      ],
    },

    {
      title: "Services",
      items: [
        {
          label: "Service Status",
          icon: "service",
          path: "/client/service-status",
        },
      ],
    },

    {
      title: "Support & Account",
      items: [
        {
          label: "Support",
          icon: "support",
          path: "/client/support",
        },
        {
          label: "My Account",
          icon: "account",
          path: "/client/my-account",
        },
      ],
    },
  ];

  const getInitials = () => {
    const name = user?.name || "Client";

    const parts = name
      .trim()
      .split(" ")
      .filter(Boolean);

    if (parts.length === 1) {
      return parts[0]
        .slice(0, 1)
        .toUpperCase();
    }

    return (
      parts[0][0] +
      parts[parts.length - 1][0]
    ).toUpperCase();
  };

  const toggleDesktopSidebar = () => {
    const nextValue =
      !isSidebarCollapsed;

    setIsSidebarCollapsed(nextValue);

    localStorage.setItem(
      "clientSidebarCollapsed",
      String(nextValue)
    );
  };

  const openMobileSidebar = () => {
    setIsMobileSidebarOpen(true);
  };

  const closeMobileSidebar = () => {
    setIsMobileSidebarOpen(false);
  };

  const logout = () => {
    sessionStorage.removeItem(
      "token"
    );

    sessionStorage.removeItem(
      "user"
    );

    localStorage.removeItem(
      "token"
    );

    localStorage.removeItem(
      "user"
    );

    navigate("/login");
  };

  /*
   * Close mobile sidebar when route changes
   */
  useEffect(() => {
    setIsMobileSidebarOpen(false);
  }, [location.pathname]);

  /*
   * Prevent body scrolling while
   * mobile sidebar is open
   */
  useEffect(() => {
    if (isMobileSidebarOpen) {
      document.body.style.overflow =
        "hidden";
    } else {
      document.body.style.overflow =
        "";
    }

    return () => {
      document.body.style.overflow =
        "";
    };
  }, [isMobileSidebarOpen]);

  return (
    <div
      className={[
        "client-shell",

        isSidebarCollapsed
          ? "client-sidebar-collapsed"
          : "",

        isMobileSidebarOpen
          ? "client-mobile-sidebar-open"
          : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {/* ==========================================
          MOBILE HEADER
      ========================================== */}

      <header className="client-mobile-header">
        <button
          type="button"
          className="client-mobile-menu-btn"
          onClick={openMobileSidebar}
          aria-label="Open navigation"
        >
          <ClientIcon type="menu" />
        </button>

        <div className="client-mobile-brand">
          <img
            src="/images/locexa-logo.png"
            alt="Locexa"
          />

          <span>
            Your Business Performance Portal
          </span>
        </div>

        <div className="client-mobile-user">
          {getInitials()}
        </div>
      </header>

      {/* ==========================================
          MOBILE OVERLAY
      ========================================== */}

      <button
        type="button"
        className="client-sidebar-overlay"
        aria-label="Close navigation"
        onClick={closeMobileSidebar}
      />

      {/* ==========================================
          SIDEBAR
      ========================================== */}

      <aside className="client-premium-sidebar">
        {/* MOBILE CLOSE */}

        <button
          type="button"
          className="client-mobile-close-btn"
          onClick={closeMobileSidebar}
          aria-label="Close navigation"
        >
          <ClientIcon type="close" />
        </button>

        {/* DESKTOP COLLAPSE */}

        <button
          type="button"
          className="client-sidebar-toggle"
          onClick={toggleDesktopSidebar}
          title={
            isSidebarCollapsed
              ? "Expand sidebar"
              : "Collapse sidebar"
          }
          aria-label={
            isSidebarCollapsed
              ? "Expand sidebar"
              : "Collapse sidebar"
          }
        >
          {isSidebarCollapsed
            ? "›"
            : "‹"}
        </button>

        {/* BRAND */}

        <div className="client-sidebar-brand">
          <img
            className="client-sidebar-logo"
            src="/images/locexa-logo.png"
            alt="Locexa"
          />

          <p className="client-sidebar-tagline">
            Your Business Performance Portal
          </p>
        </div>

        {/* NAVIGATION */}

        <nav className="client-sidebar-nav">
          {navSections.map(
            (section) => (
              <div
                className="client-nav-group"
                key={section.title}
              >
                <p className="client-nav-section">
                  {section.title}
                </p>

                {section.items.map(
                  (item) => (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      title={item.label}
                      className={({
                        isActive,
                      }) =>
                        isActive
                          ? "client-nav-link active"
                          : "client-nav-link"
                      }
                    >
                      <span className="client-nav-icon">
                        <ClientIcon
                          type={
                            item.icon
                          }
                        />
                      </span>

                      <span className="client-nav-label">
                        {item.label}
                      </span>
                    </NavLink>
                  )
                )}
              </div>
            )
          )}
        </nav>

        {/* LOGOUT */}

        <div className="client-sidebar-profile">
          <button
            type="button"
            className="client-logout-btn"
            onClick={logout}
          >
            <span className="client-logout-icon">
              <ClientIcon type="logout" />
            </span>

            <span className="client-logout-text">
              Logout
            </span>
          </button>
        </div>
      </aside>

      {/* ==========================================
          MAIN CONTENT
      ========================================== */}

      <main className="client-premium-main">
        {children}
      </main>
    </div>
  );
};

export default ClientLayout;