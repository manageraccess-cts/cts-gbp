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
import useClientReportData from "../hooks/useClientReportData";
import "../css/clientPortalPages.css";

const ClientSearchKeywords = () => {
  const {
    year,
    setYear,
    month,
    setMonth,
    topKeywords,
    keywordTrend,
    message,
    isLoading,
    loadDashboard,
  } = useClientReportData();

  const colors = ["#2563eb", "#06b6d4", "#10b981", "#f59e0b", "#8b5cf6"];

  return (
    <div className="client-page">
      <ClientPageHeader
        label="Performance"
        title="Search Keywords"
        description="See the search terms people used to find your business on Google Search and Maps."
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

      <div className="client-table-card">
        <h2>Top Search Keywords</h2>
        <p>Keywords with impressions for the selected report month.</p>

        <div className="client-table-wrapper">
          <table>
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
                <tr key={item._id || item.keyword}>
                  <td>{index + 1}</td>
                  <td><b>{item.keyword}</b></td>
                  <td>{item.displayValue || item.impressions}</td>
                  <td><span className="client-pill">{item.valueType}</span></td>
                </tr>
              ))}

              {topKeywords.length === 0 && (
                <tr>
                  <td colSpan="4">No keyword data found for this month.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="client-chart-card">
        <h2>Monthly Keyword Trend</h2>
        <p>Last 6 months keyword impression trend for top keywords.</p>

        <div className="client-chart-box">
          <ResponsiveContainer width="100%" height={360}>
            <LineChart data={keywordTrend.data || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />

              {(keywordTrend.series || []).map((item, index) => (
                <Line
                  key={item.dataKey}
                  type="monotone"
                  dataKey={item.dataKey}
                  name={item.keyword}
                  stroke={colors[index % colors.length]}
                  strokeWidth={3}
                  dot={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default ClientSearchKeywords;