import ClientPageHeader from "../components/client/ClientPageHeader";
import ClientReportFilter from "../components/client/ClientReportFilter";
import useClientReportData, { formatNumber } from "../hooks/useClientReportData";
import "../css/clientPortalPages.css";

const ClientDailyPerformance = () => {
  const {
    year,
    setYear,
    month,
    setMonth,
    dailyData,
    message,
    isLoading,
    loadDashboard,
  } = useClientReportData();

  return (
    <div className="client-page">
      <ClientPageHeader
        label="Performance"
        title="Daily Performance"
        description="View daily Google Business Profile performance for the selected month."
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
        <h2>Daily Data Table</h2>

        <div className="client-table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Total Views</th>
                <th>Search</th>
                <th>Maps</th>
                <th>Calls</th>
                <th>Website</th>
                <th>Directions</th>
              </tr>
            </thead>

            <tbody>
              {dailyData.map((day) => (
                <tr key={day.date}>
                  <td>{day.date}</td>
                  <td>{formatNumber(day.totalViews)}</td>
                  <td>{formatNumber(day.searchViews)}</td>
                  <td>{formatNumber(day.mapsViews)}</td>
                  <td>{formatNumber(day.callClicks)}</td>
                  <td>{formatNumber(day.websiteClicks)}</td>
                  <td>{formatNumber(day.directionRequests)}</td>
                </tr>
              ))}

              {dailyData.length === 0 && (
                <tr>
                  <td colSpan="7">No daily data found for this month.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ClientDailyPerformance;