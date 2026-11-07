import {useEffect, useState,} from "react";
import {
  NavLink,
  useNavigate,
} from "react-router-dom";

import api from "../api/axiosInstance";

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

    const [
  notificationOpen,
  setNotificationOpen,
] = useState(false);

const [
  profileOpen,
  setProfileOpen,
] = useState(false);

const [
  expiryNotifications,
  setExpiryNotifications,
] = useState([]);

const [
  notificationLoading,
  setNotificationLoading,
] = useState(false);

const EXPIRY_NOTIFICATION_DAYS =
  30;

const DAY_IN_MS =
  1000 *
  60 *
  60 *
  24;

  const loadExpiryNotifications =
  async () => {

    try {

      setNotificationLoading(
        true
      );


      const res =
        await api.get(
          "/cts/clients"
        );


      const clients =
        res.data.clients ||
        [];


      const now =
        Date.now();


      const notifications =
        clients
          .filter(
            (client) => {

              // Only active clients
              if (
                client.clientStatus !==
                "active"
              ) {
                return false;
              }


              // Only active services
              if (
                client.serviceStatus !==
                "active"
              ) {
                return false;
              }


              // Must have expiry date
              if (
                !client.serviceExpiryDate
              ) {
                return false;
              }


              const expiryTime =
                new Date(
                  client.serviceExpiryDate
                ).getTime();


              if (
                Number.isNaN(
                  expiryTime
                )
              ) {
                return false;
              }


              const difference =
                expiryTime -
                now;


              return (
                difference >= 0 &&
                difference <=
                  EXPIRY_NOTIFICATION_DAYS *
                  DAY_IN_MS
              );

            }
          )
          .map(
            (client) => {

              const expiryTime =
                new Date(
                  client.serviceExpiryDate
                ).getTime();


              const daysLeft =
                Math.max(
                  0,

                  Math.ceil(
                    (
                      expiryTime -
                      now
                    ) /
                    DAY_IN_MS
                  )
                );


              return {
                ...client,

                daysLeft,
              };

            }
          )
          .sort(
            (a, b) =>
              a.daysLeft -
              b.daysLeft
          );


      setExpiryNotifications(
        notifications
      );

    } catch (error) {

      console.log(
        "FAILED TO LOAD EXPIRY NOTIFICATIONS:",
        error.response?.data ||
          error.message
      );

    } finally {

      setNotificationLoading(
        false
      );

    }

  };

  useEffect(() => {

  loadExpiryNotifications();


  const interval =
    setInterval(
      () => {

        loadExpiryNotifications();

      },

      10 *
        60 *
        1000
    );


  return () => {

    clearInterval(
      interval
    );

  };

}, []);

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

  {/* MOBILE MENU */}

  <button
    type="button"
    className="admin-mobile-menu"
    onClick={() =>
      setMobileOpen(true)
    }
  >
    <AdminNavIcon type="menu" />
  </button>


  {/* RIGHT SIDE */}

  <div className="admin-topbar-right">

    {/* NOTIFICATION */}

<div className="admin-topbar-dropdown-wrap">

  <button
    type="button"
    className="admin-notification-button"
    aria-label="Service expiry notifications"
    aria-expanded={
      notificationOpen
    }
    onClick={() => {

      const nextState =
        !notificationOpen;


      setNotificationOpen(
        nextState
      );


      setProfileOpen(
        false
      );


      if (nextState) {
        loadExpiryNotifications();
      }

    }}
  >

    <AdminNavIcon
      type="bell"
    />


    {expiryNotifications.length >
      0 && (

      <span className="admin-notification-count">

        {expiryNotifications.length >
        99
          ? "99+"
          : expiryNotifications.length}

      </span>

    )}

  </button>


  {notificationOpen && (

    <div className="admin-notification-dropdown">

      {/* HEADER */}

      <div className="admin-notification-header">

        <div>

          <strong>
            Service Expiry
          </strong>

          <span>
            Upcoming renewals
          </span>

        </div>


        <span className="admin-notification-total">
          {
            expiryNotifications.length
          }
        </span>

      </div>


      {/* LOADING */}

      {notificationLoading && (

        <div className="admin-notification-empty">
          Checking subscriptions...
        </div>

      )}


      {/* NO NOTIFICATIONS */}

      {!notificationLoading &&
        expiryNotifications.length ===
          0 && (

        <div className="admin-notification-empty">

          <strong>
            All clear
          </strong>

          <span>
            No services expire within
            the next{" "}
            {
              EXPIRY_NOTIFICATION_DAYS
            }{" "}
            days.
          </span>

        </div>

      )}


      {/* EXPIRY LIST */}

      {!notificationLoading &&
        expiryNotifications.length >
          0 && (

        <div className="admin-notification-list">

          {expiryNotifications.map(
            (client) => {

              const urgent =
                client.daysLeft <=
                5;


              return (

                <button
                  type="button"
                  key={
                    client.clientId
                  }
                  className={`admin-expiry-notification ${
                    urgent
                      ? "admin-expiry-notification--urgent"
                      : ""
                  }`}
                  onClick={() => {

                    setNotificationOpen(
                      false
                    );

                    navigate(
                      "/admin/clients"
                    );

                  }}
                >

                  <div className="admin-expiry-notification-main">

                    <strong>
                      {
                        client.businessName
                      }
                    </strong>

                    <span>
                      {
                        client.clientId
                      }
                    </span>

                    <small>

                      Expires{" "}
                      {
                        new Date(
                          client.serviceExpiryDate
                        ).toLocaleDateString(
                          "en-IN",
                          {
                            day:
                              "2-digit",

                            month:
                              "short",

                            year:
                              "numeric",
                          }
                        )
                      }

                    </small>

                  </div>


                  <div className="admin-expiry-days">

                    <strong>

                      {client.daysLeft ===
                      0
                        ? "Today"
                        : client.daysLeft ===
                          1
                          ? "1 day"
                          : `${client.daysLeft} days`}

                    </strong>

                    {client.daysLeft >
                      0 && (

                      <span>
                        left
                      </span>

                    )}

                  </div>

                </button>

              );

            }
          )}

        </div>

      )}


      {/* FOOTER */}

      {!notificationLoading &&
        expiryNotifications.length >
          0 && (

        <button
          type="button"
          className="admin-notification-view-all"
          onClick={() => {

            setNotificationOpen(
              false
            );

            navigate(
              "/admin/clients"
            );

          }}
        >
          View All Clients
        </button>

      )}

    </div>

  )}

</div>


    {/* ADMIN PROFILE */}

    <div className="admin-topbar-dropdown-wrap">

      <button
        type="button"
        className="admin-topbar-profile"
        aria-expanded={profileOpen}
        onClick={() => {
          setProfileOpen(
            (prev) => !prev
          );

          setNotificationOpen(false);
        }}
      >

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


        <AdminNavIcon
          type="chevron"
        />

      </button>


      {profileOpen && (

        <div className="admin-profile-dropdown">

          <div className="admin-profile-dropdown-info">

            <strong>
              {displayName}
            </strong>

            <span>
              Administrator
            </span>

            {loggedUser?.phone && (
              <small>
                {loggedUser.phone}
              </small>
            )}

          </div>


          <div className="admin-profile-dropdown-divider" />


          <button
            type="button"
            className="admin-profile-logout"
            onClick={logout}
          >
            <AdminNavIcon
              type="logout"
            />

            <span>
              Logout
            </span>

          </button>

        </div>

      )}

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