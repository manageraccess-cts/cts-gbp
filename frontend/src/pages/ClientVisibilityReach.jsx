import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import ClientPageHeader from "../components/client/ClientPageHeader";
import ClientReportFilter from "../components/client/ClientReportFilter";
import useClientReportData, { formatNumber } from "../hooks/useClientReportData";
import "../css/clientPortalPages.css";

const ClientVisibilityReach = () => {
  const {
    year,
    setYear,
    month,
    setMonth,
    summary,
    dailyData,
    message,
    isLoading,
    loadDashboard,
  } = useClientReportData();

  return (
    <div className="client-page">
      <ClientPageHeader
        label="Performance"
        title="Visibility & Reach"
        description="Understand how many people viewed your business profile on Google Search and Maps."
      />

      <ClientReportFilter
        month={month}
        setMonth={setMonth}
        year={year}
        setYear={setYear}
        onLoad={loadDashboard}
        isLoading={isLoading}
      />

      {message && <div className="client-message">{message}</div>}

      {summary && (
        <div className="client-mini-grid">
          <div className="client-mini-card">
            <span>Total Profile Views</span>
            <h3>{formatNumber(summary.totalViews)}</h3>
          </div>

          <div className="client-mini-card">
            <span>Search Views</span>
            <h3>{formatNumber(summary.searchViews)}</h3>
          </div>

          <div className="client-mini-card">
            <span>Maps Views</span>
            <h3>{formatNumber(summary.mapsViews)}</h3>
          </div>
        </div>
      )}

      <div className="client-chart-card">
        <h2>Daily Visibility Trend</h2>
        <p>Total views, search views, and maps views by day.</p>

        <div className="client-chart-box">
          <ResponsiveContainer width="100%" height={360}>
            <LineChart data={dailyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />

              <Line type="monotone" dataKey="totalViews" name="Total Views" stroke="#2563eb" strokeWidth={3} dot={false} />
              <Line type="monotone" dataKey="searchViews" name="Search Views" stroke="#06b6d4" strokeWidth={3} dot={false} />
              <Line type="monotone" dataKey="mapsViews" name="Maps Views" stroke="#10b981" strokeWidth={3} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default ClientVisibilityReach;