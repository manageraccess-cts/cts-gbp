import ClientPageHeader from "../components/client/ClientPageHeader";
import useClientReportData from "../hooks/useClientReportData";
import "../css/clientPortalPages.css";

const ClientBusinessProfile = () => {
  const { client, message } = useClientReportData();

  const profile = client?.businessProfile || {};

  return (
    <div className="client-page">
      <ClientPageHeader
        label="Overview"
        title="Business Profile"
        description="View your business details, Google profile information, target keywords, and services."
      />

      {message && <div className="client-message">{message}</div>}

      <div className="client-info-card">
        <h2>Business Details</h2>

        <div className="client-detail-grid">
          <div className="client-detail-item">
            <span>Business Name</span>
            <b>{client?.businessName || "-"}</b>
          </div>

          <div className="client-detail-item">
            <span>Google Business Name</span>
            <b>{client?.googleBusinessTitle || "-"}</b>
          </div>

          <div className="client-detail-item">
            <span>Category</span>
            <b>{client?.businessCategory || "-"}</b>
          </div>

          <div className="client-detail-item">
            <span>Location</span>
            <b>{client?.businessLocation || "-"}</b>
          </div>

          <div className="client-detail-item">
            <span>Client Name</span>
            <b>{client?.clientName || "-"}</b>
          </div>

          <div className="client-detail-item">
            <span>Phone</span>
            <b>{client?.clientPhone || "-"}</b>
          </div>

          <div className="client-detail-item">
            <span>Email</span>
            <b>{client?.clientEmail || "-"}</b>
          </div>

          <div className="client-detail-item">
            <span>Target Area</span>
            <b>{profile.targetArea || "-"}</b>
          </div>
        </div>
      </div>

      <div className="client-info-card">
        <h2>Business Nature</h2>
        <p>{profile.businessNature || "Business nature not added yet."}</p>
      </div>

      <div className="client-info-card">
        <h2>Target Keywords</h2>

        <div className="client-badge-row">
          {(profile.targetKeywords || []).map((keyword) => (
            <span className="client-pill blue" key={keyword}>
              {keyword}
            </span>
          ))}

          {(!profile.targetKeywords || profile.targetKeywords.length === 0) && (
            <p>No target keywords added yet.</p>
          )}
        </div>
      </div>

      <div className="client-info-card">
        <h2>Services Offered</h2>

        <div className="client-badge-row">
          {(profile.servicesOffered || []).map((service) => (
            <span className="client-pill" key={service}>
              {service}
            </span>
          ))}

          {(!profile.servicesOffered || profile.servicesOffered.length === 0) && (
            <p>No services added yet.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default ClientBusinessProfile;