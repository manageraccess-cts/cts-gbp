import {
  useEffect,
  useState,
} from "react";

import {
  useParams,
  useSearchParams,
} from "react-router-dom";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend,
} from "recharts";

import api from "../api/axiosInstance";

import "../css/clientDashboard.css";


// =====================================================
// MONTHS
// =====================================================

const MONTHS = [
  {
    value: "1",
    label: "January",
  },
  {
    value: "2",
    label: "February",
  },
  {
    value: "3",
    label: "March",
  },
  {
    value: "4",
    label: "April",
  },
  {
    value: "5",
    label: "May",
  },
  {
    value: "6",
    label: "June",
  },
  {
    value: "7",
    label: "July",
  },
  {
    value: "8",
    label: "August",
  },
  {
    value: "9",
    label: "September",
  },
  {
    value: "10",
    label: "October",
  },
  {
    value: "11",
    label: "November",
  },
  {
    value: "12",
    label: "December",
  },
];


// =====================================================
// FORMAT NUMBER
// =====================================================

const formatNumber = (
  value
) => {
  return Number(
    value || 0
  ).toLocaleString(
    "en-IN"
  );
};


// =====================================================
// MONTH LABEL
// =====================================================

const getMonthLabel = (
  monthValue
) => {
  return (
    MONTHS.find(
      (item) =>
        item.value ===
        String(
          monthValue
        )
    )?.label ||
    monthValue
  );
};


// =====================================================
// CLIENT DASHBOARD
// =====================================================

const ClientDashboard = () => {
  const {
    clientId:
      routeClientId,
  } = useParams();


  const [
    searchParams,
    setSearchParams,
  ] =
    useSearchParams();


  // ===================================================
  // LOGGED-IN USER
  // ===================================================

  const loggedUser =
    JSON.parse(
      localStorage.getItem(
        "user"
      ) || "{}"
    );


  const businesses =
    Array.isArray(
      loggedUser.businesses
    )
      ? loggedUser.businesses
      : [];


  // ===================================================
  // SELECTED BUSINESS
  //
  // Priority:
  //
  // 1. clientId from URL query
  // 2. route clientId if route contains one
  // 3. primary clientId from logged-in user
  // ===================================================

  const queryClientId =
    searchParams.get(
      "clientId"
    );


  const clientId =
    queryClientId ||
    routeClientId ||
    loggedUser.clientId;


  // ===================================================
  // REPORT FILTERS
  // ===================================================

  const [
    year,
    setYear,
  ] =
    useState(
      searchParams.get(
        "year"
      ) || "2026"
    );


  const [
    month,
    setMonth,
  ] =
    useState(
      searchParams.get(
        "month"
      ) || "6"
    );


  // ===================================================
  // STATE
  // ===================================================

  const [
    data,
    setData,
  ] =
    useState(
      null
    );


  const [
    message,
    setMessage,
  ] =
    useState(
      ""
    );


  const [
    isLoading,
    setIsLoading,
  ] =
    useState(
      false
    );


  const [
    isDownloading,
    setIsDownloading,
  ] =
    useState(
      false
    );


  // ===================================================
  // LOAD WHEN BUSINESS CHANGES
  // ===================================================

  useEffect(
    () => {
      if (
        !clientId
      ) {
        setData(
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
  // LOAD DASHBOARD
  // ===================================================

  const loadDashboard =
    async () => {
      if (
        !clientId
      ) {
        setData(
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


        const res =
          await api.get(
            `/cts/clients/${clientId}/dashboard`,
            {
              params: {
                year,
                month,
              },
            }
          );


        setData(
          res.data
        );


        // IMPORTANT:
        // Keep selected business in URL.
        setSearchParams({
          clientId,
          year,
          month,
        });
      } catch (
        error
      ) {
        setData(
          null
        );

        setMessage(
          error.response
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

      setMessage(
        ""
      );


      // Keep same dashboard route.
      // Change business using URL query.
      setSearchParams({
        clientId:
          selectedClientId,

        year,

        month,
      });
    };


  // ===================================================
  // DOWNLOAD PDF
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
          window.URL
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


        document.body
          .appendChild(
            link
          );


        link.click();

        link.remove();


        window.URL
          .revokeObjectURL(
            url
          );
      } catch (
        error
      ) {
        setMessage(
          error.response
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


  const keywordTrend =
    data?.keywordTrend ||
    {
      series: [],
      data: [],
    };


  // ===================================================
  // STAT CARDS
  // ===================================================

  const statCards =
    summary
      ? [
          {
            label:
              "Total Profile Views",

            value:
              summary.totalViews,

            icon:
              "👁️",

            note:
              "Overall Google profile visibility",
          },

          {
            label:
              "Search Views",

            value:
              summary.searchViews,

            icon:
              "🔎",

            note:
              "Views from Google Search",
          },

          {
            label:
              "Maps Views",

            value:
              summary.mapsViews,

            icon:
              "📍",

            note:
              "Views from Google Maps",
          },

          {
            label:
              "Calls",

            value:
              summary.callClicks,

            icon:
              "📞",

            note:
              "Customer call actions",
          },

          {
            label:
              "Website Clicks",

            value:
              summary.websiteClicks,

            icon:
              "🌐",

            note:
              "Visitors sent to website",
          },

          {
            label:
              "Direction Requests",

            value:
              summary.directionRequests,

            icon:
              "🧭",

            note:
              "Customers asking directions",
          },
        ]
      : [];


  // ===================================================
  // JSX
  // ===================================================

  return (
    <div className="client-dashboard-page">

      {/* =================================================
          PAGE HEADING
      ================================================= */}

      <div className="dashboard-page-heading">

        <div>

          <span className="dashboard-eyebrow">
            Google Business Profile Report
          </span>


          <h1>
            Business Performance Dashboard
          </h1>


          <p>
            Track how customers discover and interact with your business on
            Google Search and Maps.
          </p>

        </div>

      </div>


      {/* =================================================
          BUSINESS SELECTOR
      ================================================= */}

      {businesses.length >
        1 && (
        <div className="dashboard-filter-card">

          <div>

            <h2>
              Select Business
            </h2>


            <p>
              Choose which business dashboard you want to view.
            </p>

          </div>


          <div className="dashboard-filter-controls">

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

          </div>

        </div>
      )}


      {/* =================================================
          REPORT FILTER
      ================================================= */}

      <div className="dashboard-filter-card">

        <div>

          <h2>
            Select Report Month
          </h2>


          <p>
            Choose the month and year to view your saved performance report.
          </p>

        </div>


        <div className="dashboard-filter-controls">

          <select
            value={
              month
            }
            onChange={(
              event
            ) =>
              setMonth(
                event.target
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


          <input
            type="number"
            placeholder="Year"
            value={
              year
            }
            onChange={(
              event
            ) =>
              setYear(
                event.target
                  .value
              )
            }
          />


          <button
            type="button"
            onClick={
              loadDashboard
            }
            disabled={
              isLoading
            }
          >

            {isLoading
              ? "Loading..."
              : "Load Report"}

          </button>

        </div>

      </div>


      {/* =================================================
          MESSAGE
      ================================================= */}

      {message && (
        <div className="dashboard-message">
          {message}
        </div>
      )}


      {/* =================================================
          BUSINESS HERO
      ================================================= */}

      {client && (
        <section className="dashboard-hero-card">

          <div>

            <span className="report-month-badge">

              {getMonthLabel(
                month
              )}{" "}

              {year} Report

            </span>


            <h2>
              {
                client.businessName
              }
            </h2>


            <p>

              {client.businessCategory ||
                "Business"}{" "}

              •{" "}

              {client.businessLocation ||
                "Location not added"}

            </p>


            <div className="google-business-pill">

              <span>
                Google Business
              </span>


              <b>
                {client.googleBusinessTitle ||
                  "-"}
              </b>

            </div>

          </div>


          {summary && (
            <div className="hero-report-action">

              <button
                type="button"
                className="download-report-btn"
                onClick={
                  downloadPdf
                }
                disabled={
                  isDownloading
                }
              >

                {isDownloading
                  ? "Preparing PDF..."
                  : "Download PDF Report"}

              </button>


              <p>
                Share this report with your team or business owner.
              </p>

            </div>
          )}

        </section>
      )}


      {/* =================================================
          REPORT DATA
      ================================================= */}

      {summary && (
        <>

          {/* =================================================
              STAT CARDS
          ================================================= */}

          <section className="dashboard-stats-grid">

            {statCards.map(
              (
                item
              ) => (
                <div
                  className="dashboard-stat-card"
                  key={
                    item.label
                  }
                >

                  <div className="stat-icon">
                    {
                      item.icon
                    }
                  </div>


                  <div>

                    <p>
                      {
                        item.label
                      }
                    </p>


                    <h3>

                      {formatNumber(
                        item.value
                      )}

                    </h3>


                    <span>
                      {
                        item.note
                      }
                    </span>

                  </div>

                </div>
              )
            )}

          </section>


          {/* =================================================
              CHARTS
          ================================================= */}

          <section className="dashboard-two-column">

            {/* ===============================================
                VISIBILITY
            =============================================== */}

            <div className="dashboard-chart-card">

              <div className="chart-card-header">

                <div>

                  <h2>
                    Daily Visibility Trend
                  </h2>


                  <p>
                    Total views, search views, and maps views by day.
                  </p>

                </div>

              </div>


              <div className="dashboard-chart-box">

                <ResponsiveContainer
                  width="100%"
                  height={
                    360
                  }
                >

                  <LineChart
                    data={
                      dailyData
                    }
                  >

                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#e5e7eb"
                    />


                    <XAxis
                      dataKey="date"
                      tick={{
                        fontSize:
                          11,
                      }}
                    />


                    <YAxis
                      tick={{
                        fontSize:
                          11,
                      }}
                    />


                    <Tooltip />

                    <Legend />


                    <Line
                      type="monotone"
                      dataKey="totalViews"
                      name="Total Views"
                      stroke="#2563eb"
                      strokeWidth={
                        3
                      }
                      dot={
                        false
                      }
                    />


                    <Line
                      type="monotone"
                      dataKey="searchViews"
                      name="Search Views"
                      stroke="#06b6d4"
                      strokeWidth={
                        3
                      }
                      dot={
                        false
                      }
                    />


                    <Line
                      type="monotone"
                      dataKey="mapsViews"
                      name="Maps Views"
                      stroke="#10b981"
                      strokeWidth={
                        3
                      }
                      dot={
                        false
                      }
                    />

                  </LineChart>

                </ResponsiveContainer>

              </div>

            </div>


            {/* ===============================================
                CUSTOMER ACTIONS
            =============================================== */}

            <div className="dashboard-chart-card">

              <div className="chart-card-header">

                <div>

                  <h2>
                    Customer Actions
                  </h2>


                  <p>
                    Calls, website clicks, and direction requests by day.
                  </p>

                </div>

              </div>


              <div className="dashboard-chart-box">

                <ResponsiveContainer
                  width="100%"
                  height={
                    320
                  }
                >

                  <BarChart
                    data={
                      dailyData
                    }
                  >

                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#e5e7eb"
                    />


                    <XAxis
                      dataKey="date"
                      tick={{
                        fontSize:
                          11,
                      }}
                    />


                    <YAxis
                      tick={{
                        fontSize:
                          11,
                      }}
                    />


                    <Tooltip />

                    <Legend />


                    <Bar
                      dataKey="callClicks"
                      name="Calls"
                      fill="#2563eb"
                      radius={[
                        8,
                        8,
                        0,
                        0,
                      ]}
                    />


                    <Bar
                      dataKey="websiteClicks"
                      name="Website Clicks"
                      fill="#06b6d4"
                      radius={[
                        8,
                        8,
                        0,
                        0,
                      ]}
                    />


                    <Bar
                      dataKey="directionRequests"
                      name="Directions"
                      fill="#10b981"
                      radius={[
                        8,
                        8,
                        0,
                        0,
                      ]}
                    />

                  </BarChart>

                </ResponsiveContainer>

              </div>

            </div>

          </section>


          {/* =================================================
              TOP SEARCH KEYWORDS
          ================================================= */}

          <section className="dashboard-card">

            <div className="chart-card-header">

              <div>

                <h2>
                  Top Search Keywords
                </h2>


                <p>
                  Search terms people used to find this business on Google
                  Search or Maps.
                </p>

              </div>

            </div>


            <div className="dashboard-table-wrapper">

              <table>

                <thead>

                  <tr>

                    <th>
                      Rank
                    </th>

                    <th>
                      Keyword
                    </th>

                    <th>
                      Impressions
                    </th>

                    <th>
                      Value Type
                    </th>

                  </tr>

                </thead>


                <tbody>

                  {topKeywords.map(
                    (
                      item,
                      index
                    ) => (
                      <tr
                        key={
                          item._id ||
                          item.keyword
                        }
                      >

                        <td>

                          <span className="rank-badge">

                            {
                              index +
                              1
                            }

                          </span>

                        </td>


                        <td>

                          <b>
                            {
                              item.keyword
                            }
                          </b>

                        </td>


                        <td>

                          {item.displayValue ||
                            item.impressions}

                        </td>


                        <td>

                          <span className="keyword-type-pill">

                            {
                              item.valueType
                            }

                          </span>

                        </td>

                      </tr>
                    )
                  )}


                  {topKeywords.length ===
                    0 && (
                    <tr>

                      <td
                        colSpan="4"
                      >
                        No keyword data found. Keywords must be synced first.
                      </td>

                    </tr>
                  )}

                </tbody>

              </table>

            </div>

          </section>


          {/* =================================================
              MONTHLY KEYWORD TREND
          ================================================= */}

          <section className="dashboard-card">

            <div className="chart-card-header">

              <div>

                <h2>
                  Monthly Keyword Trend
                </h2>


                <p>
                  Last 6 months keyword impression trend for top keywords.
                </p>

              </div>

            </div>


            <div className="dashboard-chart-box">

              <ResponsiveContainer
                width="100%"
                height={
                  360
                }
              >

                <LineChart
                  data={
                    keywordTrend.data ||
                    []
                  }
                >

                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#e5e7eb"
                  />


                  <XAxis
                    dataKey="month"
                    tick={{
                      fontSize:
                        11,
                    }}
                  />


                  <YAxis
                    tick={{
                      fontSize:
                        11,
                    }}
                  />


                  <Tooltip />

                  <Legend />


                  {(keywordTrend.series ||
                    []).map(
                    (
                      item,
                      index
                    ) => {
                      const colors = [
                        "#2563eb",
                        "#06b6d4",
                        "#10b981",
                        "#f59e0b",
                        "#8b5cf6",
                      ];


                      return (
                        <Line
                          key={
                            item.dataKey
                          }
                          type="monotone"
                          dataKey={
                            item.dataKey
                          }
                          name={
                            item.keyword
                          }
                          stroke={
                            colors[
                              index %
                                colors.length
                            ]
                          }
                          strokeWidth={
                            3
                          }
                          dot={
                            false
                          }
                        />
                      );
                    }
                  )}

                </LineChart>

              </ResponsiveContainer>

            </div>

          </section>


          {/* =================================================
              DAILY PERFORMANCE
          ================================================= */}

          <section className="dashboard-card">

            <div className="chart-card-header">

              <div>

                <h2>
                  Daily Performance Data
                </h2>


                <p>
                  Complete daily breakdown for the selected report month.
                </p>

              </div>

            </div>


            <div className="dashboard-table-wrapper">

              <table>

                <thead>

                  <tr>

                    <th>
                      Date
                    </th>

                    <th>
                      Total Views
                    </th>

                    <th>
                      Search
                    </th>

                    <th>
                      Maps
                    </th>

                    <th>
                      Calls
                    </th>

                    <th>
                      Website
                    </th>

                    <th>
                      Directions
                    </th>

                  </tr>

                </thead>


                <tbody>

                  {dailyData.map(
                    (
                      day
                    ) => (
                      <tr
                        key={
                          day.date
                        }
                      >

                        <td>
                          {
                            day.date
                          }
                        </td>


                        <td>

                          {formatNumber(
                            day.totalViews
                          )}

                        </td>


                        <td>

                          {formatNumber(
                            day.searchViews
                          )}

                        </td>


                        <td>

                          {formatNumber(
                            day.mapsViews
                          )}

                        </td>


                        <td>

                          {formatNumber(
                            day.callClicks
                          )}

                        </td>


                        <td>

                          {formatNumber(
                            day.websiteClicks
                          )}

                        </td>


                        <td>

                          {formatNumber(
                            day.directionRequests
                          )}

                        </td>

                      </tr>
                    )
                  )}


                  {dailyData.length ===
                    0 && (
                    <tr>

                      <td
                        colSpan="7"
                      >
                        No saved data found for this month.
                      </td>

                    </tr>
                  )}

                </tbody>

              </table>

            </div>

          </section>

        </>
      )}

    </div>
  );
};


export default ClientDashboard;