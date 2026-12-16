import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Link,
  useParams,
  useSearchParams,
} from "react-router-dom";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import api from "../api/axiosInstance";

import "../css/clientDashboard.css";


// =====================================================
// MONTHS
// =====================================================

const MONTHS = [
  { value: "1", label: "January" },
  { value: "2", label: "February" },
  { value: "3", label: "March" },
  { value: "4", label: "April" },
  { value: "5", label: "May" },
  { value: "6", label: "June" },
  { value: "7", label: "July" },
  { value: "8", label: "August" },
  { value: "9", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
];


// =====================================================
// HELPERS
// =====================================================

const formatNumber = (value) =>
  Number(
    value || 0
  ).toLocaleString(
    "en-IN"
  );


const getMonthLabel = (
  monthValue
) =>
  MONTHS.find(
    (item) =>
      item.value ===
      String(monthValue)
  )?.label ||
  monthValue;


const formatChartDate = (
  value
) => {
  if (!value) {
    return "";
  }

  const parts =
    String(value)
      .split("-");

  if (
    parts.length ===
    3
  ) {
    return parts[2];
  }

  return value;
};


const formatActivityDate = (
  value
) => {
  if (!value) {
    return "";
  }

  const date =
    new Date(value);

  if (
    Number.isNaN(
      date.getTime()
    )
  ) {
    return "";
  }

  return date
    .toLocaleDateString(
      "en-IN",
      {
        day:
          "2-digit",

        month:
          "short",
      }
    );
};


// =====================================================
// ICONS
// =====================================================

const DashboardIcon = ({
  type,
}) => {
  const common = {
    fill:
      "none",

    stroke:
      "currentColor",

    strokeWidth:
      "1.9",

    strokeLinecap:
      "round",

    strokeLinejoin:
      "round",
  };


  const icons = {
    eye: (
      <>
        <path
          {...common}
          d="M2.2 12s3.5-6 9.8-6 9.8 6 9.8 6-3.5 6-9.8 6-9.8-6-9.8-6Z"
        />

        <circle
          {...common}
          cx="12"
          cy="12"
          r="2.6"
        />
      </>
    ),

    search: (
      <>
        <circle
          {...common}
          cx="10.7"
          cy="10.7"
          r="6.2"
        />

        <path
          {...common}
          d="m15.4 15.4 4.2 4.2"
        />
      </>
    ),

    pin: (
      <>
        <path
          {...common}
          d="M20 10.2c0 5.4-8 11.6-8 11.6S4 15.6 4 10.2a8 8 0 1 1 16 0Z"
        />

        <circle
          {...common}
          cx="12"
          cy="10"
          r="2.5"
        />
      </>
    ),

    phone: (
      <path
        {...common}
        d="M6.5 3.8 9.1 8l-2.2 2.2c1 2.1 2.8 3.9 4.9 4.9l2.2-2.2 4.2 2.6-.9 4.1c-.2.9-1 1.5-1.9 1.5C8.6 21.1 2.9 15.4 2.9 8.5c0-.9.6-1.7 1.5-1.9l2.1-.5Z"
      />
    ),

    globe: (
      <>
        <circle
          {...common}
          cx="12"
          cy="12"
          r="8.5"
        />

        <path
          {...common}
          d="M3.7 12h16.6M12 3.5c2.2 2.3 3.4 5.2 3.4 8.5S14.2 18.2 12 20.5M12 3.5C9.8 5.8 8.6 8.7 8.6 12s1.2 6.2 3.4 8.5"
        />
      </>
    ),

    direction: (
      <>
        <path
          {...common}
          d="m12 2 9 10-9 10-9-10L12 2Z"
        />

        <path
          {...common}
          d="M9 15v-3.5h6.5M13.5 9.5l2 2-2 2"
        />
      </>
    ),

    calendar: (
      <>
        <rect
          {...common}
          x="3"
          y="5"
          width="18"
          height="16"
          rx="2"
        />

        <path
          {...common}
          d="M7 3v4M17 3v4M3 9h18"
        />
      </>
    ),

    chart: (
      <path
        {...common}
        d="M4 20V10M10 20V5M16 20v-8M22 20V3"
      />
    ),

    pdf: (
      <>
        <path
          {...common}
          d="M6 2h8l4 4v16H6V2Z"
        />

        <path
          {...common}
          d="M14 2v5h5"
        />

        <path
          {...common}
          d="M8.5 16h7M8.5 19h5"
        />
      </>
    ),

    work: (
      <>
        <path
          {...common}
          d="M9 5h6"
        />

        <path
          {...common}
          d="M10 3h4a2 2 0 0 1 2 2v1H8V5a2 2 0 0 1 2-2Z"
        />

        <rect
          {...common}
          x="4"
          y="6"
          width="16"
          height="15"
          rx="2"
        />

        <path
          {...common}
          d="m8.5 13 2.1 2.1 4.9-5"
        />
      </>
    ),

    post: (
      <>
        <path
          {...common}
          d="M6 3h9l4 4v14H6V3Z"
        />

        <path
          {...common}
          d="M15 3v5h5"
        />

        <path
          {...common}
          d="M9 12h7M9 16h7"
        />
      </>
    ),

    review: (
      <>
        <path
          {...common}
          d="M4 5h16v11H9l-5 4V5Z"
        />

        <path
          {...common}
          d="m12 8 .8 1.7 1.9.2-1.4 1.3.4 1.9-1.7-.9-1.7.9.4-1.9-1.4-1.3 1.9-.2L12 8Z"
        />
      </>
    ),
  };


  return (
    <svg
      className="dashboard-svg-icon"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      {icons[type]}
    </svg>
  );
};


// =====================================================
// GOOGLE BADGE
// =====================================================

const GoogleBadge =
  () => (
    <div className="dashboard-google-badge">
      <span className="dashboard-google-g">
        G
      </span>

      <span>
        Google Business Profile
      </span>
    </div>
  );


// =====================================================
// MINI SPARKLINE
// =====================================================

const MiniSparkline = () => (
  <svg
    className="dashboard-mini-spark"
    viewBox="0 0 120 50"
    aria-hidden="true"
    preserveAspectRatio="none"
  >
    <path
      d="M2 39 C16 38, 17 22, 30 23 C44 24, 44 36, 57 33 C71 30, 70 15, 83 16 C97 17, 98 28, 118 11"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
    />
  </svg>
);


// =====================================================
// CHART TOOLTIP
// =====================================================

const DashboardChartTooltip =
  ({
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
      <div className="dashboard-chart-tooltip">
        <span>
          {label}
        </span>

        <strong>
          {formatNumber(
            payload[0]?.value
          )}
        </strong>
      </div>
    );
  };


// =====================================================
// METRIC TABS
// =====================================================

const MetricTabs =
  ({
    items,
    value,
    onChange,
  }) => (
    <div className="dashboard-metric-tabs">
      {items.map(
        (item) => (
          <button
            key={
              item.key
            }
            type="button"
            className={
              value ===
              item.key
                ? "active"
                : ""
            }
            onClick={() =>
              onChange(
                item.key
              )
            }
          >
            {
              item.label
            }
          </button>
        )
      )}
    </div>
  );


// =====================================================
// ACTIVITY HELPERS
// =====================================================

const getActivityTypeLabel =
  (activity) => {
    if (
      activity?.type ===
      "review"
    ) {
      return "Review Reply";
    }

    return "Google Post Published";
  };


const getActivityStatus =
  (activity) => {
    if (
      activity?.type ===
      "review"
    ) {
      return {
        label:
          "Replied",

        className:
          "replied",
      };
    }


    const state =
      String(
        activity
          ?.googlePost
          ?.state ||
        activity
          ?.status ||
        ""
      )
        .trim()
        .toLowerCase();


    if (
      state.includes(
        "reject"
      ) ||
      state.includes(
        "fail"
      )
    ) {
      return {
        label:
          "Failed",

        className:
          "failed",
      };
    }


    if (
      state.includes(
        "process"
      ) ||
      state.includes(
        "pending"
      )
    ) {
      return {
        label:
          "Processing",

        className:
          "processing",
      };
    }


    return {
      label:
        "Published",

      className:
        "published",
    };
  };


const getActivitySubtitle =
  (activity) => {
    if (
      activity?.type ===
      "review"
    ) {
      return (
        activity
          ?.review
          ?.comment ||
        activity
          ?.review
          ?.reviewText ||
        activity
          ?.content
          ?.reply ||
        activity
          ?.title ||
        "Customer review replied"
      );
    }


    return (
      activity
        ?.content
        ?.headline ||
      activity
        ?.content
        ?.posterSubheading ||
      activity
        ?.title ||
      "Google Business Profile post"
    );
  };


// =====================================================
// CLIENT DASHBOARD
// =====================================================

const ClientDashboard =
  () => {
    const {
      clientId:
        routeClientId,
    } =
      useParams();


    const [
      searchParams,
      setSearchParams,
    ] =
      useSearchParams();


    const loggedUser =
      JSON.parse(
        sessionStorage.getItem(
          "user"
        ) || "{}"
      );


    const businesses =
      Array.isArray(
        loggedUser.businesses
      )
        ? loggedUser.businesses
        : [];


    const queryClientId =
      searchParams.get(
        "clientId"
      );


    const clientId =
      queryClientId ||
      routeClientId ||
      loggedUser.clientId ||
      businesses?.[0]
        ?.clientId;


    const [
      year,
      setYear,
    ] =
      useState(
        searchParams.get(
          "year"
        ) ||
        String(
          new Date()
            .getFullYear()
        )
      );


    const [
      month,
      setMonth,
    ] =
      useState(
        searchParams.get(
          "month"
        ) ||
        String(
          new Date()
            .getMonth() +
          1
        )
      );


    const [
      data,
      setData,
    ] =
      useState(null);


    const [
      workReport,
      setWorkReport,
    ] =
      useState(null);


    const [
      message,
      setMessage,
    ] =
      useState("");


    const [
      isLoading,
      setIsLoading,
    ] =
      useState(false);


    const [
      isDownloading,
      setIsDownloading,
    ] =
      useState(false);


    const [
      visibilityMetric,
      setVisibilityMetric,
    ] =
      useState(
        "totalViews"
      );


    const [
      actionMetric,
      setActionMetric,
    ] =
      useState(
        "callClicks"
      );


    const [
      selectedKeywordMetric,
      setSelectedKeywordMetric,
    ] =
      useState("");


    // ===================================================
    // LOAD ALL DASHBOARD DATA
    // ===================================================

    const loadDashboard =
      async () => {
        if (
          !clientId
        ) {
          setData(
            null
          );

          setWorkReport(
            null
          );

          setMessage(
            "No business is assigned to this login."
          );

          return;
        }


        try {
          setIsLoading(
            true
          );

          setMessage(
            ""
          );


          const [
            dashboardResult,
            workResult,
          ] =
            await Promise.allSettled([
              api.get(
                `/cts/clients/${clientId}/dashboard`,
                {
                  params: {
                    year,
                    month,
                  },
                }
              ),

              api.get(
                `/cts/clients/${clientId}/work-report`,
                {
                  params: {
                    year,
                    month,
                    type:
                      "all",
                  },
                }
              ),
            ]);


          if (
            dashboardResult
              .status ===
            "fulfilled"
          ) {
            setData(
              dashboardResult
                .value
                .data
            );
          } else {
            setData(
              null
            );

            throw dashboardResult
              .reason;
          }


          if (
            workResult
              .status ===
            "fulfilled"
          ) {
            setWorkReport(
              workResult
                .value
                .data
            );
          } else {
            console.error(
              "Failed to load dashboard work report:",
              workResult.reason
            );

            setWorkReport(
              null
            );
          }


          setSearchParams({
            clientId,
            year,
            month,
          });
        } catch (
          error
        ) {
          setMessage(
            error
              ?.response
              ?.data
              ?.message ||
            "Failed to load dashboard"
          );
        } finally {
          setIsLoading(
            false
          );
        }
      };


    // ===================================================
    // INITIAL LOAD / BUSINESS CHANGE
    // ===================================================

    useEffect(
      () => {
        if (
          !clientId
        ) {
          setData(
            null
          );

          setWorkReport(
            null
          );

          setMessage(
            "No business is assigned to this login."
          );

          return;
        }


        loadDashboard();

        // eslint-disable-next-line react-hooks/exhaustive-deps
      },
      [
        clientId,
      ]
    );


    // ===================================================
    // BUSINESS SWITCH
    // ===================================================

    const handleBusinessChange =
      (
        event
      ) => {
        const selectedClientId =
          event.target
            .value;


        if (
          !selectedClientId
        ) {
          return;
        }


        setData(
          null
        );

        setWorkReport(
          null
        );

        setMessage(
          ""
        );


        setSearchParams({
          clientId:
            selectedClientId,

          year,

          month,
        });
      };


    // ===================================================
    // PDF
    // ===================================================

    const downloadPdf =
      async () => {
        if (
          !clientId
        ) {
          return;
        }


        try {
          setIsDownloading(
            true
          );

          setMessage(
            ""
          );


          const res =
            await api.get(
              `/cts/clients/${clientId}/report-pdf`,
              {
                params: {
                  year,
                  month,
                },

                responseType:
                  "blob",
              }
            );


          const url =
            window
              .URL
              .createObjectURL(
                new Blob([
                  res.data,
                ])
              );


          const link =
            document
              .createElement(
                "a"
              );


          link.href =
            url;


          link.setAttribute(
            "download",
            `${clientId}-${year}-${month}-gbp-report.pdf`
          );


          document
            .body
            .appendChild(
              link
            );


          link.click();

          link.remove();


          window
            .URL
            .revokeObjectURL(
              url
            );
        } catch (
          error
        ) {
          setMessage(
            error
              ?.response
              ?.data
              ?.message ||
            "Failed to download PDF report"
          );
        } finally {
          setIsDownloading(
            false
          );
        }
      };


    // ===================================================
    // DASHBOARD DATA
    // ===================================================

    const summary =
      data?.summary;


    const dailyData =
      data?.dailyData ||
      [];


    const client =
      data?.client;


    const topKeywords =
      data?.topKeywords ||
      [];


    const compactKeywords =
      topKeywords
        .slice(
          0,
          5
        );


    const keywordTrend =
      data?.keywordTrend ||
      {
        series:
          [],

        data:
          [],
      };


    const selectedBusiness =
      useMemo(
        () =>
          businesses.find(
            (
              business
            ) =>
              String(
                business.clientId
              ) ===
              String(
                clientId
              )
          ),
        [
          businesses,
          clientId,
        ]
      );


    const businessName =
      client
        ?.businessName ||
      selectedBusiness
        ?.businessName ||
      loggedUser
        .businessName ||
      "Your Business";


    // ===================================================
    // PERFORMANCE METRICS
    // ===================================================

    const visibilityMetrics = [
      {
        key:
          "totalViews",

        label:
          "Total Views",

        chartLabel:
          "Total Profile Views",
      },

      {
        key:
          "searchViews",

        label:
          "Search Views",

        chartLabel:
          "Search Views",
      },

      {
        key:
          "mapsViews",

        label:
          "Maps Views",

        chartLabel:
          "Maps Views",
      },
    ];


    const actionMetrics = [
      {
        key:
          "callClicks",

        label:
          "Calls",

        chartLabel:
          "Calls",
      },

      {
        key:
          "websiteClicks",

        label:
          "Website Clicks",

        chartLabel:
          "Website Clicks",
      },

      {
        key:
          "directionRequests",

        label:
          "Directions",

        chartLabel:
          "Direction Requests",
      },
    ];


    const activeVisibilityMetric =
      visibilityMetrics.find(
        (
          item
        ) =>
          item.key ===
          visibilityMetric
      ) ||
      visibilityMetrics[0];


    const activeActionMetric =
      actionMetrics.find(
        (
          item
        ) =>
          item.key ===
          actionMetric
      ) ||
      actionMetrics[0];


    const statCards =
      summary
        ? [
            {
              label:
                "Total Profile Views",

              value:
                summary
                  .totalViews,

              icon:
                "eye",

              variant:
                "blue",
            },

            {
              label:
                "Search Views",

              value:
                summary
                  .searchViews,

              icon:
                "search",

              variant:
                "green",
            },

            {
              label:
                "Maps Views",

              value:
                summary
                  .mapsViews,

              icon:
                "pin",

              variant:
                "orange",
            },

            {
              label:
                "Calls",

              value:
                summary
                  .callClicks,

              icon:
                "phone",

              variant:
                "blue",
            },

            {
              label:
                "Website Clicks",

              value:
                summary
                  .websiteClicks,

              icon:
                "globe",

              variant:
                "purple",
            },

            {
              label:
                "Direction Requests",

              value:
                summary
                  .directionRequests,

              icon:
                "direction",

              variant:
                "cyan",
            },
          ]
        : [];


    // ===================================================
    // WORK REPORT DATA
    // ===================================================

    const workSummary =
      workReport?.summary ||
      {};


    const postsPublished =
      Number(
        workSummary
          .postsPublished ||
        0
      );


    const reviewsReplied =
      Number(
        workSummary
          .reviewsReplied ||
        0
      );


    const totalWorkDone =
      postsPublished +
      reviewsReplied;


    const recentActivities =
      (
        workReport
          ?.activities ||
        []
      )
        .filter(
          (
            activity
          ) =>
            activity.type ===
              "post" ||
            activity.type ===
              "review"
        )
        .slice(
          0,
          3
        );


    const workCards = [
      {
        label:
          "Total Work Done",

        value:
          totalWorkDone,

        icon:
          "work",

        variant:
          "blue",
      },

      {
        label:
          "Google Posts Published",

        value:
          postsPublished,

        icon:
          "post",

        variant:
          "purple",
      },

      {
        label:
          "Review Replies",

        value:
          reviewsReplied,

        icon:
          "review",

        variant:
          "green",
      },
    ];


    // ===================================================
    // KEYWORD SELECTION
    // ===================================================

    useEffect(
      () => {
        const firstKeyword =
          keywordTrend
            ?.series
            ?.[0]
            ?.dataKey ||
          "";


        if (
          firstKeyword &&
          !keywordTrend
            .series
            .some(
              (
                item
              ) =>
                item.dataKey ===
                selectedKeywordMetric
            )
        ) {
          setSelectedKeywordMetric(
            firstKeyword
          );
        }
      },
      [
        keywordTrend,
        selectedKeywordMetric,
      ]
    );


    const selectedKeywordSeries =
      keywordTrend
        .series
        .find(
          (
            item
          ) =>
            item.dataKey ===
            selectedKeywordMetric
        ) ||
      keywordTrend
        .series?.[0];


    const workReportUrl =
      `/client/work-report?clientId=${encodeURIComponent(
        clientId || ""
      )}&year=${encodeURIComponent(
        year
      )}&month=${encodeURIComponent(
        month
      )}&type=all`;


    // ===================================================
    // RENDER
    // ===================================================

    return (
      <div className="client-dashboard-page">

        {/* ==============================================
            HERO
        ============================================== */}

        <section className="dashboard-hero">

          <div className="dashboard-hero-copy">

            <GoogleBadge />

            <h1>
              {businessName}
            </h1>

            <h2>
              Business Performance Dashboard
            </h2>

            <p>
              Track how customers discover and interact with your
              business on Google Search and Maps.
            </p>

          </div>


          <div
            className="dashboard-hero-art"
            aria-hidden="true"
          />

        </section>


        {/* ==============================================
            REPORT CONTROLS
        ============================================== */}

        <section
          className={`dashboard-report-controls ${
            businesses.length >
            1
              ? "has-business-selector"
              : ""
          }`}
        >

          {businesses.length >
            1 && (
            <label className="dashboard-control dashboard-business-control">

              <select
                value={
                  clientId ||
                  ""
                }
                onChange={
                  handleBusinessChange
                }
              >
                {businesses.map(
                  (
                    business
                  ) => (
                    <option
                      key={
                        business.clientId
                      }
                      value={
                        business.clientId
                      }
                    >
                      {
                        business.businessName
                      }
                    </option>
                  )
                )}
              </select>

            </label>
          )}


          <label className="dashboard-control">

            <div className="dashboard-control-input">

              <DashboardIcon type="calendar" />

              <select
                value={
                  month
                }
                onChange={(
                  event
                ) =>
                  setMonth(
                    event
                      .target
                      .value
                  )
                }
              >
                {MONTHS.map(
                  (
                    item
                  ) => (
                    <option
                      key={
                        item.value
                      }
                      value={
                        item.value
                      }
                    >
                      {
                        item.label
                      }
                    </option>
                  )
                )}
              </select>

            </div>

          </label>


          <label className="dashboard-control">

            <div className="dashboard-control-input">

              <DashboardIcon type="calendar" />

              <input
                type="number"
                min="2020"
                max="2100"
                value={
                  year
                }
                onChange={(
                  event
                ) =>
                  setYear(
                    event
                      .target
                      .value
                  )
                }
              />

            </div>

          </label>


          <button
            type="button"
            className="dashboard-load-btn"
            onClick={
              loadDashboard
            }
            disabled={
              isLoading
            }
          >

            <DashboardIcon type="chart" />

            <span>
              {
                isLoading
                  ? "Loading..."
                  : "Load Report"
              }
            </span>

          </button>


          <button
            type="button"
            className="dashboard-download-btn"
            onClick={
              downloadPdf
            }
            disabled={
              isDownloading ||
              !summary
            }
          >

            <DashboardIcon type="pdf" />

            <span>
              {
                isDownloading
                  ? "Preparing..."
                  : "Download PDF"
              }
            </span>

          </button>

        </section>


        {message && (
          <div className="dashboard-message">
            {message}
          </div>
        )}


        {/* ==============================================
            GOOGLE PERFORMANCE
        ============================================== */}

        {summary && (
          <>

            <section className="dashboard-section">

              <div className="dashboard-section-title compact">

                <div>
                  <h2>
                    Google Performance
                  </h2>
                </div>

              </div>


              <div className="dashboard-stats-grid">

                {statCards.map(
                  (
                    item
                  ) => (
                    <article
                      className="dashboard-stat-card"
                      key={
                        item.label
                      }
                    >

                      <div
                        className={`dashboard-stat-icon dashboard-stat-icon--${item.variant}`}
                      >
                        <DashboardIcon
                          type={
                            item.icon
                          }
                        />
                      </div>


                      <div className="dashboard-stat-content">

                        <p>
                          {
                            item.label
                          }
                        </p>

                        <h3>
                          {
                            formatNumber(
                              item.value
                            )
                          }
                        </h3>

                      </div>


                      <MiniSparkline />

                    </article>
                  )
                )}

              </div>

            </section>


            {/* ==========================================
                PERFORMANCE GRAPHS
            ========================================== */}

            <section className="dashboard-charts-grid">

              <article className="dashboard-panel dashboard-chart-panel">

                <div className="dashboard-panel-header">

                  <div>
                    <h2>
                      Daily Visibility Trend
                    </h2>

                    <p>
                      See how your profile visibility changes throughout the month.
                    </p>
                  </div>


                  <MetricTabs
                    items={
                      visibilityMetrics
                    }
                    value={
                      visibilityMetric
                    }
                    onChange={
                      setVisibilityMetric
                    }
                  />

                </div>


                <div className="dashboard-chart-box">

                  <ResponsiveContainer
                    width="100%"
                    height={205}
                  >

                    <LineChart
                      data={
                        dailyData
                      }
                      margin={{
                        top:
                          8,

                        right:
                          8,

                        left:
                          -18,

                        bottom:
                          0,
                      }}
                    >

                      <CartesianGrid
                        strokeDasharray="4 5"
                        vertical={
                          false
                        }
                        stroke="#e8eef5"
                      />


                      <XAxis
                        dataKey="date"
                        tickFormatter={
                          formatChartDate
                        }
                        tick={{
                          fontSize:
                            9,

                          fill:
                            "#7c8da5",
                        }}
                        axisLine={
                          false
                        }
                        tickLine={
                          false
                        }
                      />


                      <YAxis
                        tick={{
                          fontSize:
                            9,

                          fill:
                            "#7c8da5",
                        }}
                        axisLine={
                          false
                        }
                        tickLine={
                          false
                        }
                        width={
                          38
                        }
                      />


                      <Tooltip
                        content={
                          <DashboardChartTooltip />
                        }
                      />


                      <Line
                        type="monotone"
                        dataKey={
                          activeVisibilityMetric
                            .key
                        }
                        name={
                          activeVisibilityMetric
                            .chartLabel
                        }
                        stroke="#13a5dd"
                        strokeWidth={
                          2.5
                        }
                        dot={
                          false
                        }
                        activeDot={{
                          r:
                            4,
                        }}
                      />

                    </LineChart>

                  </ResponsiveContainer>

                </div>

              </article>


              <article className="dashboard-panel dashboard-chart-panel">

                <div className="dashboard-panel-header">

                  <div>
                    <h2>
                      Customer Actions
                    </h2>

                    <p>
                      Track the actions customers take after finding your profile.
                    </p>
                  </div>


                  <MetricTabs
                    items={
                      actionMetrics
                    }
                    value={
                      actionMetric
                    }
                    onChange={
                      setActionMetric
                    }
                  />

                </div>


                <div className="dashboard-chart-box">

                  <ResponsiveContainer
                    width="100%"
                    height={205}
                  >

                    <BarChart
                      data={
                        dailyData
                      }
                      margin={{
                        top:
                          8,

                        right:
                          8,

                        left:
                          -18,

                        bottom:
                          0,
                      }}
                    >

                      <CartesianGrid
                        strokeDasharray="4 5"
                        vertical={
                          false
                        }
                        stroke="#e8eef5"
                      />


                      <XAxis
                        dataKey="date"
                        tickFormatter={
                          formatChartDate
                        }
                        tick={{
                          fontSize:
                            9,

                          fill:
                            "#7c8da5",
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
                            9,

                          fill:
                            "#7c8da5",
                        }}
                        axisLine={
                          false
                        }
                        tickLine={
                          false
                        }
                        width={
                          38
                        }
                      />


                      <Tooltip
                        content={
                          <DashboardChartTooltip />
                        }
                      />


                      <Bar
                        dataKey={
                          activeActionMetric
                            .key
                        }
                        name={
                          activeActionMetric
                            .chartLabel
                        }
                        fill="#18b7ae"
                        radius={[
                          5,
                          5,
                          0,
                          0,
                        ]}
                        maxBarSize={
                          22
                        }
                      />

                    </BarChart>

                  </ResponsiveContainer>

                </div>

              </article>

            </section>


            {/* ==========================================
                WORK COMPLETED
            ========================================== */}

            <section className="dashboard-panel dashboard-work-panel">

              <div className="dashboard-section-title">

                <div>

                  <h2>
                    Work Completed This Month
                  </h2>

                  <p>
                    Google Business Profile work completed by our team.
                  </p>

                </div>


                <Link
                  to={
                    workReportUrl
                  }
                  className="dashboard-view-all-link"
                >
                  View Full Work Report
                  <span>
                    →
                  </span>
                </Link>

              </div>


              <div className="dashboard-work-stats-grid">

                {workCards.map(
                  (
                    item
                  ) => (
                    <article
                      className="dashboard-work-stat-card"
                      key={
                        item.label
                      }
                    >

                      <div
                        className={`dashboard-work-icon dashboard-work-icon--${item.variant}`}
                      >
                        <DashboardIcon
                          type={
                            item.icon
                          }
                        />
                      </div>


                      <div>

                        <span>
                          {
                            item.label
                          }
                        </span>

                        <strong>
                          {
                            formatNumber(
                              item.value
                            )
                          }
                        </strong>

                      </div>

                    </article>
                  )
                )}

              </div>

            </section>


            {/* ==========================================
                RECENT WORK
            ========================================== */}

            <section className="dashboard-panel dashboard-recent-work-panel">

              <div className="dashboard-section-title compact">

                <div>

                  <h2>
                    Recent Work
                  </h2>

                  <p>
                    Latest completed work for your Google Business Profile.
                  </p>

                </div>

              </div>

              {recentActivities.length >
                0 ? (
                <div className="dashboard-recent-work-list">

                  {recentActivities.map(
                    (
                      activity,
                      index
                    ) => {
                      const status =
                        getActivityStatus(
                          activity
                        );

                      const hasPoster =
                        activity
                          ?.poster
                          ?.publicUrl;

                      return (
                        <article
                          className="dashboard-work-row"
                          key={
                            activity.id ||
                            activity._id ||
                            `${activity.type}-${index}`
                          }
                        >

                          <div className="dashboard-work-preview">

                            {hasPoster
                              ? (
                                <img
                                  src={
                                    activity
                                      .poster
                                      .publicUrl
                                  }
                                  alt={
                                    getActivitySubtitle(
                                      activity
                                    )
                                  }
                                />
                              )
                              : (
                                <div
                                  className={`dashboard-work-preview-placeholder ${
                                    activity.type ===
                                    "review"
                                      ? "review"
                                      : "post"
                                  }`}
                                >
                                  <DashboardIcon
                                    type={
                                      activity.type ===
                                      "review"
                                        ? "review"
                                        : "post"
                                    }
                                  />
                                </div>
                              )}

                          </div>


                          <div className="dashboard-work-row-content">

                            <strong>
                              {
                                getActivityTypeLabel(
                                  activity
                                )
                              }
                            </strong>

                            <p>
                              {
                                getActivitySubtitle(
                                  activity
                                )
                              }
                            </p>

                          </div>


                          <span
                            className={`dashboard-work-status ${status.className}`}
                          >
                            {
                              status.label
                            }
                          </span>


                          <div className="dashboard-work-date">

                            <DashboardIcon type="calendar" />

                            <span>
                              {
                                formatActivityDate(
                                  activity.date ||
                                  activity.createdAt ||
                                  activity.updatedAt
                                )
                              }
                            </span>

                          </div>

                        </article>
                      );
                    }
                  )}

                </div>
              ) : (
                <div className="dashboard-compact-empty">
                  No work activity found for this month.
                </div>
              )}

            </section>

            {/* ==========================================
                KEYWORDS + KEYWORD TREND
            ========================================== */}

            <section className="dashboard-search-grid">

              {/* TOP KEYWORDS */}

              <article className="dashboard-panel dashboard-keyword-panel">

                <div className="dashboard-section-title compact">

                  <div>

                    <h2>
                      Top Search Keywords
                    </h2>

                    <p>
                      Top 5 search terms that brought customers to your business.
                    </p>

                  </div>

                </div>

                {compactKeywords.length >
                  0 ? (
                  <div className="dashboard-compact-keyword-table">

                    <div className="dashboard-keyword-table-head">

                      <span>
                        #
                      </span>

                      <span>
                        Keyword
                      </span>

                      <span>
                        Impressions
                      </span>

                    </div>

                    {compactKeywords.map(
                      (
                        item,
                        index
                      ) => (
                        <div
                          className="dashboard-keyword-row"
                          key={
                            item._id ||
                            item.keyword ||
                            index
                          }
                        >

                          <span className="dashboard-keyword-rank">
                            {
                              index +
                              1
                            }
                          </span>

                          <strong>
                            {
                              item.keyword
                            }
                          </strong>

                          <span className="dashboard-keyword-value">
                            {
                              item.displayValue ||
                              formatNumber(
                                item.impressions
                              )
                            }
                          </span>

                        </div>
                      )
                    )}

                  </div>
                ) : (
                  <div className="dashboard-compact-empty keyword">
                    No keyword data found for this month.
                  </div>
                )}

              </article>

              {/* KEYWORD TREND */}

              <article className="dashboard-panel dashboard-keyword-trend-panel">

                <div className="dashboard-section-title compact dashboard-trend-title">

                  <div>

                    <h2>
                      Monthly Keyword Trend
                    </h2>

                    <p>
                      Compare the recent impression trend for your top search keywords.
                    </p>

                  </div>

                  {keywordTrend
                    .series
                    .length >
                    0 && (
                    <select
                      className="dashboard-keyword-select"
                      value={
                        selectedKeywordSeries
                          ?.dataKey ||
                        ""
                      }
                      onChange={(
                        event
                      ) =>
                        setSelectedKeywordMetric(
                          event
                            .target
                            .value
                        )
                      }
                    >
                      {keywordTrend
                        .series
                        .map(
                          (
                            item
                          ) => (
                            <option
                              key={
                                item.dataKey
                              }
                              value={
                                item.dataKey
                              }
                            >
                              {
                                item.keyword
                              }
                            </option>
                          )
                        )}
                    </select>
                  )}

                </div>

                <div className="dashboard-keyword-chart">

                  {keywordTrend
                    .data
                    .length >
                    0 &&
                  selectedKeywordSeries ? (
                    <ResponsiveContainer
                      width="100%"
                      height={205}
                    >

                      <LineChart
                        data={
                          keywordTrend
                            .data
                        }
                        margin={{
                          top:
                            10,

                          right:
                            10,

                          left:
                            -18,

                          bottom:
                            0,
                        }}
                      >

                        <CartesianGrid
                          strokeDasharray="4 5"
                          vertical={
                            false
                          }
                          stroke="#e8eef5"
                        />

                        <XAxis
                          dataKey="month"
                          tick={{
                            fontSize:
                              9,

                            fill:
                              "#7c8da5",
                          }}
                          axisLine={
                            false
                          }
                          tickLine={
                            false
                          }
                        />

                        <YAxis
                          tick={{
                            fontSize:
                              9,

                            fill:
                              "#7c8da5",
                          }}
                          axisLine={
                            false
                          }
                          tickLine={
                            false
                          }
                          width={
                            38
                          }
                        />

                        <Tooltip
                          content={
                            <DashboardChartTooltip />
                          }
                        />

                        <Line
                          type="monotone"
                          dataKey={
                            selectedKeywordSeries
                              .dataKey
                          }
                          name={
                            selectedKeywordSeries
                              .keyword
                          }
                          stroke="#1688e8"
                          strokeWidth={
                            2.5
                          }
                          dot={{
                            r:
                              2.5,

                            fill:
                              "#1688e8",
                          }}
                          activeDot={{
                            r:
                              4,
                          }}
                        />

                      </LineChart>

                    </ResponsiveContainer>
                  ) : (
                    <div className="dashboard-compact-empty keyword-chart">
                      No keyword trend data available.
                    </div>
                  )}

                </div>

              </article>

            </section>

          </>
        )}

      </div>
    );
  };

export default ClientDashboard;