import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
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

const formatNumber = (value) =>
  Number(value || 0).toLocaleString("en-IN");

const getMonthLabel = (monthValue) =>
  MONTHS.find((item) => item.value === String(monthValue))?.label ||
  monthValue;

const formatChartDate = (value) => {
  if (!value) return "";
  const parts = String(value).split("-");
  if (parts.length === 3) return parts[2];
  return value;
};

const DashboardIcon = ({ type }) => {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.9",
    strokeLinecap: "round",
    strokeLinejoin: "round",
  };

  const icons = {
    eye: (
      <>
        <path {...common} d="M2.2 12s3.5-6 9.8-6 9.8 6 9.8 6-3.5 6-9.8 6-9.8-6-9.8-6Z" />
        <circle {...common} cx="12" cy="12" r="2.6" />
      </>
    ),
    search: (
      <>
        <circle {...common} cx="10.7" cy="10.7" r="6.2" />
        <path {...common} d="m15.4 15.4 4.2 4.2" />
      </>
    ),
    pin: (
      <>
        <path {...common} d="M20 10.2c0 5.4-8 11.6-8 11.6S4 15.6 4 10.2a8 8 0 1 1 16 0Z" />
        <circle {...common} cx="12" cy="10" r="2.5" />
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
        <circle {...common} cx="12" cy="12" r="8.5" />
        <path {...common} d="M3.7 12h16.6M12 3.5c2.2 2.3 3.4 5.2 3.4 8.5S14.2 18.2 12 20.5M12 3.5C9.8 5.8 8.6 8.7 8.6 12s1.2 6.2 3.4 8.5" />
      </>
    ),
    direction: (
      <>
        <path {...common} d="m12 2 9 10-9 10-9-10L12 2Z" />
        <path {...common} d="M9 15v-3.5h6.5M13.5 9.5l2 2-2 2" />
      </>
    ),
    calendar: (
      <>
        <rect {...common} x="3" y="5" width="18" height="16" rx="2" />
        <path {...common} d="M7 3v4M17 3v4M3 9h18" />
      </>
    ),
    chart: (
      <>
        <path {...common} d="M4 20V10M10 20V5M16 20v-8M22 20V3" />
      </>
    ),
    pdf: (
      <>
        <path {...common} d="M6 2h8l4 4v16H6V2Z" />
        <path {...common} d="M14 2v5h5" />
        <path {...common} d="M8.5 16h7M8.5 19h5" />
      </>
    ),
    location: (
      <>
        <path {...common} d="M12 21s7-5.1 7-11a7 7 0 1 0-14 0c0 5.9 7 11 7 11Z" />
        <circle {...common} cx="12" cy="10" r="2" />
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

const GoogleBadge = () => (
  <div className="dashboard-google-badge">
    <span className="dashboard-google-g">G</span>
    <span>Google Business Profile</span>
  </div>
);

const MiniSparkline = ({ variant }) => (
  <svg
    className={`dashboard-mini-spark dashboard-mini-spark--${variant}`}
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
    <path
      d="M2 39 C16 38, 17 22, 30 23 C44 24, 44 36, 57 33 C71 30, 70 15, 83 16 C97 17, 98 28, 118 11 L118 50 L2 50 Z"
      fill="currentColor"
      opacity="0.08"
    />
  </svg>
);

const DashboardChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;

  return (
    <div className="dashboard-chart-tooltip">
      <span>{label}</span>
      <strong>{formatNumber(payload[0]?.value)}</strong>
    </div>
  );
};

const MetricTabs = ({ items, value, onChange }) => (
  <div className="dashboard-metric-tabs">
    {items.map((item) => (
      <button
        key={item.key}
        type="button"
        className={value === item.key ? "active" : ""}
        onClick={() => onChange(item.key)}
      >
        {item.label}
      </button>
    ))}
  </div>
);

const ClientDashboard = () => {
  const { clientId: routeClientId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const loggedUser = JSON.parse(sessionStorage.getItem("user") || "{}");
  const businesses = Array.isArray(loggedUser.businesses)
    ? loggedUser.businesses
    : [];

  const queryClientId = searchParams.get("clientId");

  const clientId =
    queryClientId ||
    routeClientId ||
    loggedUser.clientId ||
    businesses?.[0]?.clientId;

  const [year, setYear] = useState(
    searchParams.get("year") || String(new Date().getFullYear())
  );

  const [month, setMonth] = useState(
    searchParams.get("month") || String(new Date().getMonth() + 1)
  );

  const [data, setData] = useState(null);
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const [visibilityMetric, setVisibilityMetric] =
    useState("totalViews");
  const [actionMetric, setActionMetric] = useState("callClicks");
  const [selectedKeywordMetric, setSelectedKeywordMetric] =
    useState("");

  const loadDashboard = async () => {
    if (!clientId) {
      setData(null);
      setMessage("No business is assigned to this login.");
      return;
    }

    try {
      setIsLoading(true);
      setMessage("");

      const res = await api.get(
        `/cts/clients/${clientId}/dashboard`,
        {
          params: {
            year,
            month,
          },
        }
      );

      setData(res.data);

      setSearchParams({
        clientId,
        year,
        month,
      });
    } catch (error) {
      setData(null);
      setMessage(
        error.response?.data?.message ||
          "Failed to load dashboard"
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!clientId) {
      setData(null);
      setMessage("No business is assigned to this login.");
      return;
    }

    loadDashboard();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId]);

  const handleBusinessChange = (event) => {
    const selectedClientId = event.target.value;

    if (!selectedClientId) return;

    setData(null);
    setMessage("");

    setSearchParams({
      clientId: selectedClientId,
      year,
      month,
    });
  };

  const downloadPdf = async () => {
    if (!clientId) return;

    try {
      setIsDownloading(true);
      setMessage("");

      const res = await api.get(
        `/cts/clients/${clientId}/report-pdf`,
        {
          params: {
            year,
            month,
          },
          responseType: "blob",
        }
      );

      const url = window.URL.createObjectURL(
        new Blob([res.data])
      );

      const link = document.createElement("a");

      link.href = url;

      link.setAttribute(
        "download",
        `${clientId}-${year}-${month}-gbp-report.pdf`
      );

      document.body.appendChild(link);

      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
          "Failed to download PDF report"
      );
    } finally {
      setIsDownloading(false);
    }
  };

  const summary = data?.summary;
  const dailyData = data?.dailyData || [];
  const client = data?.client;
  const topKeywords = data?.topKeywords || [];

  const keywordTrend = data?.keywordTrend || {
    series: [],
    data: [],
  };

  const selectedBusiness = useMemo(
    () =>
      businesses.find(
        (business) =>
          String(business.clientId) === String(clientId)
      ),
    [businesses, clientId]
  );

  const businessName =
    client?.businessName ||
    selectedBusiness?.businessName ||
    loggedUser.businessName ||
    "Your Business";

  const businessCategory =
    client?.businessCategory ||
    selectedBusiness?.businessCategory ||
    "Business";

  const businessLocation =
    client?.businessLocation ||
    selectedBusiness?.businessLocation ||
    "Location not added";

  const businessInitial = businessName
    .trim()
    .charAt(0)
    .toUpperCase();

  const visibilityMetrics = [
    {
      key: "totalViews",
      label: "Total Views",
      chartLabel: "Total Profile Views",
    },
    {
      key: "searchViews",
      label: "Search Views",
      chartLabel: "Search Views",
    },
    {
      key: "mapsViews",
      label: "Maps Views",
      chartLabel: "Maps Views",
    },
  ];

  const actionMetrics = [
    {
      key: "callClicks",
      label: "Calls",
      chartLabel: "Calls",
    },
    {
      key: "websiteClicks",
      label: "Website Clicks",
      chartLabel: "Website Clicks",
    },
    {
      key: "directionRequests",
      label: "Directions",
      chartLabel: "Direction Requests",
    },
  ];

  const activeVisibilityMetric =
    visibilityMetrics.find(
      (item) => item.key === visibilityMetric
    ) || visibilityMetrics[0];

  const activeActionMetric =
    actionMetrics.find(
      (item) => item.key === actionMetric
    ) || actionMetrics[0];

  const statCards = summary
    ? [
        {
          label: "Total Profile Views",
          value: summary.totalViews,
          icon: "eye",
          note: "Overall Google profile visibility",
          variant: "green",
        },
        {
          label: "Search Views",
          value: summary.searchViews,
          icon: "search",
          note: "Views from Google Search",
          variant: "blue",
        },
        {
          label: "Maps Views",
          value: summary.mapsViews,
          icon: "pin",
          note: "Views from Google Maps",
          variant: "pink",
        },
        {
          label: "Calls",
          value: summary.callClicks,
          icon: "phone",
          note: "Customers called your business",
          variant: "green",
        },
        {
          label: "Website Clicks",
          value: summary.websiteClicks,
          icon: "globe",
          note: "Visitors went to your website",
          variant: "purple",
        },
        {
          label: "Direction Requests",
          value: summary.directionRequests,
          icon: "direction",
          note: "Customers asked for directions",
          variant: "orange",
        },
      ]
    : [];

  useEffect(() => {
    const firstKeyword =
      keywordTrend?.series?.[0]?.dataKey || "";

    if (
      firstKeyword &&
      !keywordTrend.series.some(
        (item) => item.dataKey === selectedKeywordMetric
      )
    ) {
      setSelectedKeywordMetric(firstKeyword);
    }
  }, [keywordTrend, selectedKeywordMetric]);

  const selectedKeywordSeries =
    keywordTrend.series.find(
      (item) => item.dataKey === selectedKeywordMetric
    ) || keywordTrend.series[0];

  return (
    <div className="client-dashboard-page">
      <section className="dashboard-hero">
        <div className="dashboard-hero-copy">
          <GoogleBadge />

          <h1>{businessName}</h1>

          <h2>Business Performance Dashboard</h2>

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

      <section className="dashboard-report-controls">
        {businesses.length > 1 && (
          <label className="dashboard-control dashboard-business-control">
            <span>Business</span>

            <select
              value={clientId || ""}
              onChange={handleBusinessChange}
            >
              {businesses.map((business) => (
                <option
                  key={business.clientId}
                  value={business.clientId}
                >
                  {business.businessName}
                </option>
              ))}
            </select>
          </label>
        )}

        <label className="dashboard-control">
          <span>Month</span>

          <div className="dashboard-control-input">
            <DashboardIcon type="calendar" />

            <select
              value={month}
              onChange={(event) =>
                setMonth(event.target.value)
              }
            >
              {MONTHS.map((item) => (
                <option
                  key={item.value}
                  value={item.value}
                >
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        </label>

        <label className="dashboard-control dashboard-year-control">
          <span>Year</span>

          <div className="dashboard-control-input">
            <DashboardIcon type="calendar" />

            <input
              type="number"
              min="2020"
              max="2100"
              value={year}
              onChange={(event) =>
                setYear(event.target.value)
              }
            />
          </div>
        </label>

        <button
          type="button"
          className="dashboard-load-btn"
          onClick={loadDashboard}
          disabled={isLoading}
        >
          <DashboardIcon type="chart" />

          <span>
            {isLoading ? "Loading..." : "Load Report"}
          </span>
        </button>
      </section>

      {message && (
        <div className="dashboard-message">
          {message}
        </div>
      )}

      {client && (
        <section className="dashboard-business-strip">
          <div className="dashboard-business-main">
            <div className="dashboard-business-avatar">
              {businessInitial}
            </div>

            <div className="dashboard-business-info">
              <span className="dashboard-report-label">
                {getMonthLabel(month)} {year} Report
              </span>

              <h3>{businessName}</h3>

              <p>
                <DashboardIcon type="location" />

                <span>
                  {businessCategory} • {businessLocation}
                </span>
              </p>
            </div>
          </div>

          {summary && (
            <button
              type="button"
              className="dashboard-download-btn"
              onClick={downloadPdf}
              disabled={isDownloading}
            >
              <DashboardIcon type="pdf" />

              <span>
                {isDownloading
                  ? "Preparing..."
                  : "Download PDF"}
              </span>
            </button>
          )}
        </section>
      )}

      {summary && (
        <>
          <section className="dashboard-stats-grid">
            {statCards.map((item) => (
              <article
                className="dashboard-stat-card"
                key={item.label}
              >
                <div
                  className={`dashboard-stat-icon dashboard-stat-icon--${item.variant}`}
                >
                  <DashboardIcon type={item.icon} />
                </div>

                <div className="dashboard-stat-content">
                  <p>{item.label}</p>

                  <h3>
                    {formatNumber(item.value)}
                  </h3>

                  <span>{item.note}</span>
                </div>

                <MiniSparkline
                  variant={item.variant}
                />
              </article>
            ))}
          </section>

          <section className="dashboard-charts-grid">
            <article className="dashboard-panel">
              <div className="dashboard-panel-header">
                <div>
                  <h2>Daily Visibility Trend</h2>

                  <p>
                    See how your profile visibility changes
                    throughout the month.
                  </p>
                </div>

                <MetricTabs
                  items={visibilityMetrics}
                  value={visibilityMetric}
                  onChange={setVisibilityMetric}
                />
              </div>

              <div className="dashboard-chart-box">
                <ResponsiveContainer
                  width="100%"
                  height={300}
                >
                  <LineChart data={dailyData}>
                    <CartesianGrid
                      strokeDasharray="4 5"
                      vertical={false}
                      stroke="#e9eef5"
                    />

                    <XAxis
                      dataKey="date"
                      tickFormatter={formatChartDate}
                      tick={{
                        fontSize: 11,
                        fill: "#7c8da5",
                      }}
                      axisLine={false}
                      tickLine={false}
                    />

                    <YAxis
                      tick={{
                        fontSize: 11,
                        fill: "#7c8da5",
                      }}
                      axisLine={false}
                      tickLine={false}
                      width={45}
                    />

                    <Tooltip
                      content={
                        <DashboardChartTooltip />
                      }
                    />

                    <Line
                      type="monotone"
                      dataKey={
                        activeVisibilityMetric.key
                      }
                      name={
                        activeVisibilityMetric.chartLabel
                      }
                      stroke="#0ea5e9"
                      strokeWidth={3}
                      dot={false}
                      activeDot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </article>

            <article className="dashboard-panel">
              <div className="dashboard-panel-header">
                <div>
                  <h2>Customer Actions</h2>

                  <p>
                    Track the actions customers take after
                    finding your profile.
                  </p>
                </div>

                <MetricTabs
                  items={actionMetrics}
                  value={actionMetric}
                  onChange={setActionMetric}
                />
              </div>

              <div className="dashboard-chart-box">
                <ResponsiveContainer
                  width="100%"
                  height={300}
                >
                  <BarChart data={dailyData}>
                    <CartesianGrid
                      strokeDasharray="4 5"
                      vertical={false}
                      stroke="#e9eef5"
                    />

                    <XAxis
                      dataKey="date"
                      tickFormatter={formatChartDate}
                      tick={{
                        fontSize: 11,
                        fill: "#7c8da5",
                      }}
                      axisLine={false}
                      tickLine={false}
                    />

                    <YAxis
                      tick={{
                        fontSize: 11,
                        fill: "#7c8da5",
                      }}
                      axisLine={false}
                      tickLine={false}
                      width={40}
                    />

                    <Tooltip
                      content={
                        <DashboardChartTooltip />
                      }
                    />

                    <Bar
                      dataKey={activeActionMetric.key}
                      name={activeActionMetric.chartLabel}
                      fill="#14b8a6"
                      radius={[7, 7, 0, 0]}
                      maxBarSize={26}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>
          </section>

          <section className="dashboard-panel dashboard-keyword-panel">
            <div className="dashboard-panel-header dashboard-panel-header--table">
              <div>
                <h2>Top Search Keywords</h2>

                <p>
                  Search terms people used to discover your
                  business on Google Search or Maps.
                </p>
              </div>
            </div>

            <div className="dashboard-table-wrap">
              <table className="dashboard-table">
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Keyword</th>
                    <th>Impressions</th>
                    <th>Value Type</th>
                  </tr>
                </thead>

                <tbody>
                  {topKeywords.map((item, index) => (
                    <tr
                      key={
                        item._id ||
                        item.keyword ||
                        index
                      }
                    >
                      <td>
                        <span className="dashboard-rank">
                          {index + 1}
                        </span>
                      </td>

                      <td>
                        <strong>
                          {item.keyword}
                        </strong>
                      </td>

                      <td>
                        {item.displayValue ||
                          formatNumber(
                            item.impressions
                          )}
                      </td>

                      <td>
                        <span className="dashboard-value-pill">
                          {item.valueType || "-"}
                        </span>
                      </td>
                    </tr>
                  ))}

                  {topKeywords.length === 0 && (
                    <tr>
                      <td
                        colSpan="4"
                        className="dashboard-empty-cell"
                      >
                        No keyword data found for this
                        month.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="dashboard-panel">
            <div className="dashboard-panel-header">
              <div>
                <h2>Monthly Keyword Trend</h2>

                <p>
                  Compare the recent impression trend for
                  your top search keywords.
                </p>
              </div>

              {keywordTrend.series.length > 0 && (
                <select
                  className="dashboard-keyword-select"
                  value={
                    selectedKeywordSeries?.dataKey ||
                    ""
                  }
                  onChange={(event) =>
                    setSelectedKeywordMetric(
                      event.target.value
                    )
                  }
                >
                  {keywordTrend.series.map(
                    (item) => (
                      <option
                        key={item.dataKey}
                        value={item.dataKey}
                      >
                        {item.keyword}
                      </option>
                    )
                  )}
                </select>
              )}
            </div>

            <div className="dashboard-chart-box dashboard-chart-box--keyword">
              {keywordTrend.data.length > 0 &&
              selectedKeywordSeries ? (
                <ResponsiveContainer
                  width="100%"
                  height={320}
                >
                  <LineChart
                    data={keywordTrend.data}
                  >
                    <CartesianGrid
                      strokeDasharray="4 5"
                      vertical={false}
                      stroke="#e9eef5"
                    />

                    <XAxis
                      dataKey="month"
                      tick={{
                        fontSize: 11,
                        fill: "#7c8da5",
                      }}
                      axisLine={false}
                      tickLine={false}
                    />

                    <YAxis
                      tick={{
                        fontSize: 11,
                        fill: "#7c8da5",
                      }}
                      axisLine={false}
                      tickLine={false}
                      width={45}
                    />

                    <Tooltip
                      content={
                        <DashboardChartTooltip />
                      }
                    />

                    <Line
                      type="monotone"
                      dataKey={
                        selectedKeywordSeries.dataKey
                      }
                      name={
                        selectedKeywordSeries.keyword
                      }
                      stroke="#2563eb"
                      strokeWidth={3}
                      dot={false}
                      activeDot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="dashboard-empty-chart">
                  No keyword trend data available.
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
};

export default ClientDashboard;
