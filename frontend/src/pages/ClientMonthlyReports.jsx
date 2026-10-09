import ClientPageHeader from "../components/client/ClientPageHeader";
import ClientReportFilter from "../components/client/ClientReportFilter";
import useClientReportData, { getMonthLabel } from "../hooks/useClientReportData";
import "../css/clientPortalPages.css";

const ClientMonthlyReports = () => {
  const {
    year,
    setYear,
    month,
    setMonth,
    summary,
    message,
    isLoading,
    isDownloading,
    loadDashboard,
    downloadPdf,
  } = useClientReportData();

  return (
    <div className="client-page">
      <ClientPageHeader
        label="Reports & Support"
        title="Monthly Reports"
        description="Download your monthly Google Business Profile performance report."
      />

      <ClientReportFilter
        title="Select Report Month"
        description="Load the month first, then download the PDF report."
        month={month}
        setMonth={setMonth}
        year={year}
        setYear={setYear}
        onLoad={loadDashboard}
        isLoading={isLoading}
      />

      {message && <div className="client-message">{message}</div>}

      <div className="client-info-card">
        <h2>
          {getMonthLabel(month)} {year} Report
        </h2>

        {summary ? (
          <>
            <p>
              Report data is available for this month. You can download the PDF
              report below.
            </p>

            <br />

            <button
              type="button"
              className="client-primary-btn"
              onClick={downloadPdf}
              disabled={isDownloading}
            >
              {isDownloading ? "Preparing PDF..." : "Download PDF Report"}
            </button>
          </>
        ) : (
          <p>No report data found for the selected month.</p>
        )}
      </div>
    </div>
  );
};

export default ClientMonthlyReports;