import {
  BarChart,
  Bar,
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

const ClientCustomerActions = () => {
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
        title="Customer Actions"
        description="Track how customers interacted with your business profile through calls, website visits, and directions."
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
            <span>Calls</span>
            <h3>{formatNumber(summary.callClicks)}</h3>
          </div>

          <div className="client-mini-card">
            <span>Website Clicks</span>
            <h3>{formatNumber(summary.websiteClicks)}</h3>
          </div>

          <div className="client-mini-card">
            <span>Direction Requests</span>
            <h3>{formatNumber(summary.directionRequests)}</h3>
          </div>
        </div>
      )}

      <div className="client-chart-card">
        <h2>Daily Customer Actions</h2>
        <p>Calls, website clicks, and direction requests by day.</p>

        <div className="client-chart-box">
          <ResponsiveContainer width="100%" height={360}>
            <BarChart data={dailyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />

              <Bar dataKey="callClicks" name="Calls" fill="#2563eb" radius={[8, 8, 0, 0]} />
              <Bar dataKey="websiteClicks" name="Website Clicks" fill="#06b6d4" radius={[8, 8, 0, 0]} />
              <Bar dataKey="directionRequests" name="Directions" fill="#10b981" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default ClientCustomerActions;