import ClientPageHeader from "../components/client/ClientPageHeader";
import useClientReportData, { formatDate } from "../hooks/useClientReportData";
import "../css/clientPortalPages.css";

const ClientServiceStatus = () => {
  const { client, message } = useClientReportData();

  const services = client?.services || {};

  const selectedServices = [
    ["Contact Update", services.contactUpdate],
    ["Photoshoot Update", services.photoshootUpdate],
    ["GBP Optimization", services.gbpOptimization],
    ["GBP Monthly Posting", services.gbpMonthlyPosting],
    ["AI Weekly Poster", services.aiWeeklyPoster],
    ["Review Reply Management", services.reviewReplyManagement],
    ["Performance Report", services.performanceReport],
  ].filter((item) => item[1]);

  return (
    <div className="client-page">
      <ClientPageHeader
        label="Services"
        title="Service Status"
        description="View your current CTS service status and selected service plan."
      />

      {message && <div className="client-message">{message}</div>}

      <div className="client-info-card">
        <h2>Current Service</h2>

        <div className="client-detail-grid">
          <div className="client-detail-item">
            <span>Client Status</span>
            <b>{client?.clientStatus || "-"}</b>
          </div>

          <div className="client-detail-item">
            <span>Service Status</span>
            <b>{client?.serviceStatus || "-"}</b>
          </div>

          <div className="client-detail-item">
            <span>Service Started Date</span>
            <b>{formatDate(client?.serviceStartedDate)}</b>
          </div>

          <div className="client-detail-item">
            <span>Service Expiry Date</span>
            <b>{formatDate(client?.serviceExpiryDate)}</b>
          </div>
        </div>
      </div>

      <div className="client-info-card">
        <h2>Selected Services</h2>

        <div className="client-badge-row">
          {selectedServices.map(([name]) => (
            <span className="client-pill" key={name}>
              {name}
            </span>
          ))}

          {selectedServices.length === 0 && <p>No services selected yet.</p>}
        </div>
      </div>
    </div>
  );
};

export default ClientServiceStatus;