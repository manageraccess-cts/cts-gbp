import {
  useEffect,
  useMemo,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import api from "../api/axiosInstance";

import "../css/adminDashboard.css";

/* =========================================================
   SVG ICON
========================================================= */

const AdminIcon = ({ type }) => {
  const icons = {
    clients: (
      <>
        <circle cx="9" cy="8" r="3" />
        <circle cx="17" cy="9" r="2.5" />
        <path d="M3 20c0-4 2.5-6 6-6s6 2 6 6" />
        <path d="M15 15c3 0 5 1.6 5 5" />
      </>
    ),

    services: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6V21H10v-.1a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H3v-4h.1a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.3 7 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.6V3h4v.1a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.1v4H21a1.7 1.7 0 0 0-1.6 1Z" />
      </>
    ),

    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M8 3v4" />
        <path d="M16 3v4" />
        <path d="M3 9h18" />
      </>
    ),

    map: (
      <>
        <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),

    review: (
      <>
        <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z" />
        <path d="M8 9h8" />
        <path d="M8 13h5" />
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

    chart: (
      <>
        <path d="M4 20V10" />
        <path d="M10 20V4" />
        <path d="M16 20v-7" />
        <path d="M22 20H2" />
      </>
    ),

    pie: (
      <>
        <path d="M12 2v10h10A10 10 0 0 0 12 2Z" />
        <path d="M10 4a9 9 0 1 0 10 10H10Z" />
      </>
    ),

    robot: (
      <>
        <rect x="4" y="7" width="16" height="12" rx="3" />
        <path d="M12 3v4" />
        <circle cx="9" cy="13" r="1" />
        <circle cx="15" cy="13" r="1" />
        <path d="M8 16h8" />
      </>
    ),

    star: (
      <path d="m12 2 3 6 6.5.9-4.7 4.6 1.1 6.5-5.9-3.1L6.1 20l1.1-6.5-4.7-4.6L9 8Z" />
    ),

    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),

    plus: (
      <>
        <path d="M12 5v14" />
        <path d="M5 12h14" />
      </>
    ),

    arrow: (
      <path d="m9 18 6-6-6-6" />
    ),
  };

  return (
    <svg
      className="admin-dashboard-svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icons[type]}
    </svg>
  );
};

/* =========================================================
   HELPERS
========================================================= */

const formatNumber = (value) => {
  const number = Number(value || 0);

  return number.toLocaleString("en-IN");
};

const formatDate = (value) => {
  if (!value) {
    return "-";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
};

const formatDateTime = (value) => {
  if (!value) {
    return "-";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  const datePart = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);

  const timePart = new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(date);

  return `${datePart} ${timePart}`;
};

const formatSyncType = (value) => {
  if (!value) {
    return "Sync";
  }

  const text = String(value)
    .replace(/_/g, " ")
    .replace(/-/g, " ");

  return text
    .split(" ")
    .filter(Boolean)
    .map(
      (word) =>
        word.charAt(0).toUpperCase() +
        word.slice(1)
    )
    .join(" ");
};

/* =========================================================
   KPI CARD
========================================================= */

const MetricCard = ({
  icon,
  variant,
  label,
  value,
  footer,
  footerType = "positive",
}) => {
  return (
    <article
      className={`admin-metric-card admin-metric-card--${variant}`}
    >
      <div className="admin-metric-top">
        <div
          className={`admin-metric-icon admin-metric-icon--${variant}`}
        >
          <AdminIcon type={icon} />
        </div>

        <div className="admin-mini-spark">
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
      </div>

      <span className="admin-metric-label">
        {label}
      </span>

      <strong className="admin-metric-value">
        {value}
      </strong>

      <div
        className={`admin-metric-change ${footerType}`}
      >
        <span>•</span>

        <small>
          {footer}
        </small>
      </div>
    </article>
  );
};

/* =========================================================
   PANEL HEADING
========================================================= */

const PanelHeading = ({
  icon,
  title,
  description,
  action,
  onAction,
}) => {
  return (
    <div className="admin-panel-heading">
      <div className="admin-panel-title-wrap">
        {icon && (
          <div className="admin-panel-heading-icon">
            <AdminIcon type={icon} />
          </div>
        )}

        <div>
          <h2>{title}</h2>

          {description && (
            <p>{description}</p>
          )}
        </div>
      </div>

      {action && (
        <button
          type="button"
          className="admin-panel-text-button"
          onClick={onAction}
        >
          {action}
        </button>
      )}
    </div>
  );
};

/* =========================================================
   CHART TOOLTIP
========================================================= */

const DashboardTooltip = ({
  active,
  payload,
  label,
}) => {
  if (
    !active ||
    !payload?.length
  ) {
    return null;
  }

  return (
    <div className="admin-dashboard-tooltip">
      <span>{label}</span>

      <strong>
        {formatNumber(payload[0]?.value)} new clients
      </strong>
    </div>
  );
};

/* =========================================================
   ADMIN DASHBOARD
========================================================= */

const AdminDashboard = () => {
  const navigate =
    useNavigate();

  const [
    dashboard,
    setDashboard,
  ] = useState(null);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    error,
    setError,
  ] = useState("");

  /* =====================================================
     LOAD DASHBOARD
  ====================================================== */

  const loadDashboard =
    async () => {
      try {
        setLoading(true);
        setError("");

        const response =
          await api.get(
            "/admin/dashboard"
          );

        setDashboard(
          response.data
        );
      } catch (requestError) {
        console.error(
          "Failed to load admin dashboard:",
          requestError
        );

        setError(
          requestError.response?.data?.message ||
            "Failed to load admin dashboard."
        );
      } finally {
        setLoading(false);
      }
    };

  useEffect(() => {
    loadDashboard();
  }, []);

  /* =====================================================
     DATA
  ====================================================== */

  const metrics =
    dashboard?.metrics || {};

  const reviewSnapshot =
    dashboard?.reviewSnapshot ||
    {};

  const clientActivity =
    dashboard?.clientActivity ||
    [];

  const pendingRenewals =
    dashboard?.pendingRenewals ||
    [];

  const recentSyncActivity =
    dashboard?.recentSyncActivity ||
    [];

  const rawServiceDistribution =
    dashboard?.serviceDistribution ||
    [];

  /*
    Remove services with a count of 0 from the chart.
  */

  const serviceDistribution =
    useMemo(
      () =>
        rawServiceDistribution.filter(
          (item) =>
            Number(
              item.value
            ) > 0
        ),
      [
        rawServiceDistribution,
      ]
    );

  const totalServices =
    Number(
      metrics.activeServices ||
        0
    );

  const serviceColors = [
    "#2587f7",
    "#20b9b4",
    "#7a5af8",
    "#f6a34a",
    "#b8c7dc",
  ];

  /* =====================================================
     QUICK MODULES
  ====================================================== */

  const quickModules = [
    {
      icon: "clients",
      title:
        "Clients & Services",
      text:
        "Manage clients, services and subscription details.",
      path:
        "/admin/clients",
      variant:
        "blue",
    },

    {
      icon: "map",
      title:
        "Google Mapping",
      text:
        "Manage GBP locations and mappings.",
      path:
        "/admin/google-mapping",
      variant:
        "green",
    },

    {
      icon: "robot",
      title:
        "AI Posting Center",
      text:
        "Create and manage AI-generated posts.",
      path:
        "/admin/ai-posting-center",
      variant:
        "purple",
    },

    {
      icon: "star",
      title:
        "Review Management",
      text:
        "Monitor and reply to client reviews.",
      path:
        "/admin/reviews",
      variant:
        "orange",
    },

    {
      icon: "sync",
      title:
        "Sync Center",
      text:
        "Run manual sync and manage sync operations.",
      path:
        "/admin/sync-center",
      variant:
        "cyan",
    },

    {
      icon: "clock",
      title:
        "Sync History",
      text:
        "View detailed sync logs and history.",
      path:
        "/admin/sync-history",
      variant:
        "violet",
    },
  ];

  /* =====================================================
     LOADING
  ====================================================== */

  if (loading) {
    return (
      <div className="admin-dashboard-page">
        <header className="admin-dashboard-header">
          <div>
            <span className="admin-dashboard-eyebrow">
              ADMIN OVERVIEW
            </span>

            <h1>
              Admin Dashboard
            </h1>

            <p>
              Loading live CTS-GBP dashboard data...
            </p>
          </div>
        </header>

        <div
          className="admin-dashboard-panel"
          style={{
            minHeight:
              "160px",
            display:
              "flex",
            alignItems:
              "center",
            justifyContent:
              "center",
          }}
        >
          Loading dashboard...
        </div>
      </div>
    );
  }

  /* =====================================================
     ERROR
  ====================================================== */

  if (
    error &&
    !dashboard
  ) {
    return (
      <div className="admin-dashboard-page">
        <header className="admin-dashboard-header">
          <div>
            <span className="admin-dashboard-eyebrow">
              ADMIN OVERVIEW
            </span>

            <h1>
              Admin Dashboard
            </h1>

            <p>
              Monitor CTS-GBP operations from one place.
            </p>
          </div>
        </header>

        <div
          className="admin-dashboard-panel"
          style={{
            padding:
              "24px",
          }}
        >
          <strong
            style={{
              display:
                "block",
              marginBottom:
                "8px",
              color:
                "#dc3545",
            }}
          >
            Unable to load dashboard
          </strong>

          <p
            style={{
              margin:
                "0 0 15px",
            }}
          >
            {error}
          </p>

          <button
            type="button"
            className="admin-dashboard-btn admin-dashboard-btn--primary"
            onClick={
              loadDashboard
            }
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-dashboard-page">
      {/* =====================================================
          HEADER
      ====================================================== */}

      <header className="admin-dashboard-header">
        <div>
          <span className="admin-dashboard-eyebrow">
            ADMIN OVERVIEW
          </span>

          <h1>
            Admin Dashboard
          </h1>

          <p>
            Monitor clients, mappings, reviews, posting and sync
            operations from one place.
          </p>
        </div>

        <div className="admin-dashboard-header-actions">
          <button
            type="button"
            className="admin-dashboard-btn admin-dashboard-btn--outline"
            onClick={() =>
              navigate(
                "/admin/clients"
              )
            }
          >
            <AdminIcon type="plus" />

            Add Client
          </button>

          <button
            type="button"
            className="admin-dashboard-btn admin-dashboard-btn--primary"
            onClick={() =>
              navigate(
                "/admin/sync-center"
              )
            }
          >
            <AdminIcon type="sync" />

            Start Sync
          </button>
        </div>
      </header>

      {/* =====================================================
          ERROR REFRESH MESSAGE
      ====================================================== */}

      {error && (
        <div
          style={{
            marginBottom:
              "14px",
            padding:
              "10px 14px",
            borderRadius:
              "9px",
            background:
              "#fff3f3",
            color:
              "#ca354d",
            fontSize:
              "11px",
          }}
        >
          {error}
        </div>
      )}

      {/* =====================================================
          KPI CARDS
      ====================================================== */}

      <section className="admin-dashboard-metrics">
        <MetricCard
          icon="clients"
          variant="blue"
          label="Total Clients"
          value={formatNumber(
            metrics.totalClients
          )}
          footer={`${formatNumber(
            metrics.activeClients
          )} active clients`}
        />

        <MetricCard
          icon="services"
          variant="green"
          label="Active Services"
          value={formatNumber(
            metrics.activeServices
          )}
          footer="Enabled service subscriptions"
        />

        <MetricCard
          icon="calendar"
          variant="orange"
          label="Renewals This Month"
          value={formatNumber(
            metrics.renewalsThisMonth
          )}
          footer="Service packages expiring this month"
        />

        <MetricCard
          icon="map"
          variant="cyan"
          label="Google Mapped Businesses"
          value={formatNumber(
            metrics.mappedBusinesses
          )}
          footer="Businesses connected to Google"
        />

        <MetricCard
          icon="review"
          variant="pink"
          label="Pending Review Replies"
          value={formatNumber(
            metrics.pendingReviewReplies
          )}
          footer="Saved reviews without replies"
          footerType={
            Number(
              metrics.pendingReviewReplies
            ) > 0
              ? "negative"
              : "positive"
          }
        />

        <MetricCard
          icon="sync"
          variant="teal"
          label="Sync Success Rate"
          value={`${Number(
            metrics.syncSuccessRate ||
              0
          ).toFixed(1)}%`}
          footer="Based on recent sync history"
        />
      </section>

      {/* =====================================================
          CHARTS
      ====================================================== */}

      <section className="admin-dashboard-chart-grid">
        {/* CLIENT ACTIVITY */}

        <article className="admin-dashboard-panel admin-dashboard-activity-panel">
          <PanelHeading
            icon="chart"
            title="Client Activity"
            description="New CTS clients added during the last six months."
          />

          <div className="admin-dashboard-chart-box">
            {clientActivity.length >
            0 ? (
              <ResponsiveContainer
                width="100%"
                height="100%"
              >
                <AreaChart
                  data={
                    clientActivity
                  }
                >
                  <defs>
                    <linearGradient
                      id="adminClientActivityGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="#2388f7"
                        stopOpacity={
                          0.26
                        }
                      />

                      <stop
                        offset="100%"
                        stopColor="#2388f7"
                        stopOpacity={
                          0.02
                        }
                      />
                    </linearGradient>
                  </defs>

                  <CartesianGrid
                    vertical
                    stroke="#e7edf4"
                  />

                  <XAxis
                    dataKey="month"
                    tick={{
                      fontSize:
                        11,
                      fill:
                        "#71829a",
                    }}
                    axisLine={
                      false
                    }
                    tickLine={
                      false
                    }
                  />

                  <YAxis
                    allowDecimals={
                      false
                    }
                    tick={{
                      fontSize:
                        11,
                      fill:
                        "#71829a",
                    }}
                    axisLine={
                      false
                    }
                    tickLine={
                      false
                    }
                  />

                  <Tooltip
                    content={
                      <DashboardTooltip />
                    }
                  />

                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="#2388f7"
                    strokeWidth={
                      3
                    }
                    fill="url(#adminClientActivityGradient)"
                    dot={{
                      fill:
                        "#2388f7",
                      strokeWidth:
                        0,
                      r: 4,
                    }}
                    activeDot={{
                      r: 6,
                      stroke:
                        "#ffffff",
                      strokeWidth:
                        3,
                    }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div
                style={{
                  height:
                    "100%",
                  display:
                    "flex",
                  alignItems:
                    "center",
                  justifyContent:
                    "center",
                  color:
                    "#71829a",
                  fontSize:
                    "11px",
                }}
              >
                No client activity data available.
              </div>
            )}
          </div>
        </article>

        {/* SERVICE DISTRIBUTION */}

        <article className="admin-dashboard-panel admin-service-distribution">
          <PanelHeading
            icon="pie"
            title="Service Distribution"
            description="Breakdown of enabled services across active clients."
          />

          {serviceDistribution.length >
          0 ? (
            <div className="admin-service-chart-layout">
              <div className="admin-service-donut">
                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >
                  <PieChart>
                    <Pie
                      data={
                        serviceDistribution
                      }
                      dataKey="value"
                      nameKey="name"
                      innerRadius={
                        63
                      }
                      outerRadius={
                        88
                      }
                      paddingAngle={
                        1
                      }
                    >
                      {serviceDistribution.map(
                        (
                          item,
                          index
                        ) => (
                          <Cell
                            key={
                              item.name
                            }
                            fill={
                              serviceColors[
                                index %
                                  serviceColors.length
                              ]
                            }
                          />
                        )
                      )}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>

                <div className="admin-service-donut-center">
                  <strong>
                    {formatNumber(
                      totalServices
                    )}
                  </strong>

                  <span>
                    Active
                    Services
                  </span>
                </div>
              </div>

              <div className="admin-service-legend">
                {serviceDistribution.map(
                  (
                    item,
                    index
                  ) => {
                    const percentage =
                      totalServices >
                      0
                        ? Math.round(
                            (Number(
                              item.value
                            ) /
                              totalServices) *
                              100
                          )
                        : 0;

                    return (
                      <div
                        className="admin-service-legend-row"
                        key={
                          item.name
                        }
                      >
                        <span
                          className="admin-service-dot"
                          style={{
                            background:
                              serviceColors[
                                index %
                                  serviceColors.length
                              ],
                          }}
                        />

                        <span className="admin-service-name">
                          {
                            item.name
                          }
                        </span>

                        <strong>
                          {
                            percentage
                          }
                          % (
                          {formatNumber(
                            item.value
                          )}
                          )
                        </strong>
                      </div>
                    );
                  }
                )}
              </div>
            </div>
          ) : (
            <div
              style={{
                minHeight:
                  "220px",
                display:
                  "flex",
                alignItems:
                  "center",
                justifyContent:
                  "center",
                color:
                  "#71829a",
                fontSize:
                  "11px",
              }}
            >
              No active services found.
            </div>
          )}
        </article>
      </section>

      {/* =====================================================
          TABLES + REVIEWS
      ====================================================== */}

      <section className="admin-dashboard-bottom-grid">
        {/* PENDING RENEWALS */}

        <article className="admin-dashboard-panel">
          <PanelHeading
            icon="calendar"
            title="Pending Renewals"
            description="Active clients with service expiry dates approaching."
            action="View All"
            onAction={() =>
              navigate(
                "/admin/clients"
              )
            }
          />

          <div className="admin-dashboard-table-wrap">
            <table className="admin-dashboard-table">
              <thead>
                <tr>
                  <th>
                    Client Name
                  </th>

                  <th>
                    Service(s)
                  </th>

                  <th>
                    Expiry Date
                  </th>

                  <th>
                    Status
                  </th>
                </tr>
              </thead>

              <tbody>
                {pendingRenewals.length >
                0 ? (
                  pendingRenewals.map(
                    (
                      item,
                      index
                    ) => (
                      <tr
                        key={
                          item.clientId ||
                          `${item.client}-${index}`
                        }
                      >
                        <td>
                          {item.client ||
                            "-"}
                        </td>

                        <td>
                          {item.service ||
                            "-"}
                        </td>

                        <td>
                          {formatDate(
                            item.expiry
                          )}
                        </td>

                        <td>
                          <span
                            className={`admin-status-pill admin-status-pill--${
                              item.type ||
                              "info"
                            }`}
                          >
                            {item.status ||
                              "-"}
                          </span>
                        </td>
                      </tr>
                    )
                  )
                ) : (
                  <tr>
                    <td
                      colSpan="4"
                      style={{
                        textAlign:
                          "center",
                        padding:
                          "24px 10px",
                        color:
                          "#71829a",
                      }}
                    >
                      No renewals due
                      within the next
                      30 days.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>

        {/* RECENT SYNC ACTIVITY */}

        <article className="admin-dashboard-panel">
          <PanelHeading
            icon="sync"
            title="Recent Sync Activity"
            description="Latest client-level sync results."
            action="View All"
            onAction={() =>
              navigate(
                "/admin/sync-history"
              )
            }
          />

          <div className="admin-dashboard-table-wrap">
            <table className="admin-dashboard-table">
              <thead>
                <tr>
                  <th>
                    Client Name
                  </th>

                  <th>
                    Sync Type
                  </th>

                  <th>
                    Time
                  </th>

                  <th>
                    Status
                  </th>
                </tr>
              </thead>

              <tbody>
                {recentSyncActivity.length >
                0 ? (
                  recentSyncActivity.map(
                    (
                      item,
                      index
                    ) => (
                      <tr
                        key={`${item.clientId}-${item.time}-${index}`}
                      >
                        <td>
                          {item.client ||
                            "-"}
                        </td>

                        <td>
                          {formatSyncType(
                            item.syncType
                          )}
                        </td>

                        <td>
                          {formatDateTime(
                            item.time
                          )}
                        </td>

                        <td>
                          <span
                            className={`admin-status-pill ${
                              item.status ===
                              "Success"
                                ? "admin-status-pill--success"
                                : "admin-status-pill--danger"
                            }`}
                          >
                            {item.status ||
                              "-"}
                          </span>
                        </td>
                      </tr>
                    )
                  )
                ) : (
                  <tr>
                    <td
                      colSpan="4"
                      style={{
                        textAlign:
                          "center",
                        padding:
                          "24px 10px",
                        color:
                          "#71829a",
                      }}
                    >
                      No sync history
                      available yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>

        {/* REVIEW SNAPSHOT */}

        <article className="admin-dashboard-panel admin-review-panel">
          <PanelHeading
            icon="star"
            title="Review Management Snapshot"
            description="Current review reply and AI activity."
            action="Open Reviews"
            onAction={() =>
              navigate(
                "/admin/reviews"
              )
            }
          />

          <div className="admin-review-stat-grid">
            <div className="admin-review-stat admin-review-stat--green">
              <div className="admin-review-stat-icon">
                <AdminIcon type="review" />
              </div>

              <div>
                <span>
                  Replied Reviews
                </span>

                <strong>
                  {formatNumber(
                    reviewSnapshot.repliedReviews
                  )}
                </strong>
              </div>
            </div>

            <div className="admin-review-stat admin-review-stat--red">
              <div className="admin-review-stat-icon">
                <AdminIcon type="review" />
              </div>

              <div>
                <span>
                  Unreplied Reviews
                </span>

                <strong>
                  {formatNumber(
                    reviewSnapshot.unrepliedReviews
                  )}
                </strong>
              </div>
            </div>

            <div className="admin-review-stat admin-review-stat--blue">
              <div className="admin-review-stat-icon">
                <AdminIcon type="robot" />
              </div>

              <div>
                <span>
                  AI Generated Replies
                </span>

                <strong>
                  {formatNumber(
                    reviewSnapshot.aiGeneratedReplies
                  )}
                </strong>
              </div>
            </div>

            <div className="admin-review-stat admin-review-stat--orange">
              <div className="admin-review-stat-icon">
                <AdminIcon type="clock" />
              </div>

              <div>
                <span>
                  Pending Approval
                </span>

                <strong>
                  {formatNumber(
                    reviewSnapshot.pendingApproval
                  )}
                </strong>
              </div>
            </div>
          </div>
        </article>
      </section>

      {/* =====================================================
          QUICK ACCESS
      ====================================================== */}

      <section className="admin-dashboard-panel admin-quick-access-panel">
        <PanelHeading
          title="Quick Access Modules"
          description="Jump directly to key admin functions."
        />

        <div className="admin-quick-access-grid">
          {quickModules.map(
            (module) => (
              <button
                type="button"
                className={`admin-quick-access-card admin-quick-access-card--${module.variant}`}
                key={
                  module.title
                }
                onClick={() =>
                  navigate(
                    module.path
                  )
                }
              >
                <div
                  className={`admin-quick-icon admin-quick-icon--${module.variant}`}
                >
                  <AdminIcon
                    type={
                      module.icon
                    }
                  />
                </div>

                <div className="admin-quick-content">
                  <strong>
                    {
                      module.title
                    }
                  </strong>

                  <span>
                    {module.text}
                  </span>
                </div>

                <div className="admin-quick-arrow">
                  <AdminIcon type="arrow" />
                </div>
              </button>
            )
          )}
        </div>
      </section>
    </div>
  );
};

export default AdminDashboard;